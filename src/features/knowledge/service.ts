import { readFile } from "node:fs/promises";
import { widgetNames } from "../pages/schema.js";
import { commonWidgetNames, isCommonWidget, widgetAliases } from "./common-widgets.js";

/** 经典源码索引条目，不等于站点运行时注册结果。 */
interface CatalogEntry {
  /** PHP get_name 返回的部件名称。 */
  widget: string;
  /** 定义部件的插件。 */
  plugin: "elementor" | "elementor-pro";
  /** 插件相对源码路径。 */
  source: string;
  /** 当前页面工具是否支持编辑此部件。 */
  pageEditorSupported: boolean;
  /** 是否继承经典嵌套部件基类。 */
  nested: boolean;
  /** 快照文件名，仅由索引提供。 */
  file: string;
  /** 静态控件声明数量。 */
  controlDeclarations: number;
}
/** 已打包的源码索引元数据。 */
interface Catalog {
  /** 已核对的插件版本。 */
  versions: Record<string, string>;
  /** 人工核对日期。 */
  verifiedDate: string;
  /** 固定排除原子系统。 */
  atomicIncluded: false;
  /** 可查询的经典部件集合。 */
  widgets: CatalogEntry[];
}
/** 单个源码文件的控件声明。 */
interface SourceRecord {
  /** 所属插件名称。 */
  plugin: string;
  /** 相对于插件目录的路径。 */
  path: string;
  /** 源文件内容摘要。 */
  sha256: string;
  /** PHP 完整类名，独立共享模块可省略。 */
  class?: string;
  /** 含未求值表达式标记的控件声明。 */
  controls: Record<string, unknown>[];
}
/** 部件源码快照，不模拟 PHP 最终控件栈。 */
interface WidgetSnapshot {
  /** 静态提取范围和限制。 */
  scope: string;
  /** 当前类与可追踪父类、trait 的来源。 */
  sources: SourceRecord[];
}
/** 公共查询主题。 */
export const commonTopics = ["all", "format", "styles", "pro", "dynamic", "catalog", "library"] as const;
/** 主题到资料的固定映射，避免用户输入成为任意文件路径。 */
const topicFiles = {
  /** 模板库文章类型、文档设置与显示条件。 */
  library: ["references/template-library.md"],
  /** JSON 保存格式。 */
  format: ["references/data-format.md"],
  /** 共享样式和经典变换。 */
  styles: ["references/common-settings.md", "references/controls/common-base.md", "references/controls/element-base.md"],
  /** Pro 共享功能及部件依赖。 */
  pro: ["references/pro-settings.md", "references/pro-widgets.md"],
  /** 动态标签编码和绑定规则。 */
  dynamic: ["references/dynamic-tags.md"],
  /** 源码快照阅读说明。 */
  catalog: ["references/source-catalog.md"]
};
/** 编译输出到打包知识库的固定路径。 */
const root = new URL("../../../../knowledge/", import.meta.url);
/** 按需缓存固定知识文件的读取任务，同一路径并发请求共享一次读取，重启后刷新。 */
const textCache = new Map<string, Promise<string>>();
/** 缓存解析后的静态 JSON；内部只读，返回调用方的数据需另行复制。 */
const jsonCache = new Map<string, Promise<unknown>>();
/** 按已解析目录建立部件名称索引，避免重复扫描。 */
const widgetIndexes = new WeakMap<Catalog, Map<string, CatalogEntry>>();
/** 读取固定映射或索引中的资料路径，不直接接受外部文件地址。 */
async function read(path: string): Promise<string> {
  let pending = textCache.get(path);
  if (!pending) {
    pending = readFile(new URL(path, root), "utf8").catch((error: unknown) => {
      textCache.delete(path);
      throw error;
    });
    textCache.set(path, pending);
  }
  return pending;
}
/** 按需解析固定 JSON，读取或解析失败后清除缓存，允许下一次重试。 */
async function readJson<T>(path: string): Promise<T> {
  let pending = jsonCache.get(path);
  if (!pending) {
    pending = read(path).then((text) => JSON.parse(text) as unknown).catch((error: unknown) => {
      jsonCache.delete(path);
      textCache.delete(path);
      throw error;
    });
    jsonCache.set(path, pending);
  }
  return pending as Promise<T>;
}
/** 读取随 Elementor Builder 打包的经典部件索引。 */
async function catalog(): Promise<Catalog> {
  return readJson<Catalog>("catalog/index.json");
}
/** 为各类知识查询提供一致的核对版本、日期和静态资料边界。 */
function metadata(index: Catalog) {
  return {
    versions: { ...index.versions },
    verifiedDate: index.verifiedDate,
    atomicIncluded: false,
    knowledgeScope: "Bundled classic Elementor reference; not the site's runtime registry or final settings schema."
  };
}
/** 获取内部只读的部件名称索引，索引仅随打包目录生命周期创建一次。 */
function widgetIndex(index: Catalog): Map<string, CatalogEntry> {
  let entries = widgetIndexes.get(index);
  if (!entries) {
    entries = new Map(index.widgets.map((entry) => [entry.widget, entry]));
    widgetIndexes.set(index, entries);
  }
  return entries;
}
/** 按主题读取公共指南，保留旧版 documents 返回字段。 */
export async function commonQuery(topic: typeof commonTopics[number] = "all") {
  const index = await catalog();
  const paths = topic === "all" ? Object.values(topicFiles).flat() : topicFiles[topic];
  if (!paths) throw new Error("Unknown knowledge topic.");
  return {
    ...metadata(index),
    baseline: `Elementor ${index.versions.elementor} / Pro ${index.versions["elementor-pro"]} classic / JSON 0.4`,
    topic,
    documentPaths: [...paths],
    documents: await Promise.all(paths.map(read))
  };
}
/** 查询经典容器用法、Pro 扩展与示例，或分页查看容器自身源码声明。 */
export async function containerQuery(layout: "all" | "flex" | "grid" = "all", view: "guide" | "source" = "guide", offset = 0, limit = 40, filters: ContainerQueryOptions = {}) {
  const info = metadata(await catalog());
  if (view === "source") {
    const shared = await readJson<Record<string, SourceRecord>>("catalog/shared.json");
    return { ...info, ...paginateSources([shared.container], offset, limit, filters) };
  }
  const layouts = layout === "all" ? ["flex", "grid"] : [layout];
  const guide = await read("references/containers.md");
  const compact = filters.compactGuide === true && layout !== "all";
  return {
    ...info,
    guide: compact ? guide.split(/(?=^## )/m).filter((section) => !section.startsWith(layout === "flex" ? "## Grid" : "## Flexbox")).join("") : guide,
    guideTruncated: compact,
    pro: await read("references/pro-settings.md"),
    examples: await Promise.all(layouts.map(async (name) => structuredClone(await readJson(`assets/container-${name}.json`))))
  };
}
/** 部件查询参数，插件和名称搜索只应用于列表。 */
export interface WidgetQueryOptions extends SourceFilters {
  /** 单部件指南是否附带公共资料，默认保留原有完整返回。 */
  includeCommon?: boolean;
  /** common 默认仅允许常用部件；all 显式开放全部经典条目，包括单部件查询。 */
  mode?: "common" | "all";
  /** 指定名称时查询单个部件。 */
  widget?: string;
  /** 人工指南或静态源码视图。 */
  view?: "guide" | "source";
  /** 目录插件筛选条件。 */
  plugin?: "all" | "elementor" | "elementor-pro";
  /** 部件名称或源路径搜索文本。 */
  search?: string;
  /** 目录或源码声明从零开始的偏移；目录省略全部分页参数时返回全部条目。 */
  offset?: number;
  /** 目录或源码每页数量，指定任一分页参数时默认 40，上限 100。 */
  limit?: number;
}
/** 静态源码筛选参数；多个条件按交集处理，仅应用于源码视图。 */
export interface SourceFilters {
  /** 精确匹配控件键，区分大小写。 */
  controlKey?: string;
  /** 按控件键进行不区分大小写的子串搜索，忽略首尾空格。 */
  controlSearch?: string;
  /** 匹配控件类型字符串、PHP 常量名或完整表达式，不执行 PHP。 */
  controlType?: string;
  /** 精确匹配声明接收者，例如 $this 或 $repeater。 */
  receiver?: string;
}
/** 容器查询扩展选项，指南裁剪与源码筛选相互独立。 */
export interface ContainerQueryOptions extends SourceFilters {
  /** 指定 flex/grid 时省略另一布局的独立章节，保留全部共享说明；默认关闭。 */
  compactGuide?: boolean;
}
/** 校验目录和源码共享的分页边界。 */
function validatePagination(offset: number, limit: number): void {
  if (!Number.isInteger(offset) || offset < 0 || !Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error("Invalid pagination: offset must be nonnegative; limit must be 1–100.");
}
/** 判断控件是否符合筛选条件；类型只做文本匹配，保留未知表达式。 */
function matchesControl(control: Record<string, unknown>, filters: SourceFilters): boolean {
  const constraints = control.constraints as Record<string, unknown> | undefined;
  const type = constraints?.type;
  const expression = typeof type === "string" ? type : (type as { phpExpression?: string } | undefined)?.phpExpression ?? "";
  const normalized = expression.replace(/\s/g, "").toLowerCase();
  const requested = filters.controlType?.replace(/\s/g, "").toLowerCase();
  return (filters.controlKey === undefined || control.key === filters.controlKey)
    && (filters.receiver === undefined || control.receiver === filters.receiver)
    && (filters.controlSearch === undefined || filters.controlSearch.trim() === "" || (typeof control.key === "string" && control.key.toLowerCase().includes(filters.controlSearch.trim().toLowerCase())))
    && (requested === undefined || normalized === requested || normalized.split("::").at(-1) === requested);
}
/** 先筛选再分页，仅组装当前页的来源信息，不合并重复声明或继承关系。 */
function paginateSources(sources: SourceRecord[], offset: number, limit: number, filters: SourceFilters = {}) {
  validatePagination(offset, limit);
  const controls: Record<string, unknown>[] = [];
  let total = 0;
  for (const { controls: declarations, ...source } of sources) {
    for (const control of declarations) {
      if (!matchesControl(control, filters)) continue;
      if (total >= offset && total < offset + limit) controls.push(structuredClone({ ...control, source }));
      total++;
    }
  }
  return {
    scope: "Static control reference. Resolve phpExpression values before using them as settings.",
    sources: sources.map(({ controls, ...source }) => ({ ...source, controlDeclarations: controls.length })),
    total,
    offset,
    limit,
    nextOffset: offset + limit < total ? offset + limit : null,
    controls
  };
}
/** 查询经典目录或单部件资料；扩展知识范围，不改变页面编辑白名单。 */
export async function widgetQuery(options: WidgetQueryOptions = {}) {
  const { widget, mode = "common", view = "guide", plugin = "all", search = "", offset = 0, limit = 40 } = options;
  if (mode !== "common" && mode !== "all") throw new Error("Mode must be common or all.");
  const index = await catalog();
  const byName = widgetIndex(index);
  if (!widget) {
    const needle = search.trim().toLowerCase();
    const visible = mode === "all" ? index.widgets : commonWidgetNames.map((name) => byName.get(name)!).filter(Boolean);
    const entries = visible.filter((entry) => (plugin === "all" || entry.plugin === plugin) && `${entry.widget} ${entry.source} ${widgetAliases(entry.widget).join(" ")}`.toLowerCase().includes(needle));
    if (needle) entries.sort((a, b) => Number(b.widget === needle || widgetAliases(b.widget).includes(needle)) - Number(a.widget === needle || widgetAliases(a.widget).includes(needle)));
    const paginated = options.offset !== undefined || options.limit !== undefined;
    if (paginated) validatePagination(offset, limit);
    const page = paginated ? entries.slice(offset, offset + limit) : entries;
    return {
      mode,
      ...metadata(index),
      widgets: page.map((entry) => entry.widget),
      entries: structuredClone(page),
      total: entries.length,
      offset: paginated ? offset : 0,
      limit: paginated ? limit : null,
      nextOffset: paginated && offset + limit < entries.length ? offset + limit : null,
      pageEditorWidgets: page.filter((entry) => entry.pageEditorSupported).map((entry) => entry.widget),
      containerQuery: { tool: "elementor_container_query" },
      guide: await read(mode === "common" ? "references/common-widgets.md" : "references/widgets.md")
    };
  }
  const entry = byName.get(widget);
  if (!entry) throw new Error(`Unknown classic widget: ${widget}`);
  if (mode === "common" && !isCommonWidget(widget)) throw new Error(`Widget ${widget} requires mode: "all".`);
  const snapshot = await readJson<WidgetSnapshot>(`catalog/${entry.file}`);
  if (view === "source") return { ...metadata(index), mode, ...entry, ...paginateSources(snapshot.sources, offset, limit, options) };
  const curated = widgetNames.some((name) => name === widget);
  return {
    ...metadata(index),
    mode,
    ...entry,
    guide: await read(curated ? `references/controls/${widget}.md` : "references/source-catalog.md"),
    ...(entry.plugin === "elementor-pro" ? { proGuide: await read("references/pro-widgets.md") } : {}),
    sourceScope: snapshot.scope,
    sourceView: { widget, mode, view: "source", offset: 0, limit: 40 },
    ...(options.includeCommon === false
      ? { commonQueries: (curated ? Object.keys(topicFiles) : ["pro", "catalog"]).map((topic) => ({ tool: "elementor_common_query", topic })) }
      : { common: await commonQuery(curated ? "all" : "pro") })
  };
}
