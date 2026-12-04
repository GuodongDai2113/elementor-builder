import { documentSchema, type Document, type Element } from "./schema.js";

/** 页面输入与导出文件的最大体积，防止异常输入耗尽内存。 */
export const MAX_BYTES = 10 * 1024 * 1024;
/** 检查任意 JSON 输入的深度、数量与危险键，先于递归 schema 执行。 */
export function guardJson(value: unknown): void {
  const pending = [{ value, depth: 0 }];
  let count = 0;
  while (pending.length) {
    const item = pending.pop()!;
    if (++count > 500000 || item.depth > 160) throw new Error("JSON exceeds the depth or complexity limit.");
    if (item.value !== null && typeof item.value === "object") {
      for (const [key, child] of Object.entries(item.value)) {
        if (["__proto__", "prototype", "constructor"].includes(key)) throw new Error(`Unsupported JSON key: ${key}`);
        pending.push({ value: child, depth: item.depth + 1 });
      }
    } else if (typeof item.value === "number" && !Number.isFinite(item.value)) {
      throw new Error("JSON numbers must be finite.");
    } else if (!["string", "number", "boolean"].includes(typeof item.value) && item.value !== null) {
      throw new Error("Expected a valid JSON value.");
    }
  }
  if (Buffer.byteLength(JSON.stringify(value)) > MAX_BYTES) throw new Error("JSON exceeds 10 MiB.");
}

/** 检查迁移自原校验脚本的容器枚举、间距和网格轨道契约。 */
function validateContainer(node: Element): void {
  const enums: Record<string, string[]> = {
    /** 布局模式。 */
    container_type: ["flex", "grid"],
    /** 内容宽度模式。 */
    content_width: ["boxed", "full"],
    /** 主轴方向。 */
    flex_direction: ["", "row", "column", "row-reverse", "column-reverse"],
    /** 换行模式。 */
    flex_wrap: ["", "nowrap", "wrap"],
    /** 主轴对齐。 */
    flex_justify_content: ["", "flex-start", "center", "flex-end", "space-between", "space-around", "space-evenly"],
    /** 交叉轴对齐。 */
    flex_align_items: ["", "flex-start", "center", "flex-end", "stretch"],
    /** 网格自动填充方向。 */
    grid_auto_flow: ["", "row", "column"],
    /** 网格水平对齐。 */
    grid_justify_items: ["", "start", "center", "end", "stretch"],
    /** 网格垂直对齐。 */
    grid_align_items: ["", "start", "center", "end", "stretch"]
  };
  for (const [key, value] of Object.entries(node.settings)) {
    const base = key.replace(/_(tablet_extra|mobile_extra|widescreen|tablet|mobile|laptop)$/, "");
    const location = `${node.id}.settings.${key}`;
    if (enums[base] && (typeof value !== "string" || !enums[base].includes(value))) throw new Error(`${location}: invalid option.`);
    if (["container_type", "content_width"].includes(base) && base !== key) throw new Error(`${location}: responsive suffix not supported.`);
    if (["flex_gap", "grid_gaps", "grid_columns_grid", "grid_rows_grid"].includes(base)) {
      if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${location}: expected an object.`);
      if (["flex_gap", "grid_gaps"].includes(base)) {
        if (typeof value.unit !== "string" || !["string", "number"].includes(typeof value.row) || !["string", "number"].includes(typeof value.column) || (value.isLinked !== undefined && typeof value.isLinked !== "boolean")) throw new Error(`${location}: invalid gap value.`);
      } else if (value.unit === "fr") {
        if (typeof value.size !== "number" || !Number.isInteger(value.size) || value.size < 1 || value.size > 12) throw new Error(`${location}: expected 1–12 grid tracks.`);
      } else if (value.unit !== "custom" || typeof value.size !== "string" || !value.size.trim()) throw new Error(`${location}: invalid custom grid tracks.`);
    }
  }
}

/** 校验完整页面：结构、全局 ID、经典布局层级与九种基础部件。 */
export function validateDocument(input: unknown): Document {
  guardJson(input);
  const document = documentSchema.parse(input);
  const ids = new Set<string>();
  /** 深度优先检查节点并限制经典布局的父子关系。 */
  function visit(node: Element, parent?: Element, depth = 0): void {
    if (depth > 64 || ids.size >= 10000) throw new Error("Page exceeds 64 levels or 10,000 elements.");
    if (ids.has(node.id)) throw new Error(`Duplicate element ID: ${node.id}`);
    ids.add(node.id);
    if (node.elType === "widget") {
      if (!node.widgetType || node.elements.length) throw new Error(`${node.id}: widgetType is required; children are not allowed.`);
      const rows = Array.isArray(node.settings) ? undefined : node.settings.icon_list;
      if (node.widgetType === "icon-list" && rows !== undefined) {
        if (!Array.isArray(rows)) throw new Error(`${node.id}.icon_list: expected an array.`);
        const rowIds = new Set<string>();
        for (const row of rows) {
          if (!row || typeof row !== "object" || Array.isArray(row) || typeof row._id !== "string" || !row._id || rowIds.has(row._id)) throw new Error(`${node.id}.icon_list: missing or duplicate row ID.`);
          rowIds.add(row._id);
        }
      }
    } else if (node.widgetType !== undefined) throw new Error(`${node.id}: widgetType is only valid for widgets.`);
    if (node.elType === "column" && parent?.elType !== "section") throw new Error(`${node.id}: a column must belong to a section.`);
    if (parent?.elType === "section" && node.elType !== "column") throw new Error(`${node.id}: sections can only contain columns.`);
    if (node.elType === "container") validateContainer(node);
    for (const child of node.elements) visit(child, node, depth + 1);
  }
  for (const root of document.content) visit(root);
  return document;
}
