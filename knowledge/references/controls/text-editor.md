# text-editor: JSON settings

Baseline: Elementor 4.3.1 classic elements. All keys below belong in `settings`, unless an item path is shown.

Write rich text into `editor`. Column counts are strings, for example `"2"`. Set `drop_cap: "yes"` before configuring drop-cap styles. Column gap applies to multiple columns or inherited column settings.

See [value shapes](../data-format.md) and [shared style recipes](../common-settings.md). “Yes” in the responsive column allows `_tablet` and `_mobile` suffixes. Values are accepted shapes or choices, not instructions to populate every default.

| Settings key | JSON value / choices | Responsive | Activation / units |
|---|---|---|---|
| `editor` | HTML string | No | — |
| `drop_cap` | `"yes"` or `""` | No | — |
| `text_columns` | `""` / `"1"` / `"2"` / `"3"` / `"4"` / `"5"` / `"6"` / `"7"` / `"8"` / `"9"` / `"10"` | Yes | — |
| `column_gap` | Slider object | Yes | units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |
| `align` | `"start"` / `"center"` / `"end"` / `"justify"` | Yes | — |
| `paragraph_spacing` | Slider object | Yes | units: `"px"`, `"em"`, `"rem"`, `"vh"`, `"custom"` |
| `text_color` | Color string | No | — |
| `link_color` | Color string | No | — |
| `link_hover_color` | Color string | No | — |
| `link_hover_color_transition_duration` | Slider object | No | units: `"s"`, `"ms"`, `"custom"` |
| `drop_cap_view` | `"default"` / `"stacked"` / `"framed"` | No | `drop_cap` = `"yes"` |
| `drop_cap_primary_color` | Color string | No | `drop_cap` = `"yes"` |
| `drop_cap_secondary_color` | Color string | No | `drop_cap` = `"yes"`; `drop_cap_view` != `"default"` |
| `drop_cap_size` | Slider object | No | `drop_cap` = `"yes"`; `drop_cap_view` != `"default"`; units: `"px"`, `"em"`, `"rem"`, `"custom"` |
| `drop_cap_space` | Slider object | No | `drop_cap` = `"yes"`; units: `"px"`, `"em"`, `"rem"`, `"custom"` |
| `drop_cap_border_radius` | Slider object | No | `drop_cap` = `"yes"`; `drop_cap_view` != `"default"`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"custom"` |
| `drop_cap_border_width` | Dimensions object | No | `drop_cap` = `"yes"`; `drop_cap_view` = `"framed"`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |

## Shared style key families

Use the named prefix with the flat JSON recipes in [shared settings](../common-settings.md). `*` is documentation notation, never a literal JSON key. Read the recipe before selecting a suffix.

| Key family | Recipe | Activation |
|---|---|---|
| `typography_*` | typography | — |
| `text_shadow_*` | text-shadow | — |
| `drop_cap_shadow_*` | text-shadow | `drop_cap` = `"yes"` |
| `drop_cap_typography_*` | typography | `drop_cap` = `"yes"` |

## Element example

```json
{
  "id": "a000009",
  "elType": "widget",
  "widgetType": "text-editor",
  "isInner": false,
  "settings": {
    "editor": "<p>This is editable <strong>rich text</strong>.</p>",
    "align": "start",
    "text_color": "#334155",
    "text_columns": "1"
  },
  "elements": []
}
```

## Scope

Use the explicit activation notes above as well as field conditions. Site extensions may add settings. Do not serialize editor labels, option definitions, selectors, sections, or tabs.

Verified against: `includes/widgets/text-editor.php`.
