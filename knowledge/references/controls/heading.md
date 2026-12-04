# heading: JSON settings

Baseline: Elementor 4.3.1 classic elements. All keys below belong in `settings`, unless an item path is shown.

Use `header_size` for the HTML tag and `typography_font_size` for font size. Prefer typography over the legacy `size` preset.

See [value shapes](../data-format.md) and [shared style recipes](../common-settings.md). “Yes” in the responsive column allows `_tablet` and `_mobile` suffixes. Values are accepted shapes or choices, not instructions to populate every default.

| Settings key | JSON value / choices | Responsive | Activation / units |
|---|---|---|---|
| `title` | String | No | — |
| `link` | URL object | No | — |
| `size` | `"default"` / `"small"` / `"medium"` / `"large"` / `"xl"` / `"xxl"` | No | `size` != `"default"` |
| `header_size` | `"h1"` / `"h2"` / `"h3"` / `"h4"` / `"h5"` / `"h6"` / `"div"` / `"span"` / `"p"` | No | — |
| `align` | `"start"` / `"center"` / `"end"` / `"justify"` | Yes | — |
| `blend_mode` | `""` / `"multiply"` / `"screen"` / `"overlay"` / `"darken"` / `"lighten"` / `"color-dodge"` / `"saturation"` / `"color"` / `"difference"` / `"exclusion"` / `"hue"` / `"luminosity"` | No | — |
| `title_color` | Color string | No | — |
| `title_hover_color` | Color string | No | — |
| `title_hover_color_transition_duration` | Slider object | No | units: `"s"`, `"ms"`, `"custom"` |

## Shared style key families

Use the named prefix with the flat JSON recipes in [shared settings](../common-settings.md). `*` is documentation notation, never a literal JSON key. Read the recipe before selecting a suffix.

| Key family | Recipe | Activation |
|---|---|---|
| `typography_*` | typography | — |
| `text_stroke_*` | text-stroke | — |
| `text_shadow_*` | text-shadow | — |

## Element example

```json
{
  "id": "a000001",
  "elType": "widget",
  "widgetType": "heading",
  "isInner": false,
  "settings": {
    "title": "Basic widget examples",
    "header_size": "h2",
    "align": "start",
    "typography_typography": "custom",
    "typography_font_size": {
      "unit": "px",
      "size": 36,
      "sizes": []
    },
    "typography_font_size_mobile": {
      "unit": "px",
      "size": 26,
      "sizes": []
    }
  },
  "elements": []
}
```

## Scope

Use the explicit activation notes above as well as field conditions. Site extensions may add settings. Do not serialize editor labels, option definitions, selectors, sections, or tabs.

Verified against: `includes/widgets/heading.php`.
