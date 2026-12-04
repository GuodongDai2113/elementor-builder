# image-box: JSON settings

Baseline: Elementor 4.3.1 classic elements. All keys below belong in `settings`, unless an item path is shown.

Image resolution uses `thumbnail_size`; `image_size` is a width slider. `image_border_radius` is also a slider, unlike the image widget. `title_size` is an HTML tag. Side-by-side placement uses `position: "left"` or `"right"`.

See [value shapes](../data-format.md) and [shared style recipes](../common-settings.md). “Yes” in the responsive column allows `_tablet` and `_mobile` suffixes. Values are accepted shapes or choices, not instructions to populate every default.

| Settings key | JSON value / choices | Responsive | Activation / units |
|---|---|---|---|
| `image` | Media object | No | — |
| `title_text` | String | No | — |
| `description_text` | String | No | — |
| `link` | URL object | No | — |
| `title_size` | `"h1"` / `"h2"` / `"h3"` / `"h4"` / `"h5"` / `"h6"` / `"div"` / `"span"` / `"p"` | No | — |
| `position` | `"left"` / `"top"` / `"right"` | Yes | `image[url]` != `""` |
| `content_vertical_alignment` | `"top"` / `"middle"` / `"bottom"` | Yes | `position` != `"top"` |
| `text_align` | `"start"` / `"center"` / `"end"` / `"justify"` | Yes | — |
| `image_space` | Slider object | Yes | `image[url]` != `""`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |
| `title_bottom_space` | Slider object | Yes | units: `"px"`, `"em"`, `"rem"`, `"custom"` |
| `image_size` | Slider object | Yes | `image[url]` != `""`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |
| `image_height` | Slider object | Yes | `image[url]` != `""`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vh"`, `"custom"` |
| `image_object_fit` | `""` / `"fill"` / `"cover"` / `"contain"` / `"scale-down"` | Yes | `image[url]` != `""`; `image_height[size]` != `""` |
| `image_object_position` | `"center center"` / `"center left"` / `"center right"` / `"top center"` / `"top left"` / `"top right"` / `"bottom center"` / `"bottom left"` / `"bottom right"` | Yes | `image[url]` != `""`; `image_height[size]` != `""`; `image_object_fit` in `["cover","contain","scale-down"]` |
| `image_border_radius` | Slider object | Yes | `image[url]` != `""`; units: `"px"`, `"%"`, `"em"`, `"rem"`, `"custom"` |
| `image_opacity` | Slider object | No | `image[url]` != `""` |
| `image_opacity_hover` | Slider object | No | `image[url]` != `""` |
| `background_hover_transition` | Slider object | No | `image[url]` != `""` |
| `hover_animation` | Animation name string | No | `image[url]` != `""` |
| `title_color` | Color string | No | — |
| `hover_title_color` | Color string | No | — |
| `hover_title_color_transition_duration` | Slider object | No | units: `"s"`, `"ms"`, `"custom"` |
| `description_color` | Color string | No | — |

## Shared style key families

Use the named prefix with the flat JSON recipes in [shared settings](../common-settings.md). `*` is documentation notation, never a literal JSON key. Read the recipe before selecting a suffix.

| Key family | Recipe | Activation |
|---|---|---|
| `thumbnail_*` | image-size | `image[url]` != `""` |
| `image_border_*` | border | `image[url]` != `""` |
| `image_box_shadow_*` | box-shadow | `image[url]` != `""` |
| `css_filters_*` | css-filter | `image[url]` != `""` |
| `css_filters_hover_*` | css-filter | `image[url]` != `""` |
| `title_typography_*` | typography | — |
| `title_stroke_*` | text-stroke | — |
| `title_shadow_*` | text-shadow | — |
| `description_typography_*` | typography | — |
| `description_shadow_*` | text-shadow | — |

## Element example

```json
{
  "id": "a000005",
  "elType": "widget",
  "widgetType": "image-box",
  "isInner": false,
  "settings": {
    "image": {
      "id": 0,
      "url": "https://example.com/replace-with-your-image.jpg"
    },
    "thumbnail_size": "full",
    "title_text": "Image and text",
    "description_text": "Replace with a real product or service description.",
    "title_size": "h3",
    "position": "top",
    "image_size": {
      "unit": "%",
      "size": 50,
      "sizes": []
    }
  },
  "elements": []
}
```

## Scope

Use the explicit activation notes above as well as field conditions. Site extensions may add settings. Do not serialize editor labels, option definitions, selectors, sections, or tabs.

Verified against: `includes/widgets/image-box.php`.
