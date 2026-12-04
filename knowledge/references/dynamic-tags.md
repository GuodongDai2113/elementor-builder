# 经典动态标签和全局样式

基线：Core 4.3.1 / Pro 4.4.1，本地源码核对于 2026-12-03。经典动态绑定仍保存在 `settings.__dynamic__`，不使用原子属性包装。

## 动态标签的保存字符串

Core `core/dynamic-tags/manager.php` 的 `tag_to_text()` 使用以下格式：

```text
[elementor-tag id="标签实例ID" name="注册的标签名称" settings="URL编码后的JSON对象"]
```

空标签设置也编码为对象 `{}`，对应 `%7B%7D`。标签 ID 是标签实例标识，不是文章 ID、附件 ID 或元素 ID。标签名称必须在目标站已注册。

标题和链接示例：

```json
{
  "title": "静态标题",
  "__dynamic__": {
    "title": "[elementor-tag id=\"d123abc\" name=\"post-title\" settings=\"%7B%7D\"]",
    "link": "[elementor-tag id=\"d123abd\" name=\"post-url\" settings=\"%7B%7D\"]"
  }
}
```

这里只演示编码和绑定结构；显示值由当前文章、预览上下文和目标控件支持的类别决定。URL 控件绑定使用该控件的键，例如 `link`，不是随意建立 `__dynamic__.link.url`。媒体类动态标签返回媒体数据，不能一律当作文本处理。

## 类型与上下文

| 常见经典标签 | 用途 | 注意事项 |
| --- | --- | --- |
| `post-title` | 当前文章标题 | 单篇/循环/预览的 current post 可能不同 |
| `post-url` | 当前文章链接 | 用于接受 URL 类别的控件 |
| `post-featured-image` | 特色图像数据 | 用于媒体控件，保留附件语义 |
| `acf-text` | ACF 字段 | 需要 ACF、对应字段类型和目标站字段键；不要仅按展示标签猜 key |

对应来源：Pro `modules/dynamic-tags/tags/post-title.php`、`post-url.php`、`post-featured-image.php`、`modules/dynamic-tags/acf/tags/acf-text.php`。其他第三方标签需要相应集成模块；拥有 Pro 文件不能保证注册结果。

只有控件声明的 `dynamic` 配置允许时才新增绑定，部分控件还限定返回类别。不能给所有 number、color、slider 控件随意加文本标签。

## 全局样式与局部值

`__globals__` 是另一机制，常见形态：

```json
{
  "__globals__": {
    "title_color": "globals/colors?id=primary",
    "typography_typography": "globals/typography?id=primary"
  }
}
```

这些 ID 引用当前站点 Kit，不会随普通页面树自动创建。需要独立本地样式时，删除相应 `__globals__` 成员，再设置局部颜色或字体。只替换 `title` 字符串而保留 `__dynamic__.title`，动态绑定仍可能覆盖显示结果。

页面更新按顶层键浅合并，因此修改单个绑定时，应先读出原对象，再提交保留其他条目的完整 `__dynamic__` 或 `__globals__`。不要用一个新成员覆盖整个对象导致其他绑定丢失。仅在确定全部绑定都要移除时使用 `unset: ["__dynamic__"]`。

## 编码规则

顺序是：标签 settings 对象 → JSON 字符串 → PHP `urlencode` 等价编码 → 嵌入标签短码字符串 → 外层页面 JSON 序列化。避免把编码后的对象再编码一次。最终 JSON 中的 `\"` 只是字符串引号转义，不属于标签数据本身。

资料只涉及经典标签输出，即便同一个 Manager 内存在新系统的兼容代码，也不采用其 typed-value 包装形式。
