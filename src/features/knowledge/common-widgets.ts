/** 普通常用模式的经典部件白名单；顺序与用户日常构建流程一致。容器使用独立查询工具。 */
export const commonWidgetNames = [
  "heading", "image", "text-editor", "button", "video", "divider",
  "loop-grid", "loop-carousel", "slides", "nav-menu", "flip-box", "call-to-action",
  "media-carousel", "testimonial-carousel", "nested-carousel",
  "nested-tabs", "tabs", "nested-accordion", "accordion",
  "image-box", "icon-list", "counter"
] as const;

/** 判断部件是否属于用户指定的常用范围，不受插件筛选或搜索文本影响。 */
export function isCommonWidget(widget: string): boolean {
  return commonWidgetNames.some((name) => name === widget);
}

/** 常用中文搜索别名；只扩展目录搜索，不改变部件标识或编辑白名单。 */
const chineseAliases = new Map<string, string[]>([
  ["heading", ["标题"]], ["image", ["图片", "图像"]],
  ["text-editor", ["文本编辑器", "文字"]], ["button", ["按钮"]],
  ["video", ["视频"]], ["divider", ["分隔线"]],
  ["loop-grid", ["循环网格"]], ["loop-carousel", ["循环轮播"]],
  ["slides", ["幻灯片"]], ["nav-menu", ["导航菜单"]],
  ["flip-box", ["翻转框"]], ["call-to-action", ["行动号召"]],
  ["media-carousel", ["媒体轮播"]], ["testimonial-carousel", ["评价轮播", "推荐轮播"]],
  ["nested-carousel", ["嵌套轮播"]], ["nested-tabs", ["嵌套选项卡"]],
  ["tabs", ["选项卡", "标签页"]], ["nested-accordion", ["嵌套手风琴", "嵌套折叠面板"]],
  ["accordion", ["手风琴", "折叠面板"]], ["image-box", ["图像框", "图片框"]],
  ["icon-list", ["图标列表"]], ["counter", ["计数器"]],
  ["form", ["表单"]], ["html", ["代码", "自定义代码"]]
]);

/** 返回别名副本，供目录搜索和精确别名排序使用，避免调用方污染映射。 */
export function widgetAliases(widget: string): readonly string[] {
  return [...(chineseAliases.get(widget) ?? [])];
}
