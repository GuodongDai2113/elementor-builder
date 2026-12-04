import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PageService } from "../build/src/features/pages/service.js";

/** 生成可复用的基础部件测试数据。 */
function widget(id) {
  return { id, elType: "widget", widgetType: "heading", settings: { title: id }, elements: [] };
}

test("编辑保持 ID，支持浅合并、删除键和移动位置", () => {
  const service = new PageService();
  const { templateId } = service.create("测试");
  service.edit(templateId, [
    { operation: "create", element: { id: "parent", elType: "container" } },
    { operation: "create", parentId: "parent", element: widget("a") },
    { operation: "create", parentId: "parent", element: widget("b") }
  ], 1);
  service.edit(templateId, [{ operation: "move", elementId: "a", parentId: "parent", index: 1 }], 2);
  assert.deepEqual(service.element(templateId, "parent").element.elements.map((node) => node.id), ["b", "a"]);
  service.edit(templateId, [{ operation: "update", elementId: "a", settings: { title: "新标题", color: "red" }, unset: ["color"] }]);
  assert.deepEqual(service.element(templateId, "a").element.settings, { title: "新标题" });
  const copy = service.query(templateId);
  copy.document.content.length = 0;
  assert.equal(service.query(templateId).document.content.length, 1);
  service.edit(templateId, [{ operation: "delete", elementId: "parent" }]);
  assert.equal(service.query(templateId).document.content.length, 0);
});

test("批量失败、重复 ID、非法父级和循环移动都不会提交", () => {
  const service = new PageService();
  const { templateId } = service.create();
  service.edit(templateId, [
    { operation: "create", element: { id: "parent", elType: "container" } },
    { operation: "create", parentId: "parent", element: { id: "child", elType: "container" } },
    { operation: "create", parentId: "child", element: widget("heading") }
  ]);
  const before = service.query(templateId);
  for (const operations of [
    [{ operation: "update", elementId: "heading", settings: { title: "不提交" } }, { operation: "delete", elementId: "missing" }],
    [{ operation: "create", element: widget("heading") }],
    [{ operation: "move", elementId: "parent", parentId: "child" }],
    [{ operation: "move", elementId: "parent", parentId: "parent" }],
    [{ operation: "move", elementId: "child", parentId: "heading" }],
    [{ operation: "move", elementId: "child", index: 20 }],
    [{ operation: "update", elementId: "parent", settings: { grid_columns_grid: { unit: "fr", size: 13 } } }]
  ]) {
    assert.throws(() => service.edit(templateId, operations));
    assert.deepEqual(service.query(templateId), before);
  }
  assert.throws(() => service.edit(templateId, [{ operation: "delete", elementId: "heading" }], 1), /Revision conflict/);
});

test("导入保留扩展字段、全局动态绑定和原始 ID", () => {
  const service = new PageService();
  const node = widget("existing");
  node.settings.__globals__ = { title_color: "globals/colors?id=primary" };
  node.settings.__dynamic__ = { title: "绑定" };
  node.custom_metadata = { enabled: true };
  const { templateId } = service.import([node]);
  service.edit(templateId, [{ operation: "update", elementId: "existing", settings: { header_size: "h2" } }]);
  const result = service.element(templateId, "existing").element;
  assert.deepEqual(result.settings.__globals__, node.settings.__globals__);
  assert.deepEqual(result.settings.__dynamic__, node.settings.__dynamic__);
  assert.deepEqual(result.custom_metadata, node.custom_metadata);
});

test("导入拒绝无效结构与设置，并接受 legacy section/column", () => {
  const service = new PageService();
  for (const data of [
    [widget("same"), widget("same")],
    [{ ...widget("a"), widgetType: "unknown" }],
    [{ ...widget("a"), elements: [widget("b")] }],
    [{ id: "a", elType: "container", settings: { flex_gap: 10 }, elements: [] }],
    [{ id: "a", elType: "container", settings: { container_type_mobile: "flex" }, elements: [] }],
    [{ ...widget("a"), widgetType: "icon-list", settings: { icon_list: [{ _id: "same" }, { _id: "same" }] } }],
    JSON.parse('[{"__proto__": {}, "id":"a"}]')
  ]) assert.throws(() => service.import(data));
  const legacy = [{ id: "s", elType: "section", settings: [], elements: [{ id: "c", elType: "column", settings: [], elements: [widget("w")] }] }];
  assert.deepEqual(service.import(legacy).document.content, legacy);
});

test("迁移的三个模板均通过服务校验", async () => {
  const service = new PageService();
  for (const name of ["basic-widgets", "container-flex", "container-grid"]) {
    const data = JSON.parse(await readFile(new URL(`../knowledge/assets/${name}.json`, import.meta.url), "utf8"));
    assert.deepEqual(service.import(data).document, data);
  }
});

test("页面局部读取按相对深度裁剪，省略设置且保持仓库和导出完整", () => {
  const service = new PageService();
  const { templateId } = service.import({ title: "局部读取", type: "page", version: "0.4", page_settings: { background_color: "red" }, content: [
    { id: "root", elType: "container", settings: {}, custom: { value: 1 }, elements: [
      { id: "child", elType: "container", settings: {}, elements: [widget("a"), widget("b")] }
    ] }, widget("c")
  ] });
  const before = service.query(templateId);
  const shallow = service.query(templateId, { maxDepth: 0, includeSettings: false });
  assert.equal(shallow.revision, before.revision);
  assert.equal(shallow.truncated, true);
  assert.equal("page_settings" in shallow.document, false);
  assert.equal("settings" in shallow.document.content[0], false);
  assert.equal(shallow.document.content[0].omittedChildren, 1);
  assert.deepEqual(shallow.document.content[0].elements, []);
  shallow.document.content[0].custom.value = 999;
  assert.deepEqual(service.query(templateId), before);
  const subtree = service.element(templateId, "child", { maxDepth: 0 });
  assert.equal(subtree.parentId, "root");
  assert.equal(subtree.index, 0);
  assert.equal(subtree.element.omittedChildren, 2);
  assert.equal(subtree.truncated, true);
  assert.equal(service.element(templateId, "a", { maxDepth: 0 }).truncated, false);
  const full = service.query(templateId, { maxDepth: 64, includeSettings: true });
  assert.equal(full.truncated, false);
  assert.deepEqual(full.document, before.document);
  assert.deepEqual(service.export(templateId), before.document);
  assert.deepEqual(service.query(templateId, { includeSettings: false }).document.content[0].elements[0].elements.map((node) => node.id), ["a", "b"]);
  for (const options of [{ maxDepth: -1 }, { maxDepth: 65 }, { maxDepth: 1.5 }, { includeSettings: "false" }]) {
    assert.throws(() => service.query(templateId, options));
    assert.throws(() => service.element(templateId, "root", options));
  }
});

test("层级按部件筛选后分页，保持原始父索引和深度", () => {
  const service = new PageService();
  const { templateId } = service.import([{ id: "root", elType: "container", settings: {}, elements: [widget("a"), widget("b")] }, widget("c")]);
  const page = service.hierarchy(templateId, { widgetType: "heading", offset: 1, limit: 1 });
  assert.equal(page.total, 3);
  assert.equal(page.nextOffset, 2);
  assert.equal(page.truncated, true);
  assert.equal(page.filtered, true);
  assert.deepEqual(page.elements, [{ id: "b", parentId: "root", index: 1, depth: 1, elType: "widget", widgetType: "heading" }]);
  const shallow = service.hierarchy(templateId, { widgetType: "heading", maxDepth: 0 });
  assert.deepEqual(shallow.elements.map((node) => node.id), ["c"]);
  assert.equal(shallow.total, 1);
  assert.equal(shallow.truncated, true);
  assert.equal(service.hierarchy(templateId).elements.length, 4);
  assert.equal(service.hierarchy(templateId).truncated, false);
  assert.equal(service.hierarchy(templateId, { offset: 4, limit: 1 }).nextOffset, null);
  assert.deepEqual(service.hierarchy(templateId, { offset: 99 }).elements, []);
  assert.equal(service.hierarchy(templateId, { widgetType: "missing" }).total, 0);
  for (const options of [{ offset: -1 }, { limit: 0 }, { limit: 1001 }, { offset: 0.5 }]) assert.throws(() => service.hierarchy(templateId, options));
});

test("万节点页面的浅层查询和分页只返回请求范围", () => {
  const service = new PageService();
  const { templateId } = service.import([{ id: "root", elType: "container", settings: {}, elements: Array.from({ length: 9999 }, (_, index) => widget(`w${index}`)) }]);
  const shallow = service.query(templateId, { maxDepth: 0, includeSettings: false });
  assert.equal(shallow.document.content[0].omittedChildren, 9999);
  assert.ok(Buffer.byteLength(JSON.stringify(shallow)) < 1000);
  const page = service.hierarchy(templateId, { widgetType: "heading", offset: 9998, limit: 1 });
  assert.equal(page.total, 9999);
  assert.equal(page.elements[0].id, "w9998");
  assert.equal(page.nextOffset, null);
});
