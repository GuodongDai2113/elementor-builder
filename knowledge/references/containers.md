# Containers: saved layout settings

Baseline: Elementor 4.3.1 classic containers. Build layout with containers and place content widgets in their `elements` arrays. Flexbox and Grid both use `elType: "container"`; `container_type` selects the layout.

## Node structure and nesting

```json
{
  "id": "c123abc",
  "elType": "container",
  "isInner": false,
  "settings": {
    "container_type": "flex",
    "content_width": "full",
    "flex_direction": "column"
  },
  "elements": [
    {
      "id": "a123abc",
      "elType": "widget",
      "widgetType": "heading",
      "isInner": false,
      "settings": {"title":"Container heading","header_size":"h2"},
      "elements": []
    }
  ]
}
```

A child container has the same node structure. Do not add widgetType to containers, or put child nodes inside settings. Child order is array order unless an explicit layout/reordering setting changes presentation. Preserve meaningful reading order on mobile.

## Size and content width

| Settings key | Saved value | Responsive | Meaning |
|---|---|---|---|
| container_type | `"flex"` or `"grid"` | No | Select the layout model |
| content_width | `"boxed"` or `"full"` | No | Constrain inner content or allow full width |
| boxed_width | `{"unit":"px","size":1140,"sizes":[]}` | Yes | Inner content width when content_width=boxed |
| width | `{"unit":"%","size":100,"sizes":[]}` | Yes | Container width when content_width=full |
| min_height | `{"unit":"vh","size":80,"sizes":[]}` | Yes | Minimum height; use 100vh for a viewport-height section |
| overflow | `""`, `"hidden"`, `"auto"` | No | Overflow behavior; hidden can clip children |
| html_tag | `""`, `"div"`, `"header"`, `"footer"`, `"main"`, `"article"`, `"section"`, `"aside"`, `"nav"`, `"a"` | No | Semantic wrapper |
| link | URL object | No | Only when html_tag=a; do not nest links/buttons with links inside an anchor container |

Width supports px, %, em, rem, vw, custom. Minimum height supports px, em, rem, vh, custom. Prefer ordinary units; only use custom expressions when needed and supported by the target.

## Flexbox

Set `container_type: "flex"`. The settings below are responsive and accept `_tablet`/`_mobile` variants.

| Settings key | JSON value / choices | Meaning |
|---|---|---|
| flex_direction | `"row"`, `"column"`, `"row-reverse"`, `"column-reverse"` | Main axis; explicit direction avoids relying on defaults |
| flex_justify_content | `"flex-start"`, `"center"`, `"flex-end"`, `"space-between"`, `"space-around"`, `"space-evenly"` | Distribute items along the main axis |
| flex_align_items | `"flex-start"`, `"center"`, `"flex-end"`, `"stretch"` | Align children across the main axis |
| flex_gap | `{"unit":"px","row":"24","column":"24","isLinked":true}` | Row/column gap; not a slider |
| flex_wrap | `"nowrap"` or `"wrap"` | Keep one line or allow wrapping |
| flex_align_content | `"flex-start"`, `"center"`, `"flex-end"`, `"space-between"`, `"space-around"`, `"space-evenly"` | Distribute wrapped lines; requires flex_wrap=wrap |

For a horizontal row, justify_content is horizontal and align_items is vertical. For a column, the axes swap. Empty strings generally leave the setting inherited/default; set explicit values when the design depends on them.

### Desktop two columns, mobile stack

Parent settings:

```json
{
  "container_type": "flex",
  "content_width": "boxed",
  "boxed_width": {"unit":"px","size":1140,"sizes":[]},
  "flex_direction": "row",
  "flex_direction_mobile": "column",
  "flex_wrap": "nowrap",
  "flex_align_items": "stretch",
  "flex_gap": {"unit":"px","row":"24","column":"24","isLinked":true},
  "padding": {"unit":"px","top":"48","right":"24","bottom":"48","left":"24","isLinked":false}
}
```

Each child is another container. Set its content_width=full, width to 50%, width_mobile to 100%, and flex_direction=column. In a nowrap row, normal flex shrinking accounts for the gap. Do not combine two fixed nonshrinking 50% columns plus a gap; that overflows. For wrapping card collections with precise equal tracks, prefer Grid.

Use [the complete Flexbox template](../assets/container-flex.json), which includes two child containers and editable widgets.

## Grid

Set `container_type: "grid"`. Use grid settings rather than flex_direction/flex_wrap. These settings are responsive except grid_outline (an editor display option, normally omitted).

| Settings key | JSON value / choices | Meaning |
|---|---|---|
| grid_columns_grid | `{"unit":"fr","size":3,"sizes":[]}` | Three equal columns; size is track count, not fractional width |
| grid_rows_grid | `{"unit":"fr","size":2,"sizes":[]}` | Two equal explicit rows; extra content can create implicit rows |
| grid_gaps | `{"unit":"px","row":"24","column":"24","isLinked":true}` | Gaps between tracks |
| grid_auto_flow | `"row"` or `"column"` | Placement order |
| grid_justify_items | `"start"`, `"center"`, `"end"`, `"stretch"` | Horizontal alignment inside cells |
| grid_align_items | `"start"`, `"center"`, `"end"`, `"stretch"` | Vertical alignment inside cells |
| grid_justify_content | `"start"`, `"center"`, `"end"`, `"space-between"`, `"space-around"`, `"space-evenly"` | Requires grid_columns_grid.unit=custom |
| grid_align_content | Same choices as grid_justify_content | Requires grid_rows_grid.unit=custom |

For equal track counts, `size` is an integer from 1 to 12 with unit fr. Custom tracks use a string, for example `{"unit":"custom","size":"2fr 1fr","sizes":[]}`. Do not write `grid_columns: 3` or a raw CSS grid-template-columns property.

### Three columns to two to one

```json
{
  "container_type": "grid",
  "content_width": "full",
  "grid_columns_grid": {"unit":"fr","size":3,"sizes":[]},
  "grid_columns_grid_tablet": {"unit":"fr","size":2,"sizes":[]},
  "grid_columns_grid_mobile": {"unit":"fr","size":1,"sizes":[]},
  "grid_rows_grid": {"unit":"fr","size":1,"sizes":[]},
  "grid_auto_flow": "row",
  "grid_gaps": {"unit":"px","row":"24","column":"24","isLinked":true},
  "grid_align_items": "stretch"
}
```

Place each card in a child container for independent background/padding and multiple widgets. See [the complete Grid template](../assets/container-grid.json).

## Child placement and wrapper styling

A container is both a parent layout and, when nested, a child of another layout. Parent flex_* or grid_* settings arrange its children. Child placement settings below affect the container itself in its parent.

| Purpose | Container key | Widget equivalent |
|---|---|---|
| Inner/outer spacing | padding, margin | _padding, _margin |
| Background | background_background, background_color | _background_background, _background_color |
| Border | border_border, border_width, border_color, border_radius | _border_border, _border_width, _border_color, _border_radius |
| Grid column span | grid_column (`"1"` through `"12"`, or `"custom"`) | _grid_column |
| Custom column placement | grid_column_custom (`"1 / 3"`), with grid_column=custom | _grid_column_custom |
| Grid row span/placement | grid_row, grid_row_custom | _grid_row, _grid_row_custom |
| Alignment/order within parent flex layout | _flex_align_self, _flex_order, _flex_order_custom, _flex_size, _flex_grow, _flex_shrink | Same _flex_* keys |
| CSS ID/classes | _element_id, css_classes | _element_id, _css_classes |
| Visibility | hide_mobile: hidden-mobile, hide_tablet: hidden-tablet, hide_desktop: hidden-desktop | Same keys |

Grid child placement and spacing support responsive suffixes. Reset a desktop span on mobile if the parent collapses to one column. Do not remove every leading underscore from widget keys: the shared `_flex_*` and `_element_id` names retain theirs, while container classes use `css_classes`.

Background and border example (container settings):

```json
{
  "background_background": "classic",
  "background_color": "#F8FAFC",
  "border_border": "solid",
  "border_width": {"unit":"px","top":"1","right":"1","bottom":"1","left":"1","isLinked":true},
  "border_color": "#E2E8F0",
  "border_radius": {"unit":"px","top":"16","right":"16","bottom":"16","left":"16","isLinked":true},
  "padding": {"unit":"px","top":"24","right":"24","bottom":"24","left":"24","isLinked":true}
}
```

For shadow, typography, and other flat style patterns see [shared settings](common-settings.md). Avoid absolute positioning for ordinary columns/cards; use parent layout settings.

## Advanced classic container settings (source-verified 2026-12-03)

### Position and offsets

Container positioning uses **`position`**, while ordinary widget wrappers use **`_position`**. Values are `""`, `"absolute"`, or `"fixed"`. The container's offset keys still retain their leading underscore:

| Saved key | Value / condition |
| --- | --- |
| `_offset_orientation_h` | `"start"` or `"end"`; nonresponsive; follows writing direction |
| `_offset_x` | Responsive slider; position nonempty and horizontal orientation not end |
| `_offset_x_end` | Responsive slider; horizontal orientation=end |
| `_offset_orientation_v` | `"start"` or `"end"`; nonresponsive |
| `_offset_y` | Responsive slider; position nonempty and vertical orientation not end |
| `_offset_y_end` | Responsive slider; vertical orientation=end |

Do not rename these to `offset_x` just because the element is a container. Use normal Flex/Grid flow for primary layout; absolute/fixed positioning needs explicit testing of containing blocks and mobile placement. Sticky is a separate Pro feature, described in [Pro settings](pro-settings.md).

### Background overlay

The background overlay is a separate group, named `background_overlay`. For example:

```json
{
  "background_overlay_background": "classic",
  "background_overlay_color": "#0F172A",
  "background_overlay_opacity": {"unit":"px","size":0.45,"sizes":[]}
}
```

Opacity is a slider with size from 0 to 1, not a percentage string; it applies for classic/gradient overlay modes. Do not confuse `background_overlay_*` with the main `background_*` family. Group fields have their own responsive and activation rules.

### Shape dividers

The source expands two sides, top and bottom. Choose an actual shape supported by the site's Shapes registry:

| Saved key pattern | Shape |
| --- | --- |
| `shape_divider_top` / `shape_divider_bottom` | Shape ID string or empty string |
| `shape_divider_<side>_color` | Color, when a shape is selected |
| `shape_divider_<side>_width` | Responsive slider in %, vw or custom; not all shapes allow width |
| `shape_divider_<side>_height` | Responsive slider in px, em, rem or custom |
| `shape_divider_<side>_flip` | `"yes"` / `""`, only for shapes with flip support |
| `shape_divider_<side>_negative` | `"yes"` / `""`, only for shapes supporting inversion |
| `shape_divider_<side>_above_content` | `"yes"` / `""`, controls stacking |

`<side>` is documentation notation, not a literal saved key. Do not assume all Shapes registry entries support every control.

### Additional shared capabilities

Classic containers support applicable [Transform settings](controls/element-base.md), plus [Pro custom CSS, attributes, Sticky and Motion FX](pro-settings.md) when installed and enabled. For dynamic values and Kit references, read [dynamic tags](dynamic-tags.md). These features retain classic settings; none require the atomic data model.

## Source evidence

Saved keys and value shapes were checked against local `includes/elements/container.php`, `includes/controls/groups/flex-container.php`, `includes/controls/groups/grid-container.php`, and `includes/controls/gaps.php`. This is a JSON authoring guide, not an instruction to parse those files during generation. Advanced overlay, shape-divider, animation, and site-specific extension settings should be preserved from an existing export or verified individually before adding them.
