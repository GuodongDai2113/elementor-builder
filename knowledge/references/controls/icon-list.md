# icon-list: JSON settings

Baseline: Elementor 4.3.1 classic elements. All keys below belong in `settings`, unless an item path is shown.

Fields under `icon_list[]` belong inside each list item, never directly under settings. Give every item a unique `_id`. Set `divider: "yes"` before divider styling. Use divider height for inline lists and divider width for traditional lists.

See [value shapes](../data-format.md) and [shared style recipes](../common-settings.md). “Yes” in the responsive column allows `_tablet` and `_mobile` suffixes. Values are accepted shapes or choices, not instructions to populate every default.

| Settings key | JSON value / choices | Responsive | Activation / units |
|---|---|---|---|
| `view` | `"traditional"` / `"inline"` | No | — |
| `icon_list[].text` | String | No | — |
| `icon_list[].selected_icon` | Icon object | No | — |
| `icon_list[].link` | URL object | No | — |
| `icon_list` | Array of item objects | No | — |
| `link_click` | `"full_width"` / `"inline"` | No | — |
| `space_between` | Slider object | Yes | units: `"px"`, `"em"`, `"rem"`, `"custom"` |
| `icon_align` | `"start"` / `"center"` / `"end"` | Yes | — |
| `divider` | `"yes"` or `""` | No | — |
| `divider_style` | `"solid"` / `"double"` / `"dotted"` / `"dashed"` | No | `divider` = `"yes"` |
| `divider_weight` | Slider object | No | `divider` = `"yes"`; units: `"px"`, `"em"`, `"rem"`, `"custom"` |
| `divider_width` | Slider object | No | `divider` = `"yes"`; `view` != `"inline"`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |
| `divider_height` | Slider object | No | `divider` = `"yes"`; `view` = `"inline"`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vh"`, `"custom"` |
| `divider_color` | Color string | No | `divider` = `"yes"` |
| `icon_color` | Color string | No | — |
| `icon_color_hover` | Color string | No | — |
| `icon_color_hover_transition` | Slider object | No | units: `"s"`, `"ms"`, `"custom"` |
| `icon_size` | Slider object | Yes | units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |
| `text_indent` | Slider object | No | units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |
| `icon_self_align` | `"left"` / `"center"` / `"right"` | Yes | — |
| `icon_self_vertical_align` | `"flex-start"` / `"center"` / `"flex-end"` | Yes | — |
| `icon_vertical_offset` | Slider object | Yes | units: `"px"`, `"em"`, `"rem"`, `"custom"` |
| `text_color` | Color string | No | — |
| `text_color_hover` | Color string | No | — |
| `text_color_hover_transition` | Slider object | No | units: `"s"`, `"ms"`, `"custom"` |

## Shared style key families

Use the named prefix with the flat JSON recipes in [shared settings](../common-settings.md). `*` is documentation notation, never a literal JSON key. Read the recipe before selecting a suffix.

| Key family | Recipe | Activation |
|---|---|---|
| `icon_typography_*` | typography | — |
| `text_shadow_*` | text-shadow | — |

## Element example

```json
{
  "id": "a000004",
  "elType": "widget",
  "widgetType": "icon-list",
  "isInner": false,
  "settings": {
    "view": "traditional",
    "icon_list": [
      {
        "_id": "b000001",
        "text": "Editable content",
        "selected_icon": {
          "value": "fas fa-check",
          "library": "fa-solid"
        },
        "link": {
          "url": ""
        }
      },
      {
        "_id": "b000002",
        "text": "Responsive settings",
        "selected_icon": {
          "value": "fas fa-check",
          "library": "fa-solid"
        },
        "link": {
          "url": ""
        }
      }
    ],
    "icon_align": "start"
  },
  "elements": []
}
```

## Scope

Use the explicit activation notes above as well as field conditions. Site extensions may add settings. Do not serialize editor labels, option definitions, selectors, sections, or tabs.

Verified against: `includes/widgets/icon-list.php`.
