# 常用经典部件

普通查询默认 `mode: "common"`，仅展示以下 22 个部件。容器使用独立工具 `elementor_container_query`，不作为 widgetType 混入部件列表。

| 用途 | widgetType |
| --- | --- |
| 标题、图片、文本编辑器、按钮 | `heading`、`image`、`text-editor`、`button` |
| 视频、分割线 | `video`、`divider` |
| Loop Grid、Loop Carousel、Slides | `loop-grid`、`loop-carousel`、`slides` |
| WordPress Menu | `nav-menu` |
| Flip Box、Call to Action | `flip-box`、`call-to-action` |
| Media Carousel、Testimonial Carousel | `media-carousel`、`testimonial-carousel` |
| Carousel | `nested-carousel` |
| Tab 选项卡 | `nested-tabs`；旧版 `tabs` 也保留 |
| 手风琴 | `nested-accordion`；旧版 `accordion` 也保留 |
| 图像框、图标列表、计数器 | `image-box`、`icon-list`、`counter` |

嵌套版 Carousel、Tabs 和 Accordion 仍属于经典系统，不是原子元素。知识范围与页面编辑能力不同，具体查看 `pageEditorSupported`。

只有显式传入 `{"mode":"all"}` 才能查询全部源码目录。插件筛选、搜索文本、指定部件名或 `view: "source"` 都不会绕过常用模式。`plugin: "all"` 只表示同时包含基础版和 Pro，不能替代 `mode: "all"`。

全部模式只作用于当前调用；后续指南或源码分页调用仍需携带 `mode: "all"`。响应中的 `sourceView` 会保留当前模式。此设置不删除已有知识文件。
