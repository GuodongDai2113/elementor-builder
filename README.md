# Elementor Builder

Elementor Builder 提供经典 Elementor 元素设定查询、页面 JSON 树编辑和文件导入导出，支持 Flex/Grid 容器布局，通过 stdio 提供 MCP 工具接口。

## 安装和启动

需要 Node.js 20.19 或更新版本。

```powershell
npm ci
npm run build
npm start
```

MCP 客户端通用配置示例：

```json
{
  "mcpServers": {
    "elementor-builder": {
      "command": "node",
      "args": ["/path/to/elementor-builder/build/bin/elementor-builder-mcp.js"],
      "env": {
        "ELEMENTOR_BUILDER_PROJECT_DIR": "/path/to/project"
      }
    }
  }
}
```

将示例路径替换为实际的安装目录和项目目录。如果客户端找不到 Node，可将 `command` 设置为 Node 可执行文件的绝对路径。

`.env.example` 仅说明环境变量，不自动加载。项目目录默认是服务进程的启动工作目录，也可通过 `ELEMENTOR_BUILDER_PROJECT_DIR` 指定。stdio 的标准输出专用于 MCP 协议。

JSON 导入、导出目录统一按以下规则确定：

- 项目已有 `.agents` 文件夹：使用 `项目目录/.agents/elementor-page`。
- 项目没有 `.agents` 文件夹：使用 `项目目录/elementor-page`。

服务按需创建 `elementor-page`，不会为了导出创建 `.agents`。每次文件操作都检查该规则；之后新增 `.agents` 会切换目录，已有文件不会自动搬迁。

## 工具

提供设定查询与页面操作两类功能，共 14 个工具。

| 工具 | 功能与主要参数 |
| --- | --- |
| `elementor_common_query` | `topic`: all / format / styles / pro / dynamic / catalog / library；按主题查询经典设定 |
| `elementor_container_query` | `layout`: all / flex / grid；容器指南、Pro 扩展与示例；`view: source` 查看分页源码声明 |
| `elementor_widget_query` | 默认 `mode: common` 仅显示常用部件；`mode: all` 开放全部条目及直查；支持 `plugin` / `search` 筛选与 guide / source 视图 |
| `elementor_template_create` | `title`、可选 `postType` / `templateType` / `pageSettings` / `conditions`；创建页面或库模板 |
| `elementor_template_update` | `templateId`，更新标题、模板类型、文档设置或显示条件；支持 `expectedRevision` |
| `elementor_template_query` | `templateId`、`view`: tree / hierarchy；支持 `maxDepth`、`includeSettings`，层级视图支持 `widgetType` / `offset` / `limit` |
| `elementor_template_element_query` | `templateId`、`elementId`；子树、父 ID 和索引；支持 `maxDepth` / `includeSettings` |
| `elementor_template_element_create` | `templateId`、`element`、可选 `parentId` / `index` |
| `elementor_template_element_update` | `templateId`、`elementId`、`settings`、可选 `unset` |
| `elementor_template_element_delete` | `templateId`、`elementId`；删除整个子树 |
| `elementor_template_element_move` | `templateId`、`elementId`、可选 `parentId` / `index` |
| `elementor_template_element_batch` | `templateId`、`operations`；1–100 个有序编辑操作 |
| `elementor_template_import` | `data` / `file` 二选一；支持模板、元素树及库配置包，可指定目标类型和条件 |
| `elementor_template_export` | `templateId`、`format`: template / data / library、可选 `filename` |

所有元素修改工具支持可选 `expectedRevision`，与当前修订号不一致时拒绝修改。批处理中的每项增加 `operation`: create / update / delete / move，其他字段与相应单条工具一致。

### 精简知识查询与精准定位

单部件指南默认保留公共资料。传入 `includeCommon: false` 可省略 `common`，改为返回 `commonQueries` 主题入口，需要时调用 `elementor_common_query` 展开：

```json
{"widget":"heading","includeCommon":false}
```

部件和容器的 `view: "source"` 均支持 `controlKey`（键名精确匹配）、`controlSearch`（键名子串搜索）、`controlType`（类型）和 `receiver`（接收者）。条件按交集组合，先筛选再分页，保留来源及重复声明。例如查询 Form 的必填开关：

```json
{"widget":"form","mode":"all","view":"source","controlKey":"required","controlType":"SWITCHER","receiver":"$repeater"}
```

`controlKey` 和 `receiver` 区分大小写；`controlSearch` 忽略大小写及首尾空格，仅搜索静态字符串键。`controlType` 支持类型字符串、PHP 常量名（如 `SWITCHER`）或完整表达式（如 `Controls_Manager :: SWITCHER`），忽略大小写和空白，不执行 PHP。这些参数只应用于源码视图，不代表运行时最终设置。

目录和源码均返回 `total`、`offset`、`limit`、`nextOffset`，`total` 为筛选后总数，`nextOffset: null` 表示没有下一页。源码默认每页 40 条；目录省略 `offset` 和 `limit` 时保持完整返回（`limit: null`），指定任意一个则启用分页，默认偏移 0、每页 40 条，上限 100。目录的 `widgets`、`entries`、`pageEditorWidgets` 均对应当前页。例如：

```json
{"mode":"all","offset":100,"limit":1}
```

目录 `search` 忽略首尾空格，支持常用中文别名（如“标题”“选项卡”“表单”），精确匹配的部件名或别名优先。中文搜索仍遵守 `mode` 和 `plugin` 筛选，“表单”需要 `mode: "all"`。

分页参数不裁剪人工指南。容器默认 `layout` 仅筛选示例；指定 `compactGuide: true` 且布局为 `flex` / `grid` 时，还会省略另一布局的专属章节，保留全部共享说明、Pro 说明和来源，并返回 `guideTruncated: true`。源码声明不按布局过滤：

```json
{"layout":"grid","compactGuide":true}
```

所有知识查询均返回 `versions`、`verifiedDate`、`atomicIncluded` 和 `knowledgeScope`，说明打包资料的适用版本及静态范围。知识文件和解析后的 JSON 按需缓存在当前进程中，同一路径的并发请求共享读取，读取或解析失败可重试。修改或升级打包知识库后需重启服务以刷新缓存；返回对象与缓存隔离。

### 页面局部读取

页面树和元素查询默认返回完整副本。指定 `maxDepth`（0–64）可限制深度：页面的根元素或元素查询的目标节点均为第 0 层，保留该层及之前的节点。`includeSettings: false` 省略元素 `settings` 和文档 `page_settings`。例如调用 `elementor_template_query`：

```json
{"templateId":"页面ID","maxDepth":0,"includeSettings":false}
```

局部查询返回 `truncated`；被省略后代的节点返回 `omittedChildren`（直接子元素数量），`elements` 为 `[]`。数据仍包含当前 `revision`。这些结果用于查看，完整数据和导出不受影响；裁剪结果不应作为完整模板覆盖保存。

层级视图按文档顺序遍历，支持精确 `widgetType` 筛选、`maxDepth` 和分页。筛选不阻断祖先遍历，返回的 `parentId`、`index`、`depth` 保留原始位置：

```json
{"templateId":"页面ID","view":"hierarchy","widgetType":"heading","offset":0,"limit":20}
```

`total` 是深度限制及类型筛选后的条目总数，`nextOffset` 指向下一页或为 null。省略两个分页参数时返回全部匹配条目；指定任一参数时默认偏移 0、每页 100 条，上限 1000。`truncated` 表示深度或分页省略了内容，`filtered` 表示启用了类型筛选。层级视图始终不包含设置，忽略 `includeSettings`；树视图传入 `widgetType`、`offset` 或 `limit` 会报错。

## 调用示例

先调用 `elementor_template_create`：

```json
{"title":"产品介绍"}
```

把返回的 `templateId` 填入 `elementor_template_element_batch`：

```json
{
  "templateId": "替换为返回的页面ID",
  "expectedRevision": 1,
  "operations": [
    {
      "operation": "create",
      "element": {
        "id": "a123bcd",
        "elType": "container",
        "settings": {"container_type":"flex","flex_direction":"column","content_width":"full"}
      }
    },
    {
      "operation": "create",
      "parentId": "a123bcd",
      "element": {
        "elType": "widget",
        "widgetType": "heading",
        "settings": {"title":"欢迎了解我们的产品","header_size":"h1"}
      }
    }
  ]
}
```

调用 `elementor_template_export`：

```json
{"templateId":"替换为返回的页面ID","format":"template"}
```

返回绝对文件路径、字节数和 SHA-256。`template` 是含 `title/type/version/page_settings/content` 的完整模板；`data` 是解码后的 `_elementor_data` 数组，不进行二次 JSON 编码。

## 模板库：Header、Footer 等

使用 `postType: "elementor_library"` 创建模板库文档，`templateType` 指定模板类型。支持 page、section、container、header、footer、single、single-post、single-page、archive、search-results、error-404、popup 和 loop-item，均为经典文档类型。

创建 Header 示例（`elementor_template_create`）：

```json
{
  "title": "网站页头",
  "postType": "elementor_library",
  "templateType": "header",
  "pageSettings": {"content_wrapper_html_tag":"header"},
  "conditions": ["include/general"]
}
```

Header/Footer 默认设置对应的文档 HTML 标签。模板类型不是容器类型：文档设置位于 `pageSettings`，元素布局设置位于各元素的 `settings`。非 page 模板省略 `postType` 时自动使用 `elementor_library`。

使用 `elementor_template_update` 修改文档配置：

```json
{
  "templateId": "替换为返回的页面ID",
  "conditions": ["include/general", "exclude/singular/page/42"]
}
```

`conditions` 整体替换，空数组清除条件；`pageSettings` 按键合并，`unset` 删除指定设置键。查询会返回目标文章类型及显示条件，元素编辑会保留这些配置。

`format: "template"` 导出 Elementor 模板 JSON，保留 `type` 和 `page_settings`，不包含单独的显示条件。需要完整保存库配置时使用 `format: "library"`；该格式是 Elementor Builder 配置包，可通过 `elementor_template_import` 恢复，不是 Elementor 原生模板上传格式。

这些操作维护模板数据，不会创建 WordPress 文章或发布模板显示条件。模板中的元素仍遵循 `pageEditorSupported` 的支持范围。设定规则和源码依据见[模板库指南](knowledge/references/template-library.md)，也可通过 `elementor_common_query` 的 `topic: "library"` 查询。

## 编辑和存储规则

- 页面保存在当前进程内存中，重启后清空；结束前请导出，后续通过导入继续编辑。
- 自动生成七位十六进制元素 ID，导入和更新保留已有 ID。批量操作需要引用新元素时，可以显式指定 ID。
- 根级位置使用省略或为 `null` 的 `parentId`。`index` 从 0 开始，省略则追加；移动索引以源节点移除后的目标数组为准。
- 更新按设置顶层键浅合并，复杂值整体替换；`unset` 删除指定键。不会自动删除 `__globals__` 或 `__dynamic__`，需调用方明确处理冲突绑定。
- 每批在副本上执行，每项执行后校验；任何失败均回滚整批。成功批次只递增一次修订号。
- 导入接受完整模板、元素数组或单元素。支持旧式 section/column 层级，保留扩展元数据；新建布局使用 container。
- 文件只允许交换目录直接包含的 JSON 文件；导出只接受简单文件名，绝不覆盖已有文件。需要新版本时省略文件名或换一个名字。
- 限制为每进程 100 个页面、每页 10000 个元素、元素深度 64 层、JSON 深度 160 层、单个导入/导出文件 10 MiB。格式化输出也受体积限制。
