# Saved JSON format

## Choose the output envelope

A complete template:

```json
{
  "title": "Landing page",
  "type": "page",
  "version": "0.4",
  "page_settings": [],
  "content": []
}
```

`version` describes the data format, not the plugin version. `content` is an array of elements. The decoded `_elementor_data` value is that array, not the template envelope. Let the integration layer handle its required JSON encoding/escaping; do not double-encode.

`settings` and `page_settings` are objects when populated; an empty array is also accepted for empty settings. IDs are nonempty strings; generate unique seven-character hexadecimal IDs for new elements and preserve existing IDs when editing.

A widget:

```json
{
  "id": "a123bcd",
  "elType": "widget",
  "widgetType": "heading",
  "isInner": false,
  "settings": {"title": "Our services", "header_size": "h2"},
  "elements": []
}
```

A [container](containers.md) has `elType: "container"`, no widgetType, and child nodes in `elements`. Do not use `isInner` as a generic parent/child flag; nested containers and widgets can retain false. Preserve legacy inner-section flags in existing documents.

## Value shapes

These are JSON values saved under the exact setting key, not editor control definitions.

| Value | JSON example | Usage |
|---|---|---|
| Text | `"Our services"` | title, text, title_text |
| Rich text | `"<p>Editable <strong>content</strong>.</p>"` | text-editor.editor |
| Number | `1200` | counter.ending_number |
| Enum | `"center"` | Use the exact allowed string; column-count enums may be numeric strings |
| Switch | `"yes"` or `""` | Check exceptions such as visibility |
| Color | `"#2563EB"` | A local color value |
| Slider | `{"unit":"px","size":24,"sizes":[]}` | Font size, widths, heights; units depend on the setting |
| Dimensions | `{"unit":"px","top":"16","right":"16","bottom":"16","left":"16","isLinked":true}` | Four-sided margin, padding, some border radii |
| Gap | `{"unit":"px","row":"24","column":"16","isLinked":false}` | flex_gap, grid_gaps; not a slider |
| URL | `{"url":"https://example.com","is_external":"on","nofollow":"","custom_attributes":"aria-label|Details"}` | Set external/nofollow according to requirements; empty strings disable them |
| Media | `{"url":"https://example.com/replace-image.jpg","id":0}` | Use the real target-site attachment ID if known; 0 denotes no local attachment |
| Icon | `{"value":"fas fa-check","library":"fa-solid"}` | SVG uses library svg and a media object as value |
| Shadow | `{"horizontal":0,"vertical":4,"blur":12,"spread":0,"color":"rgba(0,0,0,0.15)"}` | Box shadow; text shadow omits spread |
| Image crop | `{"width":640,"height":480}` | image_custom_dimension or thumbnail_custom_dimension, with corresponding size set to custom |
| Repeater | `[{"_id":"b123cde","text":"First item","selected_icon":{"value":"fas fa-check","library":"fa-solid"}}]` | icon_list; unique _id per row |

No comments, trailing commas, duplicate keys, NaN, or Infinity. Escape HTML as a JSON string. Example URLs do not imply usable media assets.

## Responsive settings

Desktop uses the base key. Tablet/mobile override it with sibling keys:

```json
{
  "flex_direction": "row",
  "flex_direction_mobile": "column",
  "padding": {"unit":"px","top":"48","right":"32","bottom":"48","left":"32","isLinked":false},
  "padding_mobile": {"unit":"px","top":"24","right":"16","bottom":"24","left":"16","isLinked":false}
}
```

Only use device suffixes for settings marked responsive. Additional suffixes such as laptop, widescreen, tablet_extra, and mobile_extra require corresponding enabled site breakpoints. Omit unnecessary overrides to preserve inheritance. Container widths can have device-specific defaults; explicitly set child width_mobile when a mobile full-width layout is required.

## Global and dynamic styles

```json
{
  "__globals__": {
    "title_color": "globals/colors?id=primary",
    "typography_typography": "globals/typography?id=primary"
  }
}
```

These values reference the target site's Kit; custom IDs are not portable by assumption. For standalone local styling, use explicit values and remove conflicting global references for those fields. Preserve existing `__dynamic__` data unless changing the corresponding dynamic binding is requested.

## Sources and limits

Baseline: Elementor 4.3.1 classic elements, verified 2026-12-03. Official references: [general structure](https://developers.elementor.com/docs/data-structure/general-structure/), [responsive data](https://developers.elementor.com/docs/data-structure/responsive-data/), [global styles](https://developers.elementor.com/docs/data-structure/global-styles/). Saved-value shapes were checked against the local control implementations. This guide does not define atomic-element data.
