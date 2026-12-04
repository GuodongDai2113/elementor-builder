# Shared JSON style recipes

All examples in this document are `settings` objects to merge into an element. They are not complete templates. Values and key names use the Elementor 4.3.1 classic-element baseline.

## Wrapper settings

| Purpose | Widget key | Value |
|---|---|---|
| Spacing | _margin, _padding | Dimensions object; responsive |
| Wrapper width mode | _element_width | `""`, `"inherit"` (full), `"auto"` (inline), `"initial"` (custom); responsive |
| Custom width | _element_custom_width | Slider; requires _element_width=initial; responsive |
| Navigator label / CSS ID / classes | _title / _element_id / _css_classes | Strings; no # or . prefixes for ID/classes |
| Background | _background_background, _background_color | `"classic"`, color string |
| Border | _border_border, _border_width, _border_color | Border enum, dimensions, color |
| Corner radius | _border_radius | Dimensions; responsive |
| Stacking | _z_index | Number; responsive |
| Entry animation | _animation, animation_duration, _animation_delay | Animation name, `"slow"`/`""`/`"fast"`, delay number in ms |
| Device visibility | hide_mobile, hide_tablet, hide_desktop | `"hidden-mobile"`, `"hidden-tablet"`, `"hidden-desktop"`; empty string clears |

See [the full widget wrapper key table](controls/common-base.md) and [optional transforms](controls/element-base.md). Container spacing/background/border use their own unprefixed keys: see [containers](containers.md). Widgets may also have independent internal component styles.

## Flat style families

A style family is a set of sibling keys, not a nested object. Replace the example prefix with the prefix in the widget's table. `*` is notation, not a literal key.

### Typography

```json
{
  "typography_typography": "custom",
  "typography_font_family": "Arial",
  "typography_font_weight": "600",
  "typography_font_size": {"unit":"px","size":32,"sizes":[]},
  "typography_font_size_mobile": {"unit":"px","size":24,"sizes":[]},
  "typography_line_height": {"unit":"em","size":1.4,"sizes":[]}
}
```

Common prefixes: heading/button/text-editor/divider `typography`; image caption `caption_typography`; icon-list `icon_typography`; image-box `title_typography` and `description_typography`; counter `typography_number` and `typography_title`.

Other suffixes: text_transform (none/uppercase/lowercase/capitalize), font_style (normal/italic/oblique), text_decoration (none/underline/overline/line-through), letter_spacing and word_spacing (sliders). Font size, line height, letter spacing, and word spacing support responsive suffixes; font family/weight do not automatically gain device variants. Font weights are strings. Use custom font families only when available in the target site.

### Background

```json
{"background_background":"classic","background_color":"#2563EB"}
```

The prefix is `background` for a button's internal background or a container, and `_background` for a widget wrapper. Hover prefixes vary: button uses `button_background_hover`, widget wrapper uses `_background_hover`. A background image uses `<prefix>_image` with a media object where supported; button backgrounds exclude images.

### Border

```json
{
  "border_border":"solid",
  "border_width":{"unit":"px","top":"1","right":"1","bottom":"1","left":"1","isLinked":true},
  "border_color":"#CBD5E1"
}
```

Border styles: empty string, none, solid, double, dotted, dashed, groove. Width is responsive. Prefix examples: `border`, `_border`, `image_border`. Radius is a separate setting; check its actual value shape. Image-box image_border_radius is a slider, while image image_border_radius is dimensions.

### Image resolution

```json
{"image_size":"custom","image_custom_dimension":{"width":640,"height":480}}
```

Use `"full"` for the original image. Registered intermediate size names depend on the target WordPress site. The image-box widget uses `thumbnail_size` and `thumbnail_custom_dimension`. Do not confuse this with a display-width slider.

### Text shadow

```json
{
  "text_shadow_text_shadow_type":"yes",
  "text_shadow_text_shadow":{"horizontal":0,"vertical":2,"blur":4,"color":"rgba(0,0,0,0.2)"}
}
```

Replace the first text_shadow prefix for families such as title_shadow or description_shadow; keep suffixes text_shadow_type and text_shadow.

### Box shadow

```json
{
  "button_box_shadow_box_shadow_type":"yes",
  "button_box_shadow_box_shadow":{"horizontal":0,"vertical":4,"blur":12,"spread":0,"color":"rgba(0,0,0,0.15)"},
  "button_box_shadow_box_shadow_position":" "
}
```

Position is a single space for outline, or `"inset"`. Prefixes include button_box_shadow, image_box_shadow, _box_shadow (widget wrapper), and box_shadow (container).

### Text stroke

```json
{
  "text_stroke_text_stroke_type":"yes",
  "text_stroke_text_stroke":{"unit":"px","size":1,"sizes":[]},
  "text_stroke_stroke_color":"#0F172A"
}
```

Use the corresponding prefix for number_stroke or title_stroke.

### CSS filters

```json
{
  "css_filters_css_filter":"custom",
  "css_filters_blur":{"unit":"px","size":2,"sizes":[]},
  "css_filters_brightness":{"unit":"px","size":100,"sizes":[]}
}
```

Other suffixes: contrast, saturate, hue. These sliders use numeric values in their control-defined scale; do not assume a CSS percent string. Use css_filters_hover for image hover filters. Only configure supported fields requested by the design.

### Child Flexbox sizing

`_flex_align_self` accepts flex-start/center/flex-end/stretch. `_flex_order` accepts start/end/custom; custom uses numeric `_flex_order_custom`. `_flex_size` accepts none/grow/shrink/custom; custom enables numeric `_flex_grow` and `_flex_shrink`. These are child placement settings, not the parent container's flex_direction. They support responsive overrides. Empty strings leave defaults in place.

## Button interior versus wrapper

```json
{
  "text":"View details",
  "background_background":"classic",
  "background_color":"#2563EB",
  "button_text_color":"#FFFFFF",
  "text_padding":{"unit":"px","top":"12","right":"24","bottom":"12","left":"24","isLinked":false},
  "_padding":{"unit":"px","top":"16","right":"16","bottom":"16","left":"16","isLinked":true},
  "_background_background":"classic",
  "_background_color":"#F8FAFC"
}
```

Only emit requested styles. Existing global references can override local values; remove the conflicting __globals__ field when deliberately replacing it. Preserve unrelated globals and dynamic bindings. Custom CSS/attributes and extended effects depend on installed features; do not assume every Pro setting is available.

## Source-verified extensions

The 2026-12-03 local source review adds [classic Pro shared settings](pro-settings.md), [dynamic tags and global bindings](dynamic-tags.md), [expanded Core transforms](controls/element-base.md), and the [classic source catalog](source-catalog.md). These cover Core 4.3.1 and Pro 4.4.1 without adopting atomic elements. Group prefixes, repeater scopes and runtime option sources must be resolved before writing settings.
