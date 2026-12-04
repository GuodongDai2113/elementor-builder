# button: JSON settings

Baseline: Elementor 4.3.1 classic elements. All keys below belong in `settings`, unless an item path is shown.

`icon_align` is `"row"` or `"row-reverse"`; set both nonempty `text` and `selected_icon.value`. `content_align` applies when `align` is `"justify"`. `button_css_id` identifies the button; `_element_id` identifies the wrapper. Legacy size choices are `"xs"`, `"sm"`, `"md"`, `"lg"`, `"xl"`.

See [value shapes](../data-format.md) and [shared style recipes](../common-settings.md). “Yes” in the responsive column allows `_tablet` and `_mobile` suffixes. Values are accepted shapes or choices, not instructions to populate every default.

| Settings key | JSON value / choices | Responsive | Activation / units |
|---|---|---|---|
| `button_type` | `""` / `"info"` / `"success"` / `"warning"` / `"danger"` | No | — |
| `text` | String | No | — |
| `link` | URL object | No | — |
| `size` | String; retain a known exported value | No | — |
| `selected_icon` | Icon object | No | — |
| `icon_align` | `"row"` / `"row-reverse"` | No | — |
| `icon_indent` | Slider object | No | units: `"px"`, `"em"`, `"rem"`, `"custom"` |
| `button_css_id` | String | No | — |
| `align` | `"left"` / `"center"` / `"right"` / `"justify"` | Yes | — |
| `content_align` | `"start"` / `"center"` / `"end"` / `"space-between"` | Yes | — |
| `button_text_color` | Color string | No | — |
| `hover_color` | Color string | No | — |
| `button_hover_border_color` | Color string | No | — |
| `button_hover_transition_duration` | Slider object | No | units: `"s"`, `"ms"`, `"custom"` |
| `hover_animation` | Animation name string | No | — |
| `border_radius` | Dimensions object | Yes | units: `"px"`, `"%"`, `"em"`, `"rem"`, `"custom"` |
| `text_padding` | Dimensions object | Yes | units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |

## Shared style key families

Use the named prefix with the flat JSON recipes in [shared settings](../common-settings.md). `*` is documentation notation, never a literal JSON key. Read the recipe before selecting a suffix.

| Key family | Recipe | Activation |
|---|---|---|
| `typography_*` | typography | — |
| `text_shadow_*` | text-shadow | — |
| `background_*` | background | — |
| `button_box_shadow_*` | box-shadow | — |
| `button_background_hover_*` | background | — |
| `button_hover_box_shadow_*` | box-shadow | — |
| `border_*` | border | — |

## Element example

```json
{
  "id": "a000002",
  "elType": "widget",
  "widgetType": "button",
  "isInner": false,
  "settings": {
    "text": "View details",
    "link": {
      "url": "https://example.com/details"
    },
    "align": "left",
    "selected_icon": {
      "value": "fas fa-arrow-right",
      "library": "fa-solid"
    },
    "icon_align": "row-reverse",
    "background_background": "classic",
    "background_color": "#2563EB",
    "button_text_color": "#FFFFFF"
  },
  "elements": []
}
```

## Scope

Use the explicit activation notes above as well as field conditions. Site extensions may add settings. Do not serialize editor labels, option definitions, selectors, sections, or tabs.

Verified against: `includes/widgets/button.php`, `includes/widgets/traits/button-trait.php`.
