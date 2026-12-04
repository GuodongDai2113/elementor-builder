# Widget selection and JSON settings

Each guide lists saved keys, value types/enums, responsive support, activation requirements, style prefixes, and a JSON element example. All nine widgets use `elements: []` and can be nested in containers.

| Widget guide | Main content keys | Important distinction |
|---|---|---|
| [heading](controls/heading.md) | title, header_size, link | HTML tag is header_size; font size is typography_font_size |
| [button](controls/button.md) | text, link, selected_icon, icon_align | align uses left/center/right/justify; icon_align uses row/row-reverse |
| [image](controls/image.md) | image, image_size, caption_source, link_to | image_size is a resolution string; object-fit has a hyphen |
| [icon-list](controls/icon-list.md) | view, icon_list, link_click | text, selected_icon, and link belong inside each icon_list item |
| [image-box](controls/image-box.md) | image, thumbnail_size, title_text, description_text, title_size | image_size is a width slider, thumbnail_size is image resolution |
| [html](controls/html.md) | html | Save an HTML string, not an element subtree |
| [divider](controls/divider.md) | style, look, text, html_tag, icon | look activates line_text or line_icon settings |
| [counter](controls/counter.md) | starting_number, ending_number, prefix, suffix, duration, title | Numeric values are numbers; duration is milliseconds |
| [text-editor](controls/text-editor.md) | editor, text_columns, drop_cap | editor contains rich-text HTML; column counts are strings |

## 扩充的经典源码目录

2026-12-03 增加 Core 4.3.1 / Pro 4.4.1 的 [经典源码索引](source-catalog.md)，可查询 138 个部件类。上面的九种仍是经过人工整理且支持页面编辑的基础部件；其他条目提供分来源控件声明、条件、枚举、响应式信息和来源摘要，不代表页面编辑工具已支持它们。

经典 Pro 的表单、文章列表、Loop、导航、主题和 WooCommerce 部件使用注意事项见 [Pro 部件指南](pro-widgets.md)。共享增强见 [Pro 设置](pro-settings.md) 与 [动态标签](dynamic-tags.md)。不包含原子部件系统。

## Shared behavior

- [Container settings](containers.md) control layout and child placement.
- [Shared widget settings](common-settings.md) control the widget wrapper, including spacing, background, border, and visibility.
- Shared value shapes do not imply shared setting names. For example, counter number typography uses typography_number, while image-box title typography uses title_typography.
- Add the activating setting along with dependent values: image.link_to=custom before image.link, divider.look=line_text before divider.text, and drop_cap=yes before drop-cap styling.
- Keep the user-facing content in the requested language. The English documentation does not require English page copy.
