# 本地经典控件源码索引

核对日期：2026-12-03。知识库基于 Elementor **4.3.1**、Elementor Pro **4.4.1** 的经典 PHP 控件声明，提供静态设定参考。

## 查询范围

`catalog/index.json` 收录 138 个具有字面量 `get_name()`、且可追溯到经典 `Widget_Base` 的部件类：基础版 36 个，Pro 102 个。它是源码类目录，不代表当前站点已经注册、授权、启用或能显示所有这些部件。目录也包含旧版、主题、WooCommerce、浮动组件等有上下文限制的部件。

`elementor_widget_query`：

- 默认 `mode: "common"` 仅返回[常用的 22 个部件](common-widgets.md)。显式设置 `mode: "all"` 才开放全部索引，可用 `plugin` 过滤 `elementor` / `elementor-pro`，或用 `search` 搜索名称。容器通过 `elementor_container_query` 查询。
- 指定 `widget`、`view: "guide"` 时返回人工指南或通用使用指引及源码摘要。
- 指定 `widget`、`view: "source"` 时分页返回控件声明。`offset` 从 0 开始，`limit` 默认 40、最大 100，按 `nextOffset` 继续。
- 原九种部件有人工整理的保存值指南，`pageEditorSupported: true`。其他部件当前是知识查询范围，**并未因此扩展页面编辑器的九部件白名单**。

例如：`{"widget":"form","mode":"all","view":"source","offset":0,"limit":40}`。查询继承的按钮控件可使用 `{"widget":"button","view":"source"}`。非常用部件的指南和源码直查也必须设置 `mode: "all"`；插件筛选与搜索不会自动启用全部模式，后续分页仍需携带该模式。

## 如何阅读源码声明

| 字段 | 含义 |
| --- | --- |
| `key` | 控件名；若为 `phpExpression` 则尚需运行时展开，不能把表达式写进 JSON |
| `method` | add_control / add_responsive_control / add_group_control / update_control |
| `receiver` | `$this` 通常为该类的控件栈；`$repeater` 为重复行控件；其他对象需结合源文件判断 |
| `responsive` | 是否直接调用 add_responsive_control；不代表组控件成员一定非响应式 |
| `constraints.type` | PHP 控件类型常量，指示保存值形状；不是要保存到 settings 的字段 |
| `optionKeys` | 静态 options 的键；单选值使用键，不能使用翻译标签 |
| `optionsSource` | 选项由菜单、分类、动作注册表等动态产生，不能凭空列举 |
| `constraints.return_value` | 开关启用时保存的确切值，不总是 `"yes"` |
| `condition` / `conditions` | 依赖控件值，属于生成前约束，不是页面 settings 的内容 |
| `prefix` | 组控件注册名称；最终保存键通常是前缀加下划线再加成员键 |
| `source` / `line` / `sha256` | 插件相对路径、控件调用行号和原文件摘要，用于复核与版本比对 |

静态提取只解析字面量和嵌套数组，不执行 PHP。所有不确定表达式均放在 `phpExpression` 中。保留了可静态解析的父类和 trait，但各来源分开列出；不能把声明顺序当作最终控件覆盖顺序。条件性代码分支、section 级条件、skin、自定义查询组、表单 action、模块钩子、过滤器、循环产生的控件仍可能补充或改变最终契约。`default` 也只是源码默认值，不要求写入模板。

编辑器标签、普通提示、原子表单推广入口不作为保存值参考；仍需自行区分隐藏运行时字段和内容字段。重复行字段应放在对应 repeater 行内，不能平铺到部件 settings。

## 保存值形状

| 经典控件 | 保存值 |
| --- | --- |
| TEXT / TEXTAREA / WYSIWYG / CODE | 字符串，包括富文本 HTML |
| NUMBER | JSON 数值；遵循 min/max/step |
| SELECT / CHOOSE | options 的键，通常为字符串 |
| SELECT2 | 单选通常为标识；multiple=true 时为标识数组；保持目标站导出类型 |
| SWITCHER / POPOVER_TOGGLE | return_value 指定的字符串；缺省开关通常是 `"yes"` / `""` |
| SLIDER | `{ "unit":"px", "size":24, "sizes":[] }`；范围滑块可能使用 sizes 对象 |
| DIMENSIONS | `{ "unit":"px", "top":"16", "right":"16", "bottom":"16", "left":"16", "isLinked":true }` |
| GAPS | `{ "unit":"px", "row":"24", "column":"16", "isLinked":false }` |
| MEDIA | `{ "id":0, "url":"实际资源地址" }` |
| GALLERY | 媒体对象数组，不能当成元素树 |
| URL | `{ "url":"实际链接", "is_external":"on", "nofollow":"", "custom_attributes":"" }` |
| ICONS | `{ "value":"fas fa-check", "library":"fa-solid" }`；SVG 使用媒体对象作为 value |
| REPEATER | 行对象数组，每行使用唯一 `_id`；具体成员由该 repeater 定义 |
| FONT / COLOR | 字符串；全局引用另保存在 `__globals__` |

动态标签、查询、模板选择、表单专用 repeater 可能使用自定义控件类型；以对应源码和真实导出为准，不套用未知控件的值形状。

## 经典、嵌套与原子系统边界

经典树仍使用 `elType/widgetType/settings/elements`。`nested-tabs`、`nested-accordion`、`nested-carousel`、`mega-menu`、`off-canvas` 是经典嵌套部件，不能只因为名称含 nested 就视为原子元素；但它们的 item-to-container 对应关系不能用普通叶子部件模型代替。本目录把它们标记为 `nested: true`，当前页面编辑器不开放这些部件。

排除所有带 atomic 路径的源文件、Atomic 命名空间/类、原子推广控件。不要生成原子 typed props、原子样式模型、原子组件、原子循环或 V4 原子表单数据。本索引不描述这些格式。

## 更新来源

生成器是 `scripts/build_classic_catalog.py`，必须显式传入两个插件根目录；MCP 启动只读取已生成的 JSON，不需要用户机器上安装插件。运行示例见项目 README。源码文件摘要在每个条目中保存；新版本重建后应重新审阅条件、继承和人工示例。
