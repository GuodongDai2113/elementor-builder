# image: JSON settings

Baseline: Elementor 4.3.1 classic elements. All keys below belong in `settings`, unless an item path is shown.

`image_size` is a size-name string such as `"full"`. `space` controls maximum width. `object-fit` and `object-position` contain hyphens. `image_border_radius` uses four-sided dimensions. External media does not provide local attachment crops.

See [value shapes](../data-format.md) and [shared style recipes](../common-settings.md). “Yes” in the responsive column allows `_tablet` and `_mobile` suffixes. Values are accepted shapes or choices, not instructions to populate every default.

| Settings key | JSON value / choices | Responsive | Activation / units |
|---|---|---|---|
| `image` | Media object | No | — |
| `caption_source` | `"none"` / `"attachment"` / `"custom"` | No | `image[url]` != `""` |
| `caption` | String | No | `image[url]` != `""`; `caption_source` = `"custom"` |
| `link_to` | `"none"` / `"file"` / `"custom"` | No | `image[url]` != `""` |
| `link` | URL object | No | `image[url]` != `""`; `link_to` = `"custom"` |
| `open_lightbox` | `"default"` / `"yes"` / `"no"` | No | `image[url]` != `""`; `link_to` = `"file"` |
| `align` | `"start"` / `"center"` / `"end"` | Yes | — |
| `width` | Slider object | Yes | units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |
| `space` | Slider object | Yes | units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vw"`, `"custom"` |
| `height` | Slider object | Yes | units: `"px"`, `"%"`, `"em"`, `"rem"`, `"vh"`, `"custom"` |
| `object-fit` | `""` / `"fill"` / `"cover"` / `"contain"` / `"scale-down"` | Yes | `height[size]` != `""` |
| `object-position` | `"center center"` / `"center left"` / `"center right"` / `"top center"` / `"top left"` / `"top right"` / `"bottom center"` / `"bottom left"` / `"bottom right"` | Yes | `height[size]` != `""`; `object-fit` in `["cover","contain","scale-down"]` |
| `opacity` | Slider object | No | — |
| `opacity_hover` | Slider object | No | — |
| `background_hover_transition` | Slider object | No | — |
| `hover_animation` | Animation name string | No | — |
| `image_border_radius` | Dimensions object | Yes | units: `"px"`, `"%"`, `"em"`, `"rem"`, `"custom"` |
| `caption_align` | `"start"` / `"center"` / `"end"` / `"justify"` | Yes | `image[url]` != `""`; `caption_source` != `"none"` |
| `text_color` | Color string | No | `image[url]` != `""`; `caption_source` != `"none"` |
| `caption_background_color` | Color string | No | `image[url]` != `""`; `caption_source` != `"none"` |
| `caption_space` | Slider object | Yes | `image[url]` != `""`; `caption_source` != `"none"`; units: `"px"`, `"em"`, `"rem"`, `"custom"` |

## Shared style key families

Use the named prefix with the flat JSON recipes in [shared settings](../common-settings.md). `*` is documentation notation, never a literal JSON key. Read the recipe before selecting a suffix.

| Key family | Recipe | Activation |
|---|---|---|
| `image_*` | image-size | `image[url]` != `""` |
| `css_filters_*` | css-filter | — |
| `css_filters_hover_*` | css-filter | — |
| `image_border_*` | border | — |
| `image_box_shadow_*` | box-shadow | — |
| `caption_typography_*` | typography | `image[url]` != `""`; `caption_source` != `"none"` |
| `caption_text_shadow_*` | text-shadow | `image[url]` != `""`; `caption_source` != `"none"` |

## Element example

```json
{
  "id": "a000003",
  "elType": "widget",
  "widgetType": "image",
  "isInner": false,
  "settings": {
    "image": {
      "id": 0,
      "url": "https://example.com/replace-with-your-image.jpg"
    },
    "image_size": "full",
    "caption_source": "custom",
    "caption": "Replace this with your own image",
    "link_to": "none",
    "width": {
      "unit": "%",
      "size": 100,
      "sizes": []
    }
  },
  "elements": []
}
```

## Scope

Use the explicit activation notes above as well as field conditions. Site extensions may add settings. Do not serialize editor labels, option definitions, selectors, sections, or tabs.

Verified against: `includes/widgets/image.php`.
