"""从本地 PHP 源码生成经典 Elementor 控件参考，不加载 WordPress，也不执行 PHP。"""

import argparse
import hashlib
import json
import re
from pathlib import Path


# 只保留生成保存值时有用的约束，不输出编辑器标签、选择器和面板布局。
CONSTRAINTS = (
    "type", "default", "return_value", "size_units", "range", "min", "max", "step",
    "multiple", "condition", "conditions", "dynamic", "responsive", "devices",
    "prefix_class", "fields", "exclude", "include", "types", "fields_options",
)
# 编辑器提示和按钮不是页面内容设定，不将其当作可保存的控件。
EDITOR_TYPES = {"HEADING", "RAW_HTML", "DIVIDER", "BUTTON", "ALERT", "DEPRECATED_NOTICE"}
# 已有人工整理的页面编辑支持范围；源码目录中的其他部件仅作知识查询。
EDITABLE = {"heading", "button", "image", "icon-list", "image-box", "html", "divider", "counter", "text-editor"}
# 词法规则先识别字符串，再识别注释，避免误删 URL 和 CSS 中的斜杠。
LEXER = re.compile(r"'(?:\\.|[^'\\])*'|\"(?:\\.|[^\"\\])*\"|/\*[\s\S]*?\*/|//[^\n]*|\#[^\n]*|\$?[A-Za-z_\\][A-Za-z_0-9\\]*|-?\d+(?:\.\d+)?|=>|::|->|[^\s]", re.S)


def tokenize(text):
    """提取带字符偏移的 PHP 词元并丢弃注释，用于准确定位嵌套调用。"""
    return [(m.group(), m.start()) for m in LEXER.finditer(text) if not m.group().startswith(("//", "/*", "#"))]


def split_top(tokens, separator=","):
    """仅按当前括号层级的分隔符拆分，保留嵌套数组和函数调用。"""
    result, current, depth = [], [], 0
    for token in tokens:
        if token in ("[", "(", "{"):
            depth += 1
        elif token in ("]", ")", "}"):
            depth -= 1
        if token == separator and depth == 0:
            result.append(current)
            current = []
        else:
            current.append(token)
    if current:
        result.append(current)
    return result


def literal(tokens):
    """解析可静态确定的字面量；动态 PHP 表达式显式标记，绝不冒充保存值。"""
    if not tokens:
        return {"phpExpression": ""}
    if len(tokens) == 1:
        value = tokens[0]
        if value.startswith("'"):
            return value[1:-1].replace("\\'", "'").replace("\\\\", "\\")
        if value.startswith('"') and "$" not in value and "\\" not in value:
            return value[1:-1]
        if value in ("true", "false", "null"):
            return {"true": True, "false": False, "null": None}[value]
        if re.fullmatch(r"-?\d+(?:\.\d+)?", value):
            return float(value) if "." in value else int(value)
    if tokens[0] == "[" and tokens[-1] == "]":
        entries = split_top(tokens[1:-1])
        if not entries:
            return []
        parts = [split_top(entry, "=>") for entry in entries]
        if all(len(part) == 1 for part in parts):
            return [literal(part[0]) for part in parts]
        if all(len(part) == 2 and isinstance(literal(part[0]), (str, int)) for part in parts):
            return {str(literal(part[0])): literal(part[1]) for part in parts}
    return {"phpExpression": " ".join(tokens)}


def calls(text):
    """定位经典控件注册调用，保留接收对象以区分顶层设置与 repeater 行字段。"""
    positioned = tokenize(text)
    values = [item[0] for item in positioned]
    for index, value in enumerate(values):
        if value not in ("add_control", "add_responsive_control", "add_group_control", "update_control"):
            continue
        if index < 2 or values[index - 1] != "->" or values[index + 1:index + 2] != ["("]:
            continue
        depth, end = 1, index + 2
        while end < len(values) and depth:
            if values[end] == "(":
                depth += 1
            elif values[end] == ")":
                depth -= 1
            end += 1
        args = split_top(values[index + 2:end - 1])
        if len(args) < 2:
            continue
        config = literal(args[1])
        if not isinstance(config, dict) or "phpExpression" in config:
            continue
        control_key = literal(args[0])
        if isinstance(control_key, str) and ("atomic" in control_key.lower() or "promotion" in control_key.lower()):
            continue
        control_type = config.get("type", {})
        if "Promotion" in str(control_type):
            continue
        if isinstance(control_type, dict) and control_type.get("phpExpression", "").split(" :: ")[-1] in EDITOR_TYPES:
            continue
        entry = {
            "key": control_key,
            "method": value,
            "receiver": values[index - 2],
            "responsive": value == "add_responsive_control",
            "line": text.count("\n", 0, positioned[index][1]) + 1,
            "constraints": {key: config[key] for key in CONSTRAINTS if key in config and key != "prefix_class"},
        }
        if value == "add_group_control":
            entry["prefix"] = config.get("name", {"phpExpression": "运行时提供"})
        if "options" in config:
            options = config["options"]
            if isinstance(options, dict) and "phpExpression" not in options:
                entry["optionKeys"] = list(options)
            else:
                entry["optionsSource"] = options
        yield entry


def inspect_file(path, plugin, root):
    """读取源码身份、继承关系与 SHA-256；不使用文件中的运行时代码。"""
    text = path.read_text(encoding="utf-8-sig")
    clean = " ".join(token for token, _ in tokenize(text))
    namespace = re.search(r"\bnamespace\s+([^ ;]+)\s*;", clean)
    declaration = re.search(r"\b(class|trait)\s+(\w+)(?:\s+extends\s+([^ {]+))?", clean)
    if not declaration:
        return None
    namespace = namespace.group(1) if namespace else ""
    classname = declaration.group(2)
    if "Atomic" in namespace or "Atomic" in classname:
        return None
    imports = {}
    for match in re.finditer(r"\buse\s+([\w\\]+)(?:\s+as\s+(\w+))?\s*;", clean):
        name = match.group(1)
        if "\\" in name:
            imports[match.group(2) or name.split("\\")[-1]] = name
    name = re.search(r"function\s+get_name\s*\(\s*\)\s*(?::\s*string\s*)?\{\s*return\s+'([^']+)'\s*;", clean)
    return {
        "path": path, "text": text, "clean": clean, "namespace": namespace,
        "class": namespace + "\\" + classname, "parent": declaration.group(3),
        "imports": imports, "name": name.group(1) if name else None,
        "source": {"plugin": plugin, "path": path.relative_to(root).as_posix(), "sha256": hashlib.sha256(path.read_bytes()).hexdigest()},
    }


def resolve_class(name, info):
    """依据 PHP namespace/use 解析父类或 trait 的完整名称。"""
    if name.startswith("\\"):
        return name.lstrip("\\")
    head, *tail = name.split("\\")
    base = info["imports"].get(head, info["namespace"] + "\\" + head)
    return "\\".join([base, *tail])


def related_sources(info, classes, visited=None):
    """追踪能够静态解析的父类和 trait，不推断 skin、钩子或模块运行时注入。"""
    visited = set() if visited is None else visited
    if info["class"] in visited:
        return []
    visited.add(info["class"])
    result = [info]
    names = [info["parent"]] if info["parent"] else []
    names += re.findall(r"\buse\s+([\w\\]+)\s*;", info["clean"])
    for name in names:
        target = classes.get(resolve_class(name, info))
        if target:
            result.extend(related_sources(target, classes, visited))
    return result


def build(core, pro, output):
    """生成每个经典部件的静态参考、共享源码资料和总索引。"""
    infos = []
    for plugin, root in (("elementor", core), ("elementor-pro", pro)):
        for folder in ("includes", "modules", "base"):
            for path in sorted((root / folder).rglob("*.php")):
                relative = path.relative_to(root)
                if any("atomic" in part.lower() for part in relative.parts) or any(part in ("vendor", "assets", "tests") for part in relative.parts):
                    continue
                info = inspect_file(path, plugin, root)
                if info:
                    infos.append(info)
    classes = {info["class"]: info for info in infos}
    output.mkdir(parents=True, exist_ok=True)
    entries = []
    for info in infos:
        name = info["name"]
        if not name or "widgets" not in info["source"]["path"].split("/") or not re.fullmatch(r"[a-z0-9_-]+", name):
            continue
        sources = related_sources(info, classes)
        if not any(source["class"].endswith("\\Widget_Base") for source in sources):
            continue
        if name in ("common", "common-base", "common-optimized", "inner-section"):
            continue
        if any(entry["widget"] == name for entry in entries):
            raise ValueError(f"经典部件名称重复，需人工处理：{name}")
        source_records = []
        for source in sources:
            controls = list(calls(source["text"]))
            if controls or source is info:
                source_records.append({**source["source"], "class": source["class"], "controls": controls})
        entry = {
            "widget": name,
            "plugin": info["source"]["plugin"],
            "source": info["source"]["path"],
            "pageEditorSupported": name in EDITABLE,
            "nested": any("Nested" in source["class"] for source in sources),
            "file": f"{name}.json",
            "controlDeclarations": sum(len(source["controls"]) for source in source_records),
        }
        entries.append(entry)
        payload = {**entry, "scope": "静态经典控件声明，不是完整运行时 schema 或可直接保存的 settings；父类/trait 分源保留，不模拟覆盖顺序、skin、模块钩子及动态注册。", "sources": source_records}
        (output / entry["file"]).write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    shared = {}
    for plugin, root, paths in (
        ("elementor", core, ["includes/elements/container.php", "includes/widgets/common-base.php", "includes/widgets/traits/button-trait.php"]),
        ("elementor-pro", pro, ["modules/sticky/module.php", "modules/custom-css/module.php", "modules/custom-attributes/module.php"]),
    ):
        for path in paths:
            file = root / path
            key = Path(path).parent.name if plugin == "elementor-pro" else Path(path).stem
            shared[key] = {"plugin": plugin, "path": path, "sha256": hashlib.sha256(file.read_bytes()).hexdigest(), "controls": list(calls(file.read_text(encoding="utf-8-sig")))}
    (output / "shared.json").write_text(json.dumps(shared, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    versions = {}
    for plugin, root in (("elementor", core), ("elementor-pro", pro)):
        versions[plugin] = re.search(r"\* Version:\s*([^\s]+)", (root / f"{plugin}.php").read_text(encoding="utf-8-sig")).group(1)
    index = {"versions": versions, "verifiedDate": "2026-12-03", "atomicIncluded": False, "widgets": sorted(entries, key=lambda entry: (entry["plugin"], entry["widget"]))}
    (output / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"widgets": len(entries), "core": sum(entry["plugin"] == "elementor" for entry in entries), "pro": sum(entry["plugin"] == "elementor-pro" for entry in entries)}, ensure_ascii=False))


def main():
    """从显式源码根路径重建知识快照，避免运行服务依赖本机插件路径。"""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--core", type=Path, required=True)
    parser.add_argument("--pro", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path("knowledge/catalog"))
    args = parser.parse_args()
    build(args.core, args.pro, args.output)


if __name__ == "__main__":
    main()
