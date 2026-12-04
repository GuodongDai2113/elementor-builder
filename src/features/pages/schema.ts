import { z } from "zod";

/** 严格 JSON 值类型，不包含未定义值和可执行对象。 */
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
/** 递归校验 JSON，拒绝非有限数值。 */
export const jsonSchema: z.ZodType<Json> = z.lazy(() => z.union([
  z.null(), z.boolean(), z.number().finite(), z.string(), z.array(jsonSchema), z.record(jsonSchema)
]));
/** Elementor 设置允许对象或空数组。 */
export const settingsSchema = z.union([z.record(jsonSchema), z.array(z.never()).length(0)]);
/** 已核对的经典模板文档类型，不包括原子文档。 */
export const templateTypes = ["page", "section", "container", "header", "footer", "single", "single-post", "single-page", "archive", "search-results", "error-404", "popup", "loop-item"] as const;
/** 模板显示条件的存储形式，如 include/general 或 exclude/singular/page/42；只校验语法，站点规则由 Elementor 解析。 */
export const conditionsSchema = z.array(z.string().regex(/^(include|exclude)\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+){0,2}$/, "Use include/exclude followed by a condition path.")).max(100);
/** 创建和导入时可指定的模板目标配置。 */
export const documentOptionsSchema = z.object({
  /** WordPress 目标文章类型，非 page 模板默认使用 elementor_library。 */
  postType: z.enum(["page", "elementor_library"]).optional().describe("Target post type; inferred from templateType when omitted."),
  /** Elementor 文档类型，对应模板信封的 type。 */
  templateType: z.enum(templateTypes).optional().describe("Document type, such as header or footer."),
  /** Theme Builder 显示条件，与页面设置分开保存。 */
  conditions: conditionsSchema.optional().describe("Display condition paths, e.g. include/general. An empty array clears conditions.")
}).strict();
/** 已校验的文档目标配置。 */
export type DocumentOptions = z.infer<typeof documentOptionsSchema>;
/** 文档设置更新参数，嵌套设置整体替换。 */
export const pageUpdateSchema = documentOptionsSchema.extend({
  /** 可选的新标题。 */
  title: z.string().min(1).optional(),
  /** 按键合并的文档级设置。 */
  pageSettings: z.record(jsonSchema).optional(),
  /** 要删除的文档设置键。 */
  unset: z.array(z.string().min(1)).optional()
});
/** 文档更新的业务参数。 */
export type PageUpdate = z.infer<typeof pageUpdateSchema>;
/** 有完整参考资料的九种经典部件。 */
export const widgetNames = ["heading", "button", "image", "icon-list", "image-box", "html", "divider", "counter", "text-editor"] as const;
/** 页面中的经典元素，保留导入数据的扩展字段。 */
export interface Element {
  /** 页面内唯一的元素标识。 */
  id: string;
  /** 元素结构类型。 */
  elType: "container" | "widget" | "section" | "column";
  /** 基础部件类型，仅 widget 使用。 */
  widgetType?: string;
  /** 内部区段标记，不表示普通父子关系。 */
  isInner?: boolean;
  /** 使用原始键名保存的设置。 */
  settings: Record<string, Json> | never[];
  /** 按顺序排列的子元素。 */
  elements: Element[];
  /** 导入时保留的其他字段。 */
  [key: string]: unknown;
}
/** 递归结构校验，唯一性和深度由页面校验补充。 */
export const elementSchema: z.ZodType<Element> = z.lazy(() => z.object({
  /** 原始或自动生成的元素 ID。 */
  id: z.string().min(1),
  /** 经典元素种类。 */
  elType: z.enum(["container", "widget", "section", "column"]),
  /** 支持的部件名称。 */
  widgetType: z.enum(widgetNames).optional(),
  /** 保留原始内部区段标记。 */
  isInner: z.boolean().optional(),
  /** 元素设置。 */
  settings: settingsSchema,
  /** 完整子元素集合。 */
  elements: z.array(elementSchema)
}).passthrough());
/** 完整模板结构，兼容导入元数据。 */
export const documentSchema = z.object({
  /** 模板名称。 */
  title: z.string().min(1),
  /** 模板类型，例如 page。 */
  type: z.string().min(1),
  /** JSON 数据格式版本。 */
  version: z.literal("0.4"),
  /** 页面级设置。 */
  page_settings: settingsSchema,
  /** 页面根节点。 */
  content: z.array(elementSchema)
}).passthrough();
/** 校验后的模板类型。 */
export type Document = z.infer<typeof documentSchema>;
/** 新建元素的参数契约。 */
export const newElementSchema = z.object({
  /** 可选 ID，省略时生成七位十六进制字符串。 */
  id: z.string().min(1).optional(),
  /** 新布局使用容器或基础部件。 */
  elType: z.enum(["container", "widget"]),
  /** widget 必须指定的部件类型。 */
  widgetType: z.enum(widgetNames).optional(),
  /** 初始设置。 */
  settings: settingsSchema.optional(),
  /** 可选的完整子树，子节点必须包含 ID。 */
  elements: z.array(elementSchema).optional()
}).strict();
/** 插入位置公共参数。 */
const positionShape = {
  /** 父元素 ID，省略或 null 表示根级。 */
  parentId: z.string().min(1).nullable().optional(),
  /** 最终同级索引，移动时以移除源元素后的数组为准。 */
  index: z.number().int().nonnegative().optional()
};
/** 四种编辑操作，批处理与单条工具使用相同契约。 */
export const operationSchema = z.discriminatedUnion("operation", [
  z.object({
    /** 创建操作。 */
    operation: z.literal("create"),
    ...positionShape,
    /** 初始元素。 */
    element: newElementSchema
  }).strict(),
  z.object({
    /** 更新设置操作。 */
    operation: z.literal("update"),
    /** 目标 ID。 */
    elementId: z.string().min(1),
    /** 按键合并设置，嵌套值整体替换。 */
    settings: z.record(jsonSchema).default({}),
    /** 要移除的设置键。 */
    unset: z.array(z.string().min(1)).default([])
  }).strict(),
  z.object({
    /** 删除元素及后代。 */
    operation: z.literal("delete"),
    /** 目标 ID。 */
    elementId: z.string().min(1)
  }).strict(),
  z.object({
    /** 保留 ID 移动子树。 */
    operation: z.literal("move"),
    /** 源元素 ID。 */
    elementId: z.string().min(1),
    ...positionShape
  }).strict()
]);
/** 校验后的编辑操作类型。 */
export type Operation = z.infer<typeof operationSchema>;
