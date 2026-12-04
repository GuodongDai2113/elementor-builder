# common-base: JSON settings

Baseline: Elementor 4.3.1 classic elements. All keys below belong in `settings`, unless an item path is shown.

These are shared widget-wrapper settings, not container settings. See [shared settings](../common-settings.md) for concrete examples and prefix differences.

See [value shapes](../data-format.md) and [shared style recipes](../common-settings.md). “Yes” in the responsive column allows `_tablet` and `_mobile` suffixes. Values are accepted shapes or choices, not instructions to populate every default.

| Settings key | JSON value / choices | Responsive | Activation / units |
|---|---|---|---|
| `_title` | String; retain a known exported value | No | — |
| `_margin` | Dimensions object | Yes | units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |
| `_padding` | Dimensions object | Yes | units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |
| `_element_width` | `""` / `"inherit"` / `"auto"` / `"initial"` | Yes | — |
| `_element_custom_width` | Slider object | Yes | `_element_width` = `"initial"`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |
| `_grid_column` | `""` / `"1"` / `"2"` / `"3"` / `"4"` / `"5"` / `"6"` / `"7"` / `"8"` / `"9"` / `"10"` / `"11"` / `"12"` / `"custom"` | Yes | — |
| `_grid_column_custom` | String | Yes | `_grid_column` = `"custom"` |
| `_grid_row` | `""` / `"1"` / `"2"` / `"3"` / `"4"` / `"5"` / `"6"` / `"7"` / `"8"` / `"9"` / `"10"` / `"11"` / `"12"` / `"custom"` | Yes | — |
| `_grid_row_custom` | String | Yes | `_grid_row` = `"custom"` |
| `_element_vertical_align` | `"flex-start"` / `"center"` / `"flex-end"` | Yes | — |
| `_position` | `""` / `"absolute"` / `"fixed"` | No | — |
| `_offset_orientation_h` | `"start"` / `"end"` | No | `_position` != `""` |
| `_offset_x` | Slider object | Yes | `_offset_orientation_h` != `"end"`; `_position` != `""`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"vh"`, `"custom"` |
| `_offset_x_end` | Slider object | Yes | `_offset_orientation_h` = `"end"`; `_position` != `""`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"vh"`, `"custom"` |
| `_offset_orientation_v` | `"start"` / `"end"` | No | `_position` != `""` |
| `_offset_y` | Slider object | Yes | `_offset_orientation_v` != `"end"`; `_position` != `""`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vh"`, `"vw"`, `"custom"` |
| `_offset_y_end` | Slider object | Yes | `_offset_orientation_v` = `"end"`; `_position` != `""`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vh"`, `"vw"`, `"custom"` |
| `_z_index` | Number | Yes | — |
| `_element_id` | String | No | — |
| `_css_classes` | String | No | — |
| `_animation` | Animation name string | Yes | — |
| `animation_duration` | `"slow"` / `""` / `"fast"` | No | `_animation` != `""` |
| `_animation_delay` | Number | No | `_animation` != `""` |
| `_background_hover_transition` | Slider object | No | — |
| `_border_radius` | Dimensions object | Yes | units: `"px"`, `"%"`, `"em"`, `"rem"`, `"custom"` |
| `_border_radius_hover` | Dimensions object | Yes | units: `"px"`, `"%"`, `"em"`, `"rem"`, `"custom"` |
| `_border_hover_transition` | Slider object | No | — |
| `_mask_switch` | `"yes"` or `""` | No | — |
| `_mask_shape` | Shape-name string; use `"custom"` for your own SVG | No | `_mask_switch` = `"yes"` |
| `_mask_image` | Media object | Yes | `_mask_switch` != `""`; `_mask_shape` = `"custom"` |
| `_mask_size` | `"contain"` / `"cover"` / `"custom"` | Yes | `_mask_switch` != `""` |
| `_mask_size_scale` | Slider object | Yes | `_mask_switch` != `""`; `_mask_size` = `"custom"`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |
| `_mask_position` | `"center center"` / `"center left"` / `"center right"` / `"top center"` / `"top left"` / `"top right"` / `"bottom center"` / `"bottom left"` / `"bottom right"` / `"custom"` | Yes | `_mask_switch` != `""` |
| `_mask_position_x` | Slider object | Yes | `_mask_switch` != `""`; `_mask_position` = `"custom"`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |
| `_mask_position_y` | Slider object | Yes | `_mask_switch` != `""`; `_mask_position` = `"custom"`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |
| `_mask_repeat` | `"no-repeat"` / `"repeat"` / `"repeat-x"` / `"repeat-Y"` / `"round"` / `"space"` | Yes | `_mask_switch` != `""`; `_mask_size` != `"cover"` |

## Shared style key families

Use the named prefix with the flat JSON recipes in [shared settings](../common-settings.md). `*` is documentation notation, never a literal JSON key. Read the recipe before selecting a suffix.

| Key family | Recipe | Activation |
|---|---|---|
| `_flex_*` | flex-item | — |
| `_background_*` | background | — |
| `_background_hover_*` | background | — |
| `_border_*` | border | — |
| `_box_shadow_*` | box-shadow | — |
| `_border_hover_*` | border | — |
| `_box_shadow_hover_*` | box-shadow | — |

## Scope

Use the explicit activation notes above as well as field conditions. Site extensions may add settings. Do not serialize editor labels, option definitions, selectors, sections, or tabs.

Verified against: `includes/widgets/common-base.php`.
