import { randomBytes, randomUUID } from "node:crypto";
import { type Document, type Element, type Operation, type DocumentOptions, type PageUpdate, operationSchema, documentOptionsSchema, pageUpdateSchema, templateTypes } from "./schema.js";
import { guardJson, validateDocument } from "./validation.js";

/** 内部页面状态；修订号用于避免客户端覆盖过期结果。 */
interface Page {
  /** 当前完整模板。 */
  document: Document;
  /** 从一开始递增的版本。 */
  revision: number;
  /** 文档目标文章类型；模板库配置独立于原生模板 JSON。 */
  postType: "page" | "elementor_library";
  /** 显示条件，以 Elementor 元数据的路径字符串形式保存。 */
  conditions: string[];
}
/** 页面读取结果，完整查询保留可导出的文档类型。 */
interface PageResult extends Page {
  /** 当前页面标识。 */
  templateId: string;
}
/** 局部页面读取结果，只用于查看，不作为完整模板导出。 */
interface PagePreview extends Omit<PageResult, "document"> {
  /** 按读取选项投影后的文档。 */
  document: Record<string, unknown>;
  /** 是否省略了设置或后代。 */
  truncated: boolean;
}
/** 定位结果，保留同级数组以便移动和删除。 */
interface Location {
  /** 匹配元素。 */
  node: Element;
  /** 元素所在数组。 */
  siblings: Element[];
  /** 数组索引。 */
  index: number;
  /** 根级元素的父 ID 为 null。 */
  parentId: string | null;
}
/** 层级查询中的单个导航条目。 */
interface HierarchyEntry {
  /** 元素唯一标识。 */
  id: string;
  /** 根级条目的父标识为 null。 */
  parentId: string | null;
  /** 元素在同级数组中的位置。 */
  index: number;
  /** 从零开始的嵌套深度。 */
  depth: number;
  /** 元素结构种类。 */
  elType: string;
  /** 部件条目的具体类型。 */
  widgetType?: string;
}
/** 页面和元素局部读取选项，不改变仓库中的完整数据。 */
export interface ReadOptions {
  /** 从查询根元素的零层开始，最多保留到此深度。 */
  maxDepth?: number;
  /** 是否包含元素和文档设置，默认包含。 */
  includeSettings?: boolean;
}
/** 层级视图的过滤和分页选项，过滤后再计算偏移。 */
export interface HierarchyOptions extends ReadOptions {
  /** 仅返回指定部件类型的条目，不阻断祖先遍历。 */
  widgetType?: string;
  /** 筛选结果中从零开始的偏移。 */
  offset?: number;
  /** 每页数量，显式分页时默认 100，上限 1000。 */
  limit?: number;
}
/** 局部元素投影；省略的设置和后代不能用于覆盖完整页面。 */
interface ElementPreview {
  /** 原始元素唯一标识。 */
  id: string;
  /** 保留的子元素投影。 */
  elements: ElementPreview[];
  /** 被深度限制省略的直接子元素数量。 */
  omittedChildren?: number;
  /** 按选项保留的其他原始字段。 */
  [key: string]: unknown;
}
/** 校验直接调用服务时的读取边界，与 MCP 参数约束保持一致。 */
function validateReadOptions(options: HierarchyOptions): void {
  if (options.maxDepth !== undefined && (!Number.isInteger(options.maxDepth) || options.maxDepth < 0 || options.maxDepth > 64)) throw new Error("maxDepth must be 0–64.");
  if (options.includeSettings !== undefined && typeof options.includeSettings !== "boolean") throw new Error("includeSettings must be boolean.");
  if (options.offset !== undefined && (!Number.isInteger(options.offset) || options.offset < 0)) throw new Error("offset must be nonnegative.");
  if (options.limit !== undefined && (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > 1000)) throw new Error("limit must be 1–1000.");
}
/** 仅复制可见节点和需要的设置，避免先复制整棵树再裁剪。 */
function previewTree(nodes: Element[], options: ReadOptions) {
  let truncated = options.includeSettings === false;
  /** 递归投影当前层，保留扩展字段并标注被省略的子元素。 */
  function visit(node: Element, depth: number): ElementPreview {
    const { settings, elements, ...fields } = node;
    const clipped = options.maxDepth !== undefined && depth >= options.maxDepth && elements.length > 0;
    if (clipped) truncated = true;
    return {
      ...structuredClone(fields),
      ...(options.includeSettings === false ? {} : { settings: structuredClone(settings) }),
      elements: clipped ? [] : elements.map((child) => visit(child, depth + 1)),
      ...(clipped ? { omittedChildren: elements.length } : {})
    };
  }
  const elements = nodes.map((node) => visit(node, 0));
  return { elements, truncated };
}
/** 在树中递归定位 ID，找不到时返回 undefined。 */
function locate(nodes: Element[], id: string, parentId: string | null = null): Location | undefined {
  for (const [index, node] of nodes.entries()) {
    if (node.id === id) return { node, siblings: nodes, index, parentId };
    const found = locate(node.elements, id, node.id);
    if (found) return found;
  }
  return undefined;
}
/** 单进程内存页面仓库，所有编辑在副本上执行并原子提交。 */
export class PageService {
  /** 当前 MCP 进程拥有的页面集合，重启后清空。 */
  private readonly pages = new Map<string, Page>();

  /** 创建空白模板，返回新页面及初始修订号。 */
  create(title = "Untitled", pageSettings: Document["page_settings"] = {}, options: DocumentOptions = {}) {
    const config = documentOptionsSchema.parse(options);
    const type = config.templateType ?? "page";
    const settings = type === "header" || type === "footer" ? { content_wrapper_html_tag: type, ...pageSettings } : pageSettings;
    return this.import({ title, type, version: "0.4", page_settings: settings, content: [] }, title, config);
  }

  /** 导入模板、元素数组或单个元素；每次创建独立页面。 */
  import(data: unknown, title = "Imported page", options: DocumentOptions = {}) {
    guardJson(data);
    let config = documentOptionsSchema.parse(options);
    if (data && typeof data === "object" && !Array.isArray(data) && "format" in data && data.format === "elementor-builder/library") {
      const bundle = data as Record<string, unknown>;
      if (bundle.version !== 1 || bundle.post_type !== "elementor_library") throw new Error("Invalid library bundle.");
      const saved = documentOptionsSchema.parse({ postType: bundle.post_type, conditions: bundle.conditions });
      config = { ...saved, ...config };
      data = bundle.template;
    }
    const envelope = data && typeof data === "object" && !Array.isArray(data) && "content" in data;
    let document = validateDocument(envelope ? data : { title, type: "page", version: "0.4", page_settings: {}, content: Array.isArray(data) ? data : [data] });
    if (config.templateType) document = validateDocument({ ...document, type: config.templateType });
    const postType = config.postType ?? (document.type === "page" ? "page" : "elementor_library");
    const conditions = config.conditions ?? [];
    this.validateTarget(document, postType, conditions);
    if (this.pages.size >= 100) throw new Error("Page limit reached (100). Export your pages and restart.");
    const templateId = randomUUID();
    this.pages.set(templateId, { document, revision: 1, postType, conditions });
    return this.query(templateId);
  }

  /** 校验文章类型与模板类型组合，禁止将库显示条件用于普通页面。 */
  private validateTarget(document: Document, postType: Page["postType"], conditions: string[]): void {
    if (postType === "page" && (document.type !== "page" || conditions.length)) throw new Error("Template types and display conditions require postType=elementor_library.");
    if (postType === "elementor_library" && !templateTypes.some((type) => type === document.type)) throw new Error(`Unsupported library template type: ${document.type}`);
    if (conditions.length && ["page", "container", "loop-item"].includes(document.type)) throw new Error("This template type does not support display conditions.");
    const settings = document.page_settings;
    if (!Array.isArray(settings) && settings.content_wrapper_html_tag !== undefined && (typeof settings.content_wrapper_html_tag !== "string" || !["div", "main", "article", "header", "footer", "section", "aside", "nav"].includes(settings.content_wrapper_html_tag))) throw new Error("Invalid content_wrapper_html_tag.");
  }

  /** 更新模板名称、目标类型、页面设置和显示条件；校验成功后才提交新修订。 */
  update(templateId: string, input: PageUpdate, expectedRevision?: number) {
    guardJson(input);
    const patch = pageUpdateSchema.parse(input);
    const page = this.require(templateId);
    if (expectedRevision !== undefined && expectedRevision !== page.revision) throw new Error(`Revision conflict. Current revision: ${page.revision}`);
    const settings = { ...(Array.isArray(page.document.page_settings) ? {} : page.document.page_settings), ...patch.pageSettings };
    if (patch.templateType && patch.templateType !== page.document.type && ["header", "footer"].includes(patch.templateType) && patch.pageSettings?.content_wrapper_html_tag === undefined && (settings.content_wrapper_html_tag === undefined || settings.content_wrapper_html_tag === page.document.type)) settings.content_wrapper_html_tag = patch.templateType;
    for (const key of patch.unset ?? []) delete settings[key];
    const document = validateDocument({ ...page.document, title: patch.title ?? page.document.title, type: patch.templateType ?? page.document.type, page_settings: settings });
    const postType = patch.postType ?? (patch.templateType && patch.templateType !== "page" ? "elementor_library" : page.postType);
    const conditions = patch.conditions ?? page.conditions;
    this.validateTarget(document, postType, conditions);
    this.pages.set(templateId, { document, postType, conditions, revision: page.revision + 1 });
    return this.query(templateId);
  }

  /** 生成原生模板、元素数组或保留库类型与显示条件的 Builder 配置包。 */
  export(templateId: string, format: "template" | "data" | "library" = "template") {
    const page = this.query(templateId);
    if (format === "data") return page.document.content;
    if (format === "template") return page.document;
    if (page.postType !== "elementor_library") throw new Error("Library export requires postType=elementor_library.");
    return { format: "elementor-builder/library", version: 1, post_type: "elementor_library", template: page.document, conditions: page.conditions };
  }

  /** 获取内部状态；不存在时明确报错。 */
  private require(templateId: string): Page {
    const page = this.pages.get(templateId);
    if (!page) throw new Error(`Page not found: ${templateId}`);
    return page;
  }

  /** 返回页面副本，避免调用方直接修改仓库状态。 */
  query(templateId: string): PageResult;
  /** 指定读取选项时返回局部文档，并提供整体裁剪标记。 */
  query(templateId: string, options: ReadOptions): PagePreview;
  /** 默认读取保持原有完整副本行为，局部读取仅复制可见内容。 */
  query(templateId: string, options?: ReadOptions): PageResult | PagePreview {
    const page = this.require(templateId);
    if (!options) return { templateId, ...structuredClone(page) };
    validateReadOptions(options);
    const { content, page_settings, ...fields } = page.document;
    const preview = previewTree(content, options);
    return { templateId, revision: page.revision, postType: page.postType, conditions: structuredClone(page.conditions), truncated: preview.truncated,
      document: { ...structuredClone(fields), ...(options.includeSettings === false ? {} : { page_settings: structuredClone(page_settings) }), content: preview.elements } };
  }

  /** 查询元素完整子树及其父级和同级索引。 */
  element(templateId: string, elementId: string, options?: ReadOptions) {
    const page = this.require(templateId);
    const found = locate(page.document.content, elementId);
    if (!found) throw new Error(`Element not found: ${elementId}`);
    if (!options) return { templateId, revision: page.revision, parentId: found.parentId, index: found.index, element: structuredClone(found.node) };
    validateReadOptions(options);
    const preview = previewTree([found.node], options);
    return { templateId, revision: page.revision, parentId: found.parentId, index: found.index, element: preview.elements[0], truncated: preview.truncated };
  }

  /** 输出扁平层级视图，便于客户端了解导航关系。 */
  hierarchy(templateId: string, options: HierarchyOptions = {}) {
    validateReadOptions(options);
    const page = this.require(templateId);
    const elements: HierarchyEntry[] = [];
    const paginated = options.offset !== undefined || options.limit !== undefined;
    const offset = options.offset ?? 0;
    const limit = paginated ? options.limit ?? 100 : null;
    let total = 0;
    let depthTruncated = false;
    /** 按文档顺序遍历并记录节点位置。 */
    function visit(nodes: Element[], parentId: string | null, depth: number): void {
      nodes.forEach((node, index) => {
        if (!options.widgetType || node.widgetType === options.widgetType) {
          if (total >= offset && (limit === null || elements.length < limit)) elements.push({ id: node.id, parentId, index, depth, elType: node.elType, ...(node.widgetType ? { widgetType: node.widgetType } : {}) });
          total++;
        }
        if (options.maxDepth === undefined || depth < options.maxDepth) visit(node.elements, node.id, depth + 1);
        else if (node.elements.length) depthTruncated = true;
      });
    }
    visit(page.document.content, null, 0);
    return { templateId, revision: page.revision, postType: page.postType, templateType: page.document.type, conditions: structuredClone(page.conditions), elements,
      total, offset, limit, nextOffset: limit !== null && offset + limit < total ? offset + limit : null,
      truncated: depthTruncated || elements.length < total, filtered: options.widgetType !== undefined };
  }

  /** 按顺序执行编辑；任一操作失败时不修改页面或修订号。 */
  edit(templateId: string, operations: Operation[], expectedRevision?: number) {
    const page = this.require(templateId);
    if (expectedRevision !== undefined && page.revision !== expectedRevision) throw new Error(`Revision conflict. Current revision: ${page.revision}`);
    if (!operations.length || operations.length > 100) throw new Error("Provide 1–100 operations.");
    guardJson(operations);
    let document = structuredClone(page.document);
    const results: { operation: string; elementId: string }[] = [];
    for (const input of operations) {
      const operation = operationSchema.parse(input);
      let id: string;
      if (operation.operation === "create") {
        do { id = randomBytes(4).toString("hex").slice(0, 7); } while (locate(document.content, id));
        const node: Element = { ...operation.element, id: operation.element.id ?? id, isInner: false, settings: operation.element.settings ?? {}, elements: operation.element.elements ?? [] };
        id = node.id;
        this.insert(document, node, operation.parentId, operation.index);
      } else {
        id = operation.elementId;
        const found = locate(document.content, id);
        if (!found) throw new Error(`Element not found: ${id}`);
        if (operation.operation === "update") {
          const settings = { ...(Array.isArray(found.node.settings) ? {} : found.node.settings), ...operation.settings };
          for (const key of operation.unset) delete settings[key];
          found.node.settings = settings;
        } else {
          if (operation.operation === "move" && operation.parentId && (operation.parentId === id || locate(found.node.elements, operation.parentId))) throw new Error("Cannot move an element into itself or a descendant.");
          found.siblings.splice(found.index, 1);
          if (operation.operation === "move") this.insert(document, found.node, operation.parentId, operation.index);
        }
      }
      document = validateDocument(document);
      results.push({ operation: operation.operation, elementId: id });
    }
    this.pages.set(templateId, { ...page, document, revision: page.revision + 1 });
    return { templateId, revision: page.revision + 1, results };
  }

  /** 将节点插入指定父级；索引越界和部件作为父节点均报错。 */
  private insert(document: Document, node: Element, parentId?: string | null, index?: number): void {
    const parent = parentId ? locate(document.content, parentId)?.node : undefined;
    if (parentId && !parent) throw new Error(`Parent not found: ${parentId}`);
    if (parent?.elType === "widget") throw new Error("This widget cannot contain children.");
    const siblings = parent ? parent.elements : document.content;
    const offset = index ?? siblings.length;
    if (offset > siblings.length) throw new Error("Index exceeds the sibling count.");
    siblings.splice(offset, 0, node);
  }
}
