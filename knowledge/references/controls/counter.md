# counter: JSON settings

Baseline: Elementor 4.3.1 classic elements. All keys below belong in `settings`, unless an item path is shown.

Starting/ending numbers and duration are numbers; duration is milliseconds (minimum 100, default 2000). `number_alignment` requires `number_position: "stretch"`. Title positioning requires nonempty title. `number_gap` applies to prefix/suffix spacing when number_position is not stretch.

See [value shapes](../data-format.md) and [shared style recipes](../common-settings.md). “Yes” in the responsive column allows `_tablet` and `_mobile` suffixes. Values are accepted shapes or choices, not instructions to populate every default.

| Settings key | JSON value / choices | Responsive | Activation / units |
|---|---|---|---|
| `starting_number` | Number | No | — |
| `ending_number` | Number | No | — |
| `prefix` | String | No | — |
| `suffix` | String | No | — |
| `duration` | Number | No | — |
| `thousand_separator` | `"yes"` or `""` | No | — |
| `thousand_separator_char` | `""` / `"."` / `" "` / `"_"` / `"'"` | No | `thousand_separator` = `"yes"` |
| `title` | String | No | — |
| `title_tag` | `"h1"` / `"h2"` / `"h3"` / `"h4"` / `"h5"` / `"h6"` / `"div"` / `"span"` / `"p"` | No | `title` != `""` |
| `title_position` | `"before"` / `"after"` / `"start"` / `"end"` | Yes | `title` != `""` |
| `title_horizontal_alignment` | `"start"` / `"center"` / `"end"` | Yes | `title` != `""` |
| `title_vertical_alignment` | `"start"` / `"center"` / `"end"` | Yes | `title` != `""`; `title_position` in `["start","end"]` |
| `title_gap` | Slider object | Yes | `title` != `""`; `title_position` in `["","before","after"]`; units: `"px"`, `"em"`, `"rem"`, `"custom"` |
| `number_position` | `"start"` / `"center"` / `"end"` / `"stretch"` | Yes | — |
| `number_alignment` | `"start"` / `"center"` / `"end"` | Yes | `number_position` = `"stretch"` |
| `number_gap` | Slider object | Yes | units: `"px"`, `"em"`, `"rem"`, `"custom"` |
| `number_color` | Color string | No | — |
| `title_color` | Color string | No | `title` != `""` |

## Shared style key families

Use the named prefix with the flat JSON recipes in [shared settings](../common-settings.md). `*` is documentation notation, never a literal JSON key. Read the recipe before selecting a suffix.

| Key family | Recipe | Activation |
|---|---|---|
| `typography_number_*` | typography | — |
| `number_stroke_*` | text-stroke | — |
| `number_shadow_*` | text-shadow | — |
| `typography_title_*` | typography | `title` != `""` |
| `title_stroke_*` | text-stroke | `title` != `""` |
| `title_shadow_*` | text-shadow | `title` != `""` |

## Element example

```json
{
  "id": "a000008",
  "elType": "widget",
  "widgetType": "counter",
  "isInner": false,
  "settings": {
    "starting_number": 0,
    "ending_number": 1200,
    "duration": 2000,
    "thousand_separator": "yes",
    "thousand_separator_char": "",
    "suffix": "+",
    "title": "Sample count",
    "title_tag": "div"
  },
  "elements": []
}
```

## Scope

Use the explicit activation notes above as well as field conditions. Site extensions may add settings. Do not serialize editor labels, option definitions, selectors, sections, or tabs.

Verified against: `includes/widgets/counter.php`.
