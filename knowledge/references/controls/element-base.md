# element-base: JSON settings

Baseline: Elementor 4.3.1 classic elements. All keys below belong in `settings`, unless an item path is shown.

Advanced transforms are optional. Preserve existing values unless requested. Device hiding uses `hide_mobile: "hidden-mobile"`, `hide_tablet: "hidden-tablet"`, and `hide_desktop: "hidden-desktop"`; clearing uses an empty string.

See [value shapes](../data-format.md) and [shared style recipes](../common-settings.md). “Yes” in the responsive column allows `_tablet` and `_mobile` suffixes. Values are accepted shapes or choices, not instructions to populate every default.

| Settings key | JSON value / choices | Responsive | Activation / units |
|---|---|---|---|
| `_transform_transition_hover` | Slider object | No | — |
| `motion_fx_transform_x_anchor_point` | `"left"` / `"center"` / `"right"` | Yes | — |
| `motion_fx_transform_y_anchor_point` | `"top"` / `"center"` / `"bottom"` | Yes | — |

## 经源码展开的经典 Transform

2026-12-03 核对 Core `includes/base/element-base.php` 的 `register_transform_controls`。该方法以普通状态和 `_hover` 状态循环注册控件，因此静态源码索引中的 `{$tab}` 需要在保存键上展开；不要把 PHP 插值表达式原样写入 JSON。

| 保存键 | 值和激活条件 |
| --- | --- |
| `_transform_rotate_popover` | `"transform"` 启用；不是 `"yes"` |
| `_transform_rotateZ_effect` | 旋转 slider，size 为角度，建议 unit=`deg`；支持 responsive |
| `_transform_rotate_3d` | `"yes"`，并需要 rotate_popover 非空 |
| `_transform_rotateX_effect` / `_transform_rotateY_effect` | 3D 角度 slider，需 3D 开启；支持 responsive |
| `_transform_perspective_effect` | 透视 slider，像素数值，需 3D 开启；支持 responsive |
| `_transform_translate_popover` | `"transform"` 启用位移 |
| `_transform_translateX_effect` / `_transform_translateY_effect` | 位移 slider；支持 responsive，X 支持 vw，Y 支持 vh |
| `_transform_scale_popover` | `"transform"` 启用缩放 |
| `_transform_keep_proportions` | `"yes"` 保持比例 / `""` 分离 X、Y |
| `_transform_scale_effect` | 保持比例时的无单位缩放因子，slider.size；支持 responsive |
| `_transform_scaleX_effect` / `_transform_scaleY_effect` | 分离比例时使用；支持 responsive |
| `_transform_skew_popover` | `"transform"` 启用倾斜 |
| `_transform_skewX_effect` / `_transform_skewY_effect` | 角度 slider；支持 responsive |

Hover 在整个基础键后加 `_hover`，响应式后缀再放在状态之后，例如 `_transform_translateY_effect_hover_mobile`。普通过渡设置为 `_transform_transition_hover`。相关锚点键仍为上表的 `motion_fx_transform_x_anchor_point` 和 `motion_fx_transform_y_anchor_point`，它们是 Core Transform 控件，不代表必须启用 Pro 滚动动效。

```json
{
  "_transform_translate_popover_hover": "transform",
  "_transform_translateY_effect_hover": {"unit":"px","size":-4,"sizes":[]},
  "_transform_transition_hover": {"unit":"ms","size":200,"sizes":[]}
}
```

容器与部件都可使用适用的经典 Transform。Pro 滚动和鼠标 Motion FX 的组名前缀及开关另见 [Pro 共享设置](../pro-settings.md)，不要混用两套开关。

## 保存范围

Use the explicit activation notes above as well as field conditions. Site extensions may add settings. Do not serialize editor labels, option definitions, selectors, sections, or tabs.

Verified against: `includes/base/element-base.php`.
