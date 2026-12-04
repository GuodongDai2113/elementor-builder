import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { PageService } from "../features/pages/service.js";
import { FileExchange } from "../config/files.js";
import { jsonSchema, operationSchema, settingsSchema, documentOptionsSchema, pageUpdateSchema } from "../features/pages/schema.js";
import { commonQuery, commonTopics, containerQuery, widgetQuery } from "../features/knowledge/service.js";
import { formatToolError } from "./errors.js";

/** 创建隔离的 MCP 实例及内存页面仓库，注册设定查询与页面编辑工具。 */
export function createMcpServer(projectDirectory?: string): McpServer {
  const pages = new PageService();
  const files = new FileExchange(projectDirectory);
  const server = new McpServer({ name: "elementor-builder", version: "0.1.0" }, {
    instructions: "Look up classic Elementor settings, create or import a page, edit it by templateId, then export JSON. Pages are kept in memory; export before restarting. Use mode=all for the full widget catalog and check pageEditorSupported before editing. Atomic elements are not supported."
  });
  /** 为所有工具统一注册参数、只读注解以及可诊断的失败结果。 */
  function register<S extends z.ZodRawShape>(name: string, description: string, shape: S, readonly: boolean, handler: (input: z.infer<z.ZodObject<S>>) => unknown | Promise<unknown>): void {
    server.registerTool<z.ZodRawShape, z.ZodRawShape>(name, {
      description,
      inputSchema: shape,
      annotations: { readOnlyHint: readonly, destructiveHint: !readonly, openWorldHint: false }
    }, async (input) => {
      try {
        const result = await handler(input as z.infer<z.ZodObject<S>>);
        return { content: [{ type: "text" as const, text: JSON.stringify(result) }], structuredContent: result as Record<string, unknown> };
      } catch (error) {
        return { isError: true, content: [{ type: "text" as const, text: formatToolError(error) }] };
      }
    });
  }
  register("elementor_common_query", "Look up shared settings, template types, JSON formats, and dynamic tags by topic.", {
    /** 按主题缩小资料范围，默认返回全部指南。 */
    topic: z.enum(commonTopics).default("all")
  }, true, ({ topic }) => commonQuery(topic));
  /** 目录和源码共用的分页及筛选参数，人工指南不应用这些条件。 */
  const knowledgeViewShape = {
    /** 阅读人工指南或带来源的静态控件声明。 */
    view: z.enum(["guide", "source"]).default("guide").describe("Guide text or static source declarations; source filters only apply to source view."),
    /** 目录或源码声明从零开始的偏移。 */
    offset: z.number().int().nonnegative().optional().describe("Zero-based offset after filtering, for widget lists and source view. Defaults to 0; ignored for guides."),
    /** 目录不传分页参数时保留完整返回；源码默认每页 40 条。 */
    limit: z.number().int().min(1).max(100).optional().describe("Page size (1–100). Source defaults to 40. Widget lists remain unpaged if both offset and limit are omitted; otherwise default to 40. Ignored for guides."),
    /** 源码控件键精确匹配，区分大小写。 */
    controlKey: z.string().min(1).optional().describe("Source only: exact, case-sensitive control key; preserves duplicate declarations."),
    /** 源码控件键模糊匹配，不区分大小写。 */
    controlSearch: z.string().optional().describe("Source only: case-insensitive substring of control key, trimmed before matching."),
    /** 控件类型按静态文本匹配，不执行 PHP。 */
    controlType: z.string().trim().min(1).optional().describe("Source only: type string, PHP constant name (e.g. SWITCHER), or full expression; case and whitespace insensitive."),
    /** 精确匹配源码声明接收者。 */
    receiver: z.string().min(1).optional().describe("Source only: exact receiver, e.g. $this or $repeater. All source filters are combined with AND.")
  };
  register("elementor_container_query", "Get Flex/Grid container guides, examples, or paginated control references.", {
    ...knowledgeViewShape,
    /** 要查看的示例布局种类。 */
    layout: z.enum(["all", "flex", "grid"]).default("all").describe("Selects examples. With compactGuide=true, also omits the other layout's dedicated guide section. Does not filter source declarations."),
    /** 可选裁剪另一布局的专属章节，默认保持完整指南。 */
    compactGuide: z.boolean().optional().describe("Guide only: with flex/grid, omit the other layout's dedicated section; shared sections remain. Defaults to false.")
  }, true, ({ layout, view, offset, limit, ...filters }) => containerQuery(layout, view, offset, limit, filters));
  register("elementor_widget_query", "List common widgets or look up a widget's guide and controls. Set mode=all to include less-used widgets.", {
    ...knowledgeViewShape,
    /** 单部件指南默认包含公共资料；关闭后提供按主题查询入口。 */
    includeCommon: z.boolean().default(true).describe("Single-widget guide only: false omits common documents and returns topic query links; true preserves the full response."),
    /** common 为常用模式；all 才允许查询非常用部件，适用于列表、指南及源码视图。 */
    mode: z.enum(["common", "all"]).default("common"),
    /** 可选的经典部件名称；由打包索引白名单匹配。 */
    widget: z.string().min(1).optional(),
    /** 列表按插件过滤，单部件查询时忽略。 */
    plugin: z.enum(["all", "elementor", "elementor-pro"]).default("all"),
    /** 列表按部件名称和源码路径进行大小写不敏感搜索。 */
    search: z.string().default("").describe("Widget list only: case-insensitive name/path or common Chinese alias search, trimmed; exact names and aliases rank first.")
  }, true, (input) => widgetQuery(input));
  register("elementor_template_create", "Create a page or library template, such as a header or footer, and return its templateId.", {
    ...documentOptionsSchema.shape,
    /** 页面标题。 */
    title: z.string().min(1).default("Untitled"),
    /** 页面级设置。 */
    pageSettings: settingsSchema.default({})
  }, false, ({ title, pageSettings, ...options }) => pages.create(title, pageSettings, options));
  /** 页面查询和编辑的公共定位参数。 */
  const pageShape = {
    /** 创建或导入时返回的页面 ID。 */
    templateId: z.string().min(1)
  };
  /** 乐观并发校验参数，省略时操作当前版本。 */
  const editShape = {
    ...pageShape,
    /** 预期修订号，不匹配时不执行编辑。 */
    expectedRevision: z.number().int().positive().optional()
  };
  register("elementor_template_update", "Update the title, template type, page settings, or display conditions.", {
    ...editShape,
    ...pageUpdateSchema.shape
  }, false, ({ templateId, expectedRevision, ...patch }) => pages.update(templateId, patch, expectedRevision));
  /** 页面和元素查询共用的局部读取参数。 */
  const readShape = {
    /** 查询根元素为零层，省略时读取全部后代。 */
    maxDepth: z.number().int().min(0).max(64).optional().describe("Maximum element depth, inclusive; query roots are depth 0. Omit for full depth."),
    /** 关闭时省略文档和元素设置；层级视图本身不包含设置。 */
    includeSettings: z.boolean().optional().describe("Tree/element view only: false omits settings and page_settings. Defaults to true. Partial results are not export templates.")
  };
  register("elementor_template_query", "Get a full or partial page tree, or a filtered and paginated hierarchy summary.", {
    ...pageShape,
    ...readShape,
    /** 层级视图按部件类型过滤，过滤后再分页。 */
    widgetType: z.string().min(1).optional().describe("Hierarchy only: exact widget type. Ancestors are still traversed."),
    /** 层级筛选结果从零开始的偏移。 */
    offset: z.number().int().nonnegative().optional().describe("Hierarchy only: zero-based offset after filtering."),
    /** 层级分页数量；不传分页参数时保留全部返回。 */
    limit: z.number().int().min(1).max(1000).optional().describe("Hierarchy only: 1–1000 rows, default 100 when offset or limit is supplied; otherwise unpaged."),
    /** 返回完整模板或层级摘要。 */
    view: z.enum(["tree", "hierarchy"]).default("tree")
  }, true, ({ templateId, view, ...options }) => {
    if (view === "hierarchy") return pages.hierarchy(templateId, options);
    if (options.widgetType !== undefined || options.offset !== undefined || options.limit !== undefined) throw new Error("widgetType, offset and limit require view=hierarchy.");
    return options.maxDepth === undefined && options.includeSettings === undefined ? pages.query(templateId) : pages.query(templateId, options);
  });
  register("elementor_template_element_query", "Get an element's subtree, parent, and sibling index.", {
    ...pageShape,
    ...readShape,
    /** 目标元素 ID。 */
    elementId: z.string().min(1)
  }, true, ({ templateId, elementId, ...options }) => pages.element(templateId, elementId, options.maxDepth === undefined && options.includeSettings === undefined ? undefined : options));
  /** 各编辑操作的简短英文说明，只保留理解操作所需的语义。 */
  const operationDescriptions = {
    /** 创建元素时可指定父级和插入位置。 */
    create: "Add an element at the root or inside a parent.",
    /** 设置按顶层键合并，嵌套对象整体替换。 */
    update: "Merge settings by key or remove keys with unset. Nested values are replaced.",
    /** 删除操作包括所有后代。 */
    delete: "Delete an element and its descendants.",
    /** 移动索引以移除源节点后的数组为准。 */
    move: "Move an element. The index applies after removing it from its original position."
  };
  for (const schema of operationSchema.options) {
    const operation = schema.shape.operation.value;
    const { operation: operationField, ...shape } = schema.shape;
    register(`elementor_template_element_${operation}`, operationDescriptions[operation], {
      ...editShape, ...shape
    }, false, ({ templateId, expectedRevision, ...input }) => pages.edit(templateId, [operationSchema.parse({ ...input, operation })], expectedRevision));
  }
  register("elementor_template_element_batch", "Apply up to 100 ordered edits. If any edit fails, none are saved.", {
    ...editShape,
    /** 有序的创建、更新、删除或移动操作。 */
    operations: z.array(operationSchema).min(1).max(100)
  }, false, ({ templateId, expectedRevision, operations }) => pages.edit(templateId, operations, expectedRevision));
  register("elementor_template_import", "Import a template, library bundle, or element tree from data or a JSON file.", {
    ...documentOptionsSchema.shape,
    /** 直接传入解析后的 JSON。 */
    data: jsonSchema.optional(),
    /** 交换目录中的相对文件名或绝对路径。 */
    file: z.string().min(1).optional(),
    /** 裸数组或单元素导入时使用的页面标题。 */
    title: z.string().min(1).default("Imported page")
  }, false, async ({ data, file, title, ...options }) => {
    if ((data !== undefined) === (file !== undefined)) throw new Error("Provide either data or file, not both.");
    return pages.import(file !== undefined ? await files.read(file) : data, title, options);
  });
  register("elementor_template_export", "Export template JSON, content, or a library bundle to elementor-page (under .agents when present). Return the file path and checksum.", {
    ...pageShape,
    /** 导出数据形态。 */
    format: z.enum(["template", "data", "library"]).default("template").describe("Use library to preserve display conditions; template exports Elementor template JSON."),
    /** 可选的简单 JSON 文件名，省略则生成唯一名称。 */
    filename: z.string().min(1).optional()
  }, false, async ({ templateId, format, filename }) => {
    const page = pages.query(templateId);
    return { templateId, revision: page.revision, format, conditionsIncluded: format === "library", ...await files.write(pages.export(templateId, format), filename) };
  });
  return server;
}

/** 使用标准输入输出启动 MCP，所有诊断应写入 stderr。 */
export async function startStdioServer(): Promise<void> {
  await createMcpServer().connect(new StdioServerTransport());
}
