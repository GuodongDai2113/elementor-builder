# divider: JSON settings

Baseline: Elementor 4.3.1 classic elements. All keys below belong in `settings`, unless an item path is shown.

Use `look: "line"`, `"line_text"`, or `"line_icon"`. Text settings require line_text; icon settings require line_icon. Basic line styles are `"solid"`, `"double"`, `"dotted"`, `"dashed"`. Other pattern names are version-specific. `weight` is line thickness; `width` is line length.

See [value shapes](../data-format.md) and [shared style recipes](../common-settings.md). “Yes” in the responsive column allows `_tablet` and `_mobile` suffixes. Values are accepted shapes or choices, not instructions to populate every default.

| Settings key | JSON value / choices | Responsive | Activation / units |
|---|---|---|---|
| `style` | String; retain a known exported value | No | — |
| `separator_type` | String; retain a known exported value | No | `style` not in `["","solid","double","dotted","dashed"]` |
| `pattern_spacing_flag` | String; retain a known exported value | No | — |
| `pattern_round_flag` | String; retain a known exported value | No | — |
| `width` | Slider object | Yes | units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |
| `align` | `"left"` / `"center"` / `"right"` | Yes | — |
| `look` | `"line"` / `"line_text"` / `"line_icon"` | No | — |
| `text` | String | No | `look` = `"line_text"` |
| `html_tag` | `"h1"` / `"h2"` / `"h3"` / `"h4"` / `"h5"` / `"h6"` / `"div"` / `"span"` / `"p"` | No | `look` = `"line_text"` |
| `icon` | Icon object | No | `look` = `"line_icon"` |
| `color` | Color string | No | `style` != `"none"` |
| `weight` | Slider object | No | `style` != `"none"`; units: `"px"`, `"em"`, `"rem"`, `"custom"` |
| `pattern_height` | Slider object | No | `style` != `"none"`; `style` not in `["","solid","double","dotted","dashed"]` |
| `pattern_size` | Slider object | No | `style` != `"none"`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"custom"` |
| `gap` | Slider object | Yes | `style` != `"none"` |
| `text_color` | Color string | No | `look` = `"line_text"` |
| `text_align` | `"left"` / `"center"` / `"right"` | No | `look` = `"line_text"` |
| `text_spacing` | Slider object | Yes | `look` = `"line_text"`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |
| `icon_view` | `"default"` / `"stacked"` / `"framed"` | No | `look` = `"line_icon"` |
| `icon_size` | Slider object | Yes | `look` = `"line_icon"`; units: `"px"`, `"em"`, `"rem"`, `"custom"` |
| `icon_padding` | Slider object | No | `look` = `"line_icon"`; `icon_view` != `"default"`; units: `"px"`, `"em"`, `"rem"`, `"custom"` |
| `primary_color` | Color string | No | `look` = `"line_icon"` |
| `secondary_color` | Color string | No | `look` = `"line_icon"`; `icon_view` != `"default"` |
| `icon_align` | `"left"` / `"center"` / `"right"` | No | `look` = `"line_icon"` |
| `icon_spacing` | Slider object | Yes | `look` = `"line_icon"`; units: `"px"`, `"em"`, `"rem"`, `"custom"` |
| `rotate` | Slider object | Yes | `look` = `"line_icon"`; units: `"deg"`, `"grad"`, `"rad"`, `"turn"`, `"custom"` |
| `icon_border_width` | Slider object | No | `look` = `"line_icon"`; `icon_view` = `"framed"`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |
| `border_radius` | Slider object | No | `look` = `"line_icon"`; `icon_view` != `"default"`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"custom"` |

## Shared style key families

Use the named prefix with the flat JSON recipes in [shared settings](../common-settings.md). `*` is documentation notation, never a literal JSON key. Read the recipe before selecting a suffix.

| Key family | Recipe | Activation |
|---|---|---|
| `typography_*` | typography | `look` = `"line_text"` |
| `text_stroke_*` | text-stroke | `look` = `"line_text"` |

## Element example

```json
{
  "id": "a000007",
  "elType": "widget",
  "widgetType": "divider",
  "isInner": false,
  "settings": {
    "style": "solid",
    "look": "line_text",
    "text": "More content",
    "html_tag": "span",
    "color": "#CBD5E1",
    "width": {
      "unit": "%",
      "size": 100,
      "sizes": []
    },
    "weight": {
      "unit": "px",
      "size": 1,
      "sizes": []
    }
  },
  "elements": []
}
```

## Scope

Use the explicit activation notes above as well as field conditions. Site extensions may add settings. Do not serialize editor labels, option definitions, selectors, sections, or tabs.

Verified against: `includes/widgets/divider.php`.
