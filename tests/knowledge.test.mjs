import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { commonQuery, widgetQuery, containerQuery } from "../build/src/features/knowledge/service.js";

test("目录与每个静态快照一致，全部排除原子声明并明确编辑边界", async () => {
  const index = JSON.parse(await readFile(new URL("../knowledge/catalog/index.json", import.meta.url), "utf8"));
  assert.equal(index.atomicIncluded, false);
  assert.equal(index.widgets.length, 138);
  assert.equal(index.widgets.filter((entry) => entry.pageEditorSupported).length, 9);
  assert.equal(new Set(index.widgets.map((entry) => entry.widget)).size, 138);
  for (const entry of index.widgets) {
    const text = await readFile(new URL(`../knowledge/catalog/${entry.file}`, import.meta.url), "utf8");
    const snapshot = JSON.parse(text);
    assert.doesNotMatch(text, /atomic/i);
    assert.equal(snapshot.widget, entry.widget);
    assert.equal(snapshot.sources.reduce((sum, source) => sum + source.controls.length, 0), entry.controlDeclarations);
    for (const source of snapshot.sources) {
      assert.match(source.sha256, /^[a-f0-9]{64}$/);
      assert.ok(source.path.endsWith(".php"));
      for (const control of source.controls) {
        assert.ok(Number.isInteger(control.line) && control.line > 0);
        assert.equal("selectors" in control.constraints, false);
      }
    }
  }
});

test("源码视图分页完整，保留 Form 行作用域及非标准开关值", async () => {
  const controls = [];
  let offset = 0;
  let total = 0;
  do {
    const page = await widgetQuery({ widget: "form", mode: "all", view: "source", offset, limit: 17 });
    total = page.total;
    controls.push(...page.controls);
    offset = page.nextOffset;
  } while (offset !== null);
  assert.equal(controls.length, total);
  const required = controls.find((control) => control.key === "required");
  assert.equal(required.receiver, "$repeater");
  assert.equal(required.constraints.return_value, "true");
  assert.ok(required.constraints.conditions.terms.length > 0);
  const width = controls.find((control) => control.key === "width");
  assert.equal(width.responsive, true);
  assert.ok(width.optionKeys.includes("70"));
  assert.ok(controls.some((control) => control.key === "submit_actions" && control.optionsSource.phpExpression));
});

test("按钮 trait、经典嵌套标记和容器原始键可查询", async () => {
  const button = await widgetQuery({ widget: "button", view: "source", limit: 100 });
  const icon = button.controls.find((control) => control.key === "icon_align");
  assert.deepEqual(icon.optionKeys, ["row", "row-reverse"]);
  assert.match(icon.source.path, /button-trait\.php$/);
  assert.equal((await widgetQuery({ widget: "nested-tabs" })).nested, true);
  assert.equal((await widgetQuery({ widget: "nested-tabs" })).pageEditorSupported, false);
  const container = await containerQuery("all", "source", 0, 100);
  assert.ok(container.controls.some((control) => control.key === "position"));
  assert.ok(container.controls.some((control) => control.key === "_offset_x"));
});

test("主题查询、筛选、未知部件及目录穿越输入行为明确", async () => {
  assert.equal((await commonQuery("pro")).documents.length, 2);
  assert.match((await commonQuery("dynamic")).documents[0], /%7B%7D/);
  assert.equal((await widgetQuery({ mode: "all", plugin: "elementor" })).total, 36);
  assert.equal((await widgetQuery({ mode: "all", plugin: "elementor-pro" })).total, 102);
  assert.equal((await widgetQuery({ plugin: "elementor-pro", search: "NAV-MENU" })).widgets[0], "nav-menu");
  assert.equal((await widgetQuery({ search: "不存在" })).total, 0);
  await assert.rejects(widgetQuery({ widget: "../../package" }), /Unknown classic widget/);
  await assert.rejects(widgetQuery({ widget: "e-heading" }), /Unknown classic widget/);
  await assert.rejects(widgetQuery({ widget: "form", mode: "all", view: "source", limit: 101 }), /pagination/);
});

test("普通模式只展示常用部件，搜索、插件和直查均不能绕过全部模式", async () => {
  const normal = await widgetQuery();
  assert.equal(normal.mode, "common");
  assert.deepEqual(normal.widgets, [
    "heading", "image", "text-editor", "button", "video", "divider",
    "loop-grid", "loop-carousel", "slides", "nav-menu", "flip-box", "call-to-action",
    "media-carousel", "testimonial-carousel", "nested-carousel", "nested-tabs", "tabs",
    "nested-accordion", "accordion", "image-box", "icon-list", "counter"
  ]);
  assert.equal(normal.containerQuery.tool, "elementor_container_query");
  assert.ok(!normal.pageEditorWidgets.includes("html"));
  assert.equal((await widgetQuery({ plugin: "all", search: "form" })).total, 0);
  assert.equal((await widgetQuery({ plugin: "elementor-pro" })).total, 9);
  assert.equal((await widgetQuery({ plugin: "elementor" })).total, 13);
  for (const widget of ["html", "form", "alert", "theme-post-content"]) {
    for (const view of ["guide", "source"]) {
      await assert.rejects(widgetQuery({ widget, view }), /mode: "all"/);
      assert.equal((await widgetQuery({ widget, view, mode: "all" })).widget, widget);
    }
  }
  assert.equal((await widgetQuery({ mode: "all" })).total, 138);
  const fullGuide = await widgetQuery({ widget: "form", mode: "all" });
  assert.equal(fullGuide.sourceView.mode, "all");
  assert.equal((await widgetQuery(fullGuide.sourceView)).widget, "form");
  assert.equal((await widgetQuery()).total, 22);
});

test("精简指南保留正文和主题入口，默认返回兼容", async () => {
  const full = await widgetQuery({ widget: "heading" });
  const compact = await widgetQuery({ widget: "heading", includeCommon: false });
  assert.ok(full.common.documents.length > 0);
  assert.equal("common" in compact, false);
  assert.equal(compact.guide, full.guide);
  for (const query of compact.commonQueries) {
    assert.equal(query.tool, "elementor_common_query");
    assert.ok((await commonQuery(query.topic)).documents.length > 0);
  }
  assert.ok(Buffer.byteLength(JSON.stringify(compact)) < Buffer.byteLength(JSON.stringify(full)) / 4);
});

test("目录分页先筛选，默认完整，边界及精确匹配排序正确", async () => {
  const all = await widgetQuery({ mode: "all" });
  const page = await widgetQuery({ mode: "all", offset: 100, limit: 1 });
  assert.equal(page.total, 138);
  assert.deepEqual(page.entries, all.entries.slice(100, 101));
  assert.equal(page.nextOffset, 101);
  const filtered = await widgetQuery({ mode: "all", plugin: "elementor-pro", limit: 1 });
  assert.equal(filtered.total, 102);
  assert.equal(filtered.entries.length, 1);
  assert.equal(filtered.entries[0].plugin, "elementor-pro");
  assert.equal((await widgetQuery({ mode: "all", offset: 138 })).nextOffset, null);
  assert.deepEqual((await widgetQuery({ mode: "all", offset: 999 })).entries, []);
  assert.equal((await widgetQuery({ mode: "all", search: " BUTTON " })).widgets[0], "button");
  for (const options of [{ limit: 0 }, { offset: -1 }, { limit: 101 }, { offset: 0.5 }]) {
    await assert.rejects(widgetQuery(options), /pagination/);
  }
});

test("源码筛选支持交集、类型表达式和容器，分页保留重复及来源", async () => {
  const options = { widget: "form", mode: "all", view: "source" };
  const required = await widgetQuery({ ...options, controlKey: "required", receiver: "$repeater", controlType: "switcher" });
  assert.ok(required.total > 0);
  assert.ok(required.controls.every((control) => control.key === "required" && control.receiver === "$repeater" && control.source.sha256));
  assert.deepEqual((await widgetQuery({ ...options, controlKey: "required", controlType: "Controls_Manager :: SWITCHER" })).controls, required.controls);
  assert.equal((await widgetQuery({ ...options, controlKey: "required", receiver: "$this" })).total, 0);
  assert.equal((await widgetQuery({ ...options, controlKey: "REQUIRED" })).total, 0);
  const filtered = await widgetQuery({ ...options, controlSearch: " FIELD ", limit: 100 });
  const collected = [];
  let offset = 0;
  do {
    const page = await widgetQuery({ ...options, controlSearch: " FIELD ", offset, limit: 2 });
    collected.push(...page.controls);
    offset = page.nextOffset;
  } while (offset !== null);
  assert.deepEqual(collected, filtered.controls);
  const snapshot = JSON.parse(await readFile(new URL("../knowledge/catalog/form.json", import.meta.url), "utf8"));
  assert.equal(collected.length, snapshot.sources.flatMap((source) => source.controls).filter((control) => typeof control.key === "string" && control.key.toLowerCase().includes("field")).length);
  const container = await containerQuery("all", "source", 0, 1, { controlKey: "position" });
  assert.equal(container.controls[0].key, "position");
  assert.deepEqual((await containerQuery("all", "source", 999, 1, { controlKey: "position" })).controls, []);
});

test("知识元信息一致，缓存返回对象隔离，并发查询不互相污染", async () => {
  const options = { widget: "form", mode: "all", view: "source", controlKey: "required" };
  const [first, second] = await Promise.all([widgetQuery(options), widgetQuery(options)]);
  first.controls[0].constraints.type.phpExpression = "污染";
  first.versions.elementor = "污染";
  assert.notEqual(second.controls[0].constraints.type.phpExpression, "污染");
  assert.deepEqual(await widgetQuery(options), second);
  const list = await widgetQuery({ mode: "all", limit: 1 });
  const originalWidget = list.entries[0].widget;
  list.entries[0].widget = "污染";
  assert.equal((await widgetQuery({ mode: "all", limit: 1 })).entries[0].widget, originalWidget);
  const common = await commonQuery("format");
  common.documentPaths[0] = "污染";
  assert.notEqual((await commonQuery("format")).documentPaths[0], "污染");
  const container = await containerQuery();
  container.examples[0].title = "污染";
  assert.notEqual((await containerQuery()).examples[0].title, "污染");
  for (const result of [second, await commonQuery(), await containerQuery(), await containerQuery("all", "source"), await widgetQuery(), await widgetQuery({ widget: "heading", includeCommon: false })]) {
    assert.deepEqual(result.versions, second.versions);
    assert.equal(result.verifiedDate, second.verifiedDate);
    assert.equal(result.atomicIncluded, false);
    assert.equal(result.knowledgeScope, second.knowledgeScope);
  }
});

test("中文别名遵守模式边界，容器按需裁剪专属章节", async () => {
  assert.equal((await widgetQuery({ search: " 标题 " })).widgets[0], "heading");
  assert.equal((await widgetQuery({ search: "选项卡" })).widgets[0], "tabs");
  assert.equal((await widgetQuery({ search: "表单" })).total, 0);
  assert.equal((await widgetQuery({ mode: "all", search: "表单" })).widgets[0], "form");
  const full = await containerQuery("flex");
  const flex = await containerQuery("flex", "guide", 0, 40, { compactGuide: true });
  const grid = await containerQuery("grid", "guide", 0, 40, { compactGuide: true });
  assert.match(full.guide, /^## Grid/m);
  assert.doesNotMatch(flex.guide, /^## Grid/m);
  assert.match(flex.guide, /^## Flexbox/m);
  assert.doesNotMatch(grid.guide, /^## Flexbox/m);
  assert.match(grid.guide, /^## Grid/m);
  assert.match(grid.guide, /^## Source evidence/m);
  assert.equal(flex.guideTruncated, true);
  assert.equal(full.guideTruncated, false);
  assert.equal((await containerQuery("all", "guide", 0, 40, { compactGuide: true })).guide, full.guide);
});
