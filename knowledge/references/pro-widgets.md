# 经典 Pro 部件的生成与依赖说明

基线：Pro 4.4.1，本地源码核对于 2026-12-03。此页补充源码索引不能自动解释的作用域、skin 和外部对象依赖。下面的保存值示例属于知识参考；当前页面工具的可编辑部件仍以 `pageEditorSupported` 为准。

## Form：行设置与动作设置

经典表单的 `widgetType` 是 **`form`**，字段在 `settings.form_fields` repeater 中。`_id` 是 repeater 行 ID，`custom_id` 是业务字段 ID，两者不能互相替代。`custom_id` 使用字母、数字、下划线并保持唯一。

```json
{
  "form_name": "联系表单",
  "form_fields": [
    {"_id":"f123abc","custom_id":"name","field_type":"text","field_label":"姓名","width":"100"},
    {"_id":"f123abd","custom_id":"email","field_type":"email","field_label":"邮箱","required":"true","width":"100"},
    {"_id":"f123abe","custom_id":"message","field_type":"textarea","field_label":"留言","rows":4,"width":"100"}
  ]
}
```

这是字段片段，不是可直接上线的完整提交配置。

| 行字段 | 形态 / 条件 |
| --- | --- |
| `required` | `"true"` / `""`，不是 JSON boolean，也不是 `"yes"` |
| `width` | `"100"` / `"80"` / `"75"` / `"70"` / `"66"` / `"60"` / `"50"` / `"40"` / `"33"` / `"30"` / `"25"` / `"20"` 或缺省；支持 responsive |
| `field_options` | select/checkbox/radio 使用多行字符串；一行 `显示文字|提交值` |
| `allow_multiple` | select 多选启用保存 `"true"` |
| `inline_list` | checkbox/radio 行内显示启用保存 `"elementor-subgroup-inline"` |
| `field_html` | HTML 字段的内容；普通字段用 field_label/placeholder 等 |

`submit_actions` 是动作 ID 数组，列表由运行时动作管理器提供。启用某动作还需其专属配置、目标地址和集成凭据；不要把任意动作名称写入数组后就声称可以提交。Email 动作有 `email_to`、`email_from`、`email_subject`、`email_content` 等设置；`[all-fields]` 是该动作支持的内容占位符。官方 `on_export` 会清理部分邮件地址；本 MCP 的通用 JSON 导出不会调用插件 PHP 的 `on_export` 钩子。

来源：`modules/forms/widgets/form.php`、`modules/forms/actions/email.php`。原子表单推广入口已排除，不能将新表单系统的数据结构混入 form_fields。

## Posts 与 Archive Posts

`posts` 通过 `Posts_Base`、skin 和 QueryControl 组合控件；只读 `posts.php` 会遗漏大量布局设置。skin 相关保存键可能含 `classic_`、`cards_` 等前缀；不要将不同 skin 的键互相替换。`_skin` 的选择还影响哪些字段有效。

查询组会以查询名称添加前缀，例如源码明确读取 `posts_post_type`。分类、文章 ID、作者、排序选项和自定义 Query ID 都依赖目标站或查询扩展；不要把 WordPress `WP_Query` 参数对象直接塞进 settings。`archive-posts` 依赖归档上下文，不能保证在普通页面具有相同数据源。

来源：`modules/posts/widgets/posts.php`、`posts-base.php`、`modules/posts/skins/`、`modules/query-control/`。源码索引保留继承声明，但不展开 skin 和运行时查询组。

## Loop Grid / Loop Carousel

经典 `loop-grid` 和 `loop-carousel` 使用目标站的 Loop 模板。`template_id` 是目标模板引用；Loop Grid 的 `posts_per_page` 为数值。内容来自查询与模板，不是把所有循环项复制成 `elements`。需先准备模板、确认文档类型和查询上下文，再处理分页及其他设置。

来源：`modules/loop-builder/widgets/loop-grid.php` 及其父类。这里是经典 Loop Builder，与原子 collection-loop/atomic-loop 不同；本资料不采用后者。

## Nav Menu 与 Mega Menu

经典 `nav-menu` 的 `menu` 来源是站点现有 WordPress 菜单；使用实际菜单标识，不能传菜单标题或虚构 ID。`layout` 可为 `horizontal` / `vertical` / `dropdown`；`pointer` 可为 `none` / `underline` / `overline` / `double-line` / `framed` / `background` / `text`，并受非 dropdown 条件限制。

`mega-menu` 是经典嵌套结构部件，包含项目及关联子容器的约束，不能把 nav-menu 设置复制过去。导入时应保留已有项目 ID 与子容器的对应关系。

来源：`modules/nav-menu/widgets/nav-menu.php`、`modules/mega-menu/widgets/mega-menu.php`。

## Gallery、Slides、价格与轮播

- `gallery` 的图像列表是媒体数据；与基础版 `image-gallery` 的控制名和布局不能默认通用。
- `slides`、`price-list`、`testimonial-carousel` 等通过 repeater 保存内容；每行 `_id` 保持唯一，不使用元素 ID 替代。
- `price-table` 的价格显示不等于结账或支付功能。支付按钮需要对应支付模块与目标站配置，不能由页面 JSON 自动建立。
- `media-carousel`、`testimonial-carousel` 与 `nested-carousel` 属于不同结构；只有后者采用嵌套子容器。

完整静态约束按对应 widget 查询源码视图，尤其注意接收对象 `$repeater`、`optionsSource` 和组控件前缀。

## Theme Builder 与 WooCommerce

`theme-post-title`、`theme-post-content`、`theme-post-featured-image`、`theme-site-logo` 等由主题/文章/Kit 上下文提供内容。源类还可能继承普通 heading/image 的控制并通过 `update_control` 替换默认值；不能仅取父类默认值。

WooCommerce 的商品、购物车、结账、账户部件需要 WooCommerce、相应页面/商品上下文及 Pro 模块可用。查询目录提供实际源码 `widgetType`，例如 `woocommerce-product-price`；不要把管理界面的显示标题翻译成 widgetType。

`template`、`global` 和主题模板的跨站引用不能仅靠保留原 ID 实现迁移。应由集成层映射目标站对象，并检查额外文档元数据及模板发布条件。
