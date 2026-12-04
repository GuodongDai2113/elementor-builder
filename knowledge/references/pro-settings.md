# Elementor Pro 的经典共享设置

基线：Core 4.3.1 + Pro 4.4.1，本地源码核对于 2026-12-03。以下全部是经典元素的 `settings`，可用于适用的既有部件或容器。Pro 文件存在不等于目标站已启用模块、授权功能或依赖插件；生成前核对目标站能力。

## 自定义 CSS

`custom_css` 是 CSS 字符串，非响应式字段。Pro 用当前元素的唯一选择器替换 `selector`，然后写入 CSS。不要把 `{{WRAPPER}}` 等控件注册占位符写进保存值。示例：

```json
{"custom_css":"selector { border-radius: 16px; }\nselector a:focus-visible { outline: 2px solid #2563eb; }"}
```

页面级也有 `page_settings.custom_css`，使用文档 CSS wrapper。不要把页面级字段与部件设置混淆。共享选择器最好依赖自定义 CSS 类及稳定结构，优化 DOM 输出功能可能移除 `.elementor-widget-container` 包裹层。

来源：Pro `modules/custom-css/module.php` 的 `replace_go_pro_custom_css_controls`、`add_post_css`、`add_page_settings_css`。需要 `custom-css` 功能；站点级 Global CSS 是另一项能力。

## 自定义 HTML 属性

保存键为 **`_attributes`**，值是每行一项 `key|value` 的字符串：

```json
{"_attributes":"aria-label|服务内容\ndata-section|services"}
```

这些属性加到外层 wrapper；链接对象里的 `custom_attributes` 是另一位置。不要使用 `_attributes` 替代 `_element_id`、`_css_classes` 或容器的 `css_classes`。本地渲染黑名单包括 `id`、`class`、`data-id`、`data-settings`、`data-element_type`、`data-widget_type`、`data-model-cid`，且过滤器还能修改黑名单。该字段支持动态标签，不支持普通 responsive 后缀。

来源：Pro `modules/custom-attributes/module.php`。需要 `custom-attributes` 功能。

## Sticky

| 保存键 | 值 | 响应式 / 条件 |
| --- | --- | --- |
| `sticky` | `""` / `"top"` / `"bottom"` | 非响应式；空字符串关闭 |
| `sticky_on` | 如 `["desktop","tablet"]` | 设备数组，按目标站活动断点选择 |
| `sticky_offset` | 数值 0–500 | 支持 responsive；不是 slider |
| `sticky_effects_offset` | 数值 0–1000 | 支持 responsive；达到偏移后启用 effects 状态 |
| `sticky_anchor_link_offset` | 数值 0–500 | 支持 responsive；锚点偏移 |
| `sticky_parent` | `"yes"` / `""` | 非响应式；限制在父级范围，须属于源码允许的元素类型 |

上述附属字段需 `sticky` 非空。`sticky_on` 不能写成 `sticky_mobile: true`。设备数组来自站点断点，不能预设所有额外设备已开启。

```json
{
  "sticky": "top",
  "sticky_on": ["desktop","tablet"],
  "sticky_offset": 0,
  "sticky_offset_tablet": 12,
  "sticky_effects_offset": 80
}
```

来源：Pro `modules/sticky/module.php`。注册于经典 section、container、common 的 effects 区域。`sticky_parent` 对 section 有内部区段约束，容器注册也检查 container 功能。不要与容器 `position` 或部件 `_position` 混为一谈。

## 滚动和鼠标动效

组名为 `motion_fx`，最后保存键是组前缀加成员名。因成员本身包含 motion_fx，开关键会出现重复：

| 保存键 | 值 / 用法 |
| --- | --- |
| `motion_fx_motion_fx_scrolling` | `"yes"` / `""`，启用滚动效果 |
| `motion_fx_motion_fx_mouse` | `"yes"` / `""`，启用鼠标效果；旧 section 排除此效果 |
| `motion_fx_devices` | 设备数组；滚动效果开启时使用 |
| `motion_fx_range` | `""` / `"viewport"` / `"page"` |
| `motion_fx_translateY_effect` | `"yes"` 启用垂直位移效果，还需滚动总开关 |
| `motion_fx_translateY_direction` | `""` 向上 / `"negative"` 向下 |
| `motion_fx_translateY_speed` | slider，源码默认 size=4，速度上限 10 |
| `motion_fx_translateY_affectedRange` | 范围 slider，sizes 是 start/end 对象，非普通尺寸数组 |
| `motion_fx_transform_origin_x` | `"left"` / `"center"` / `"right"` |
| `motion_fx_transform_origin_y` | `"top"` / `"center"` / `"bottom"` |

```json
{
  "motion_fx_motion_fx_scrolling": "yes",
  "motion_fx_devices": ["desktop"],
  "motion_fx_translateY_effect": "yes",
  "motion_fx_translateY_direction": "",
  "motion_fx_translateY_speed": {"unit":"px","size":2,"sizes":[]},
  "motion_fx_translateY_affectedRange": {"unit":"%","sizes":{"start":0,"end":100}}
}
```

不要为这些直接声明的 group 成员随意追加 responsive 后缀。背景效果使用组名 `background_motion_fx`，因此背景滚动总开关为 `background_motion_fx_motion_fx_scrolling`，还受到经典背景模式等条件限制。透明度、模糊、旋转、缩放的字段名和范围与 translateY 不完全相同，不能简单替换单词推导全部字段。

来源：Pro `modules/motion-fx/module.php`、`controls-group.php`；Core `includes/controls/groups/base.php` 的前缀与成员展开逻辑。普通 Transform 与 Pro Motion FX 是两组设置。

## 显示条件、模板与弹窗

经典元素显示条件使用 `e_display_conditions`。本地 Pro 读取其第一个成员再进行 JSON 解码，不是简单的布尔值或条件对象。条件种类、嵌套组和站点上下文需相应模块解析；优先保留真实导出结构，不凭空拼接。`hide_mobile` 等响应式可见性仅影响设备样式，不能替代服务器端显示条件。

Theme Builder 的模板发布条件、Popup 的触发和显示规则并不全部保存在元素树内；`template_id`、全局部件引用、菜单 ID、Loop 模板和 WooCommerce 对象依赖目标站。导出一棵页面树不会自动建立这些对象或注册它们的发布条件。

来源：Pro `modules/display-conditions/module.php` 的经典 `add_control_to_advanced_tab` 与 `get_saved_conditions` 路径。该文件同时包含原子系统桥接代码，本知识库只采用经典路径。
