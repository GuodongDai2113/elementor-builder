"""检查本技能生成的经典 Elementor JSON 结构，不替代运行时控件 schema 或导入测试。"""

import argparse
import json
from pathlib import Path


def unique_object(pairs):
    """构造 JSON 对象并拒绝重复属性，防止解析时静默覆盖用户设置。"""
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"Duplicate JSON property: {key}")
        result[key] = value
    return result


def check_container(settings, location):
    """检查容器常用枚举、响应式间距与网格轨道值；仅验证明确支持的字段形状，不冒充完整运行时 schema。"""
    errors = []
    if not isinstance(settings, dict):
        return errors
    enums = {
        "container_type": {"flex", "grid"},
        "content_width": {"boxed", "full"},
        "flex_direction": {"", "row", "column", "row-reverse", "column-reverse"},
        "flex_wrap": {"", "nowrap", "wrap"},
        "flex_justify_content": {"", "flex-start", "center", "flex-end", "space-between", "space-around", "space-evenly"},
        "flex_align_items": {"", "flex-start", "center", "flex-end", "stretch"},
        "grid_auto_flow": {"", "row", "column"},
        "grid_justify_items": {"", "start", "center", "end", "stretch"},
        "grid_align_items": {"", "start", "center", "end", "stretch"},
    }
    suffixes = ("_tablet_extra", "_mobile_extra", "_widescreen", "_tablet", "_mobile", "_laptop")
    for key, value in settings.items():
        base = key
        for suffix in suffixes:
            if key.endswith(suffix):
                base = key[:-len(suffix)]
                break
        if base in enums:
            if not isinstance(value, str) or value not in enums[base]:
                errors.append(f"{location}.{key}: invalid enum value")
            if base in {"container_type", "content_width"} and base != key:
                errors.append(f"{location}.{key}: this setting is not responsive")
        if base in {"flex_gap", "grid_gaps"}:
            if not isinstance(value, dict) or not all(part in value for part in ("unit", "row", "column")):
                errors.append(f"{location}.{key}: expected gap object with unit, row, and column")
            elif not isinstance(value["unit"], str) or any(not isinstance(value[part], (str, int, float)) or isinstance(value[part], bool) for part in ("row", "column")):
                errors.append(f"{location}.{key}: invalid gap value types")
            elif "isLinked" in value and not isinstance(value["isLinked"], bool):
                errors.append(f"{location}.{key}.isLinked: expected boolean")
        if base in {"grid_columns_grid", "grid_rows_grid"}:
            if not isinstance(value, dict) or value.get("unit") not in ("fr", "custom"):
                errors.append(f"{location}.{key}: expected grid track object with fr or custom unit")
            elif value["unit"] == "fr":
                size = value.get("size")
                if isinstance(size, bool) or not isinstance(size, (int, float)) or not 1 <= size <= 12 or int(size) != size:
                    errors.append(f"{location}.{key}.size: expected integer track count from 1 to 12")
            elif not isinstance(value.get("size"), str) or not value["size"].strip():
                errors.append(f"{location}.{key}.size: expected custom track expression string")
    return errors


def validate(data):
    """检查模板或元素树及九种控件的结构，返回可定位的错误列表。"""
    errors, ids = [], set()
    supported = {"heading", "button", "image", "icon-list", "image-box", "html", "divider", "counter", "text-editor"}

    def check_settings(value, location):
        """确认设置为对象或空数组；非空列表不能作为命名设置集合。"""
        if not isinstance(value, dict) and value != []:
            errors.append(f"{location} must be an object or empty array")

    def visit(node, location):
        """递归检查元素 ID、元素类型、子元素以及重复列表的行标识。"""
        if not isinstance(node, dict):
            errors.append(f"{location} must be an object")
            return
        identifier = node.get("id")
        if not isinstance(identifier, str) or not identifier:
            errors.append(f"{location}.id must be a nonempty string")
        elif identifier in ids:
            errors.append(f"{location}.id is duplicated: {identifier}")
        else:
            ids.add(identifier)
        kind = node.get("elType")
        if not isinstance(kind, str) or kind not in {"container", "section", "column", "widget"}:
            errors.append(f"{location}.elType is not a supported classic element type")
        if "isInner" in node and not isinstance(node["isInner"], bool):
            errors.append(f"{location}.isInner must be a boolean")
        settings = node.get("settings")
        check_settings(settings, location + ".settings")
        if kind == "container":
            if "widgetType" in node:
                errors.append(f"{location}: containers must not have widgetType")
            errors.extend(check_container(settings, location + ".settings"))
        children = node.get("elements")
        if not isinstance(children, list):
            errors.append(f"{location}.elements must be an array")
            children = []
        if kind == "widget":
            widget = node.get("widgetType")
            if not isinstance(widget, str) or widget not in supported:
                errors.append(f"{location}.widgetType is not one of the nine supported widgets")
            if children:
                errors.append(f"{location} basic widgets cannot contain child elements")
            if widget == "icon-list" and isinstance(settings, dict) and "icon_list" in settings:
                rows = settings["icon_list"]
                row_ids = set()
                if not isinstance(rows, list):
                    errors.append(f"{location}.settings.icon_list must be an array")
                else:
                    for index, row in enumerate(rows):
                        row_id = row.get("_id") if isinstance(row, dict) else None
                        if not isinstance(row_id, str) or not row_id or row_id in row_ids:
                            errors.append(f"{location}.settings.icon_list[{index}] needs a valid unique _id")
                        else:
                            row_ids.add(row_id)
        for index, child in enumerate(children):
            visit(child, f"{location}.elements[{index}]")

    if isinstance(data, dict) and "content" in data:
        for key in ("title", "type", "version"):
            if not isinstance(data.get(key), str) or not data[key]:
                errors.append(f"Template {key} must be a nonempty string")
        if data.get("version") != "0.4":
            errors.append("Template version must be data format version 0.4")
        check_settings(data.get("page_settings"), "page_settings")
        roots = data["content"]
    elif isinstance(data, dict):
        roots = [data]
    else:
        roots = data
    if not isinstance(roots, list):
        errors.append("Expected an element array, a single element, or a template")
    else:
        for index, root in enumerate(roots):
            visit(root, f"content[{index}]")
    return errors


def reject_constant(value):
    """拒绝 NaN 与 Infinity 等不属于严格 JSON 的数值常量。"""
    raise ValueError(f"Invalid JSON number: {value}")


def main():
    """从文件读取严格 JSON 并报告结构检查结果，以退出码表示是否通过。"""
    parser = argparse.ArgumentParser(description="Validate classic Elementor JSON structure and selected container settings.")
    parser.add_argument("file", type=Path, help="Elementor JSON file to validate")
    args = parser.parse_args()
    try:
        data = json.loads(args.file.read_text(encoding="utf-8-sig"), object_pairs_hook=unique_object, parse_constant=reject_constant)
        errors = validate(data)
    except (OSError, ValueError) as error:
        errors = [str(error)]
    if errors:
        print("\n".join(errors))
        raise SystemExit(1)
    print("Validation passed. Still verify widget settings, assets, and target-site import/rendering.")


if __name__ == "__main__":
    main()
