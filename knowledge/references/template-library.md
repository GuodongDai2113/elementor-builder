# Elementor Library templates

Elementor Builder supports classic templates with the target post type `elementor_library`. Use `elementor_common_query` with `topic: "library"` to read this guide.

## Template types

| templateType | Purpose |
| --- | --- |
| `page` | Saved page template |
| `section`, `container` | Reusable layout template |
| `header`, `footer` | Theme Builder header or footer |
| `single`, `single-post`, `single-page` | Single content templates |
| `archive`, `search-results`, `error-404` | Archive, search results, and 404 templates |
| `popup` | Classic Popup document |
| `loop-item` | Classic Loop Builder item template |

Theme Builder, Popup and Loop templates require the corresponding Elementor Pro features. This does not include atomic document types.

`postType` is the target WordPress post type, while `templateType` becomes the exported template's `type`. They are different fields. If omitted, `postType` is `page` for a page document and `elementor_library` for other template types. To create a saved page template, explicitly use `postType: "elementor_library", templateType: "page"`.

## Create a header

Call `elementor_template_create`:

```json
{
  "title": "Site header",
  "postType": "elementor_library",
  "templateType": "header",
  "pageSettings": {
    "content_wrapper_html_tag": "header"
  },
  "conditions": ["include/general"]
}
```

Header and Footer creation defaults `pageSettings.content_wrapper_html_tag` to `header` or `footer`. An explicit value takes precedence. This document wrapper is separate from a container's `settings.html_tag`.

Supported wrapper values are `div`, `main`, `article`, `header`, `footer`, `section`, `aside`, and `nav`. Document settings are stored under `page_settings` in the template. Header/Footer documents inherit page style controls, including backgrounds and spacing. The source's hidden editor helper controls do not need to be authored.

Preview settings such as `preview_type`, `preview_id`, and `preview_search_term` select editor preview content; they do not decide where a template is displayed. Builder preserves explicitly supplied settings, including preview values; it does not execute Elementor's export hooks, which mark these preview controls as non-exportable.

## Update settings and display conditions

Call `elementor_template_update` with a `templateId`:

```json
{
  "templateId": "returned-page-id",
  "expectedRevision": 1,
  "pageSettings": {"content_wrapper_html_tag":"header"},
  "conditions": ["include/general", "exclude/singular/page/42"]
}
```

`pageSettings` merges by top-level key. Use `unset` to remove setting keys. `conditions` replaces the entire display condition list; `[]` clears it. Omitted fields remain unchanged. Updates are validated before committing and increment the revision once.

Conditions are separate from `page_settings` and element-level `e_display_conditions`. Their stored shape is an array of slash-separated strings:

- `include/general`: include the entire site.
- `include/singular`: include singular content.
- `include/singular/post`: include posts.
- `exclude/singular/page/42`: exclude a specific page ID.

Builder checks the string structure, not whether a referenced condition, object ID, or plugin is available. Saved page/container/loop-item templates do not accept location display conditions. A Section's custom location and Popup triggers/rules involve additional document metadata; this API does not configure those features.

## Query, export, and import

Page queries return `postType`, `conditions`, and `document.type`. Hierarchy queries expose `templateType` alongside the tree summary. Element edits retain all document-level configuration.

| Export format | Contents |
| --- | --- |
| `template` | Elementor template JSON: title, type, version, page_settings, content, and preserved extension fields |
| `data` | Only the decoded element array |
| `library` | Elementor Builder library bundle, preserving post type, full template, and display conditions |

Native template JSON does **not** contain Builder's separate display conditions. Use `format: "library"` for a complete Builder save:

```json
{
  "format": "elementor-builder/library",
  "version": 1,
  "post_type": "elementor_library",
  "template": {
    "title": "Site header",
    "type": "header",
    "version": "0.4",
    "page_settings": {"content_wrapper_html_tag":"header"},
    "content": []
  },
  "conditions": ["include/general"]
}
```

The library bundle is a Builder format, not Elementor's native template upload format. `elementor_template_import` accepts both formats. Importing a native header/footer template infers `postType: "elementor_library"`; importing a native `type: "page"` defaults to a page unless `postType` is supplied. Import options can override the template type and conditions.

Builder edits and exports files; it does not create a WordPress post, register template display conditions, resolve location conflicts, or regenerate Elementor's condition cache. Setting `include/general` here records the intended condition without publishing it.

## Source mapping

Verified against Elementor 4.3.1 and Elementor Pro 4.4.1 classic document code:

| Concept | Source |
| --- | --- |
| `elementor_library`, `_elementor_template_type`, native export envelope | Core `includes/template-library/sources/local.php`, `core/base/document.php` |
| page / section / container registrations | Core `modules/library/module.php` |
| Theme Builder type registrations | Pro `modules/theme-builder/classes/templates-types-manager.php` |
| Header/Footer location and default HTML tag | Pro `modules/theme-builder/documents/header.php`, `footer.php` |
| Shared Header/Footer styles | Pro `modules/theme-builder/documents/header-footer-base.php` |
| Wrapper and preview controls | Pro `modules/theme-builder/documents/theme-document.php` |
| `_elementor_conditions` storage and parsing | Pro `modules/theme-builder/classes/conditions-manager.php` |
| Popup and Loop document names | Pro `modules/popup/module.php`, `modules/loop-builder/documents/loop.php` |

`_elementor_template_type` stores the document type. `_elementor_template_settings` stores document settings; `_elementor_data` stores the encoded element array. `_elementor_conditions` belongs to Pro's template condition manager and is not an ordinary widget setting.
