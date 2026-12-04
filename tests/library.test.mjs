import test from "node:test";
import assert from "node:assert/strict";
import { PageService } from "../build/src/features/pages/service.js";
import { templateTypes } from "../build/src/features/pages/schema.js";

test("创建经典库模板，Header/Footer 使用文档级默认标签", () => {
  const service = new PageService();
  for (const templateType of templateTypes) {
    const page = service.create(templateType, {}, { postType: "elementor_library", templateType });
    assert.equal(page.postType, "elementor_library");
    assert.equal(page.document.type, templateType);
    assert.deepEqual(page.conditions, []);
    if (["header", "footer"].includes(templateType)) assert.equal(page.document.page_settings.content_wrapper_html_tag, templateType);
  }
  assert.equal(service.create().postType, "page");
  assert.equal(service.create("Header", {}, { templateType: "header" }).postType, "elementor_library");
  assert.equal(service.create("Header", { content_wrapper_html_tag: "div" }, { templateType: "header" }).document.page_settings.content_wrapper_html_tag, "div");
});

test("文档更新和元素编辑保留库配置，失败不提交", () => {
  const service = new PageService();
  const { templateId } = service.create("Header", { custom_css: "selector {}" }, { templateType: "header", conditions: ["include/general"] });
  service.edit(templateId, [{ operation: "create", element: { id: "root", elType: "container" } }]);
  const updated = service.update(templateId, { title: "Footer", templateType: "footer", pageSettings: { preview_id: 42 }, unset: ["custom_css"] }, 2);
  assert.equal(updated.document.page_settings.content_wrapper_html_tag, "footer");
  assert.equal(updated.document.content[0].id, "root");
  assert.equal(updated.document.page_settings.custom_css, undefined);
  assert.deepEqual(updated.conditions, ["include/general"]);
  assert.equal(service.hierarchy(templateId).templateType, "footer");
  for (const patch of [
    { postType: "page" }, { conditions: ["general"] },
    { templateType: "loop-item" }, { pageSettings: { content_wrapper_html_tag: "script" } },
    { pageSettings: { content_wrapper_html_tag: ["div"] } }
  ]) {
    assert.throws(() => service.update(templateId, patch));
    assert.deepEqual(service.query(templateId), updated);
  }
  assert.throws(() => service.update(templateId, { title: "Stale" }, 1), /Revision conflict/);
  service.update(templateId, { conditions: [] });
  assert.deepEqual(service.query(templateId).conditions, []);
});

test("库配置包保留类型、设置、扩展字段及条件，原生导出不混入发布配置", () => {
  const service = new PageService();
  const native = { title: "Header", type: "header", version: "0.4", page_settings: { custom_css: "selector {}" }, content: [], custom_metadata: { retain: true } };
  const imported = service.import(native, "Ignored", { conditions: ["include/general", "exclude/singular/page/42"] });
  assert.equal(imported.postType, "elementor_library");
  assert.deepEqual(service.export(imported.templateId, "template"), native);
  assert.deepEqual(service.export(imported.templateId, "data"), []);
  const bundle = service.export(imported.templateId, "library");
  assert.equal(bundle.post_type, "elementor_library");
  const restored = service.import(bundle);
  assert.deepEqual(restored.document, native);
  assert.deepEqual(restored.conditions, imported.conditions);
  assert.equal(restored.postType, "elementor_library");
  assert.deepEqual(service.import(bundle, "", { conditions: [] }).conditions, []);
  assert.throws(() => service.import({ ...bundle, version: 2 }), /Invalid library bundle/);
  assert.throws(() => service.export(service.create().templateId, "library"), /requires postType/);
});

test("库支持拒绝原子类型和错误的文章类型组合", () => {
  const service = new PageService();
  assert.throws(() => service.create("Bad", {}, { templateType: "header", postType: "page" }));
  assert.throws(() => service.create("Bad", {}, { postType: "elementor_library", templateType: "e-component" }));
  assert.throws(() => service.import({ title: "Bad", type: "e-component", version: "0.4", page_settings: {}, content: [] }));
  const savedPage = service.create("Saved", {}, { postType: "elementor_library" });
  const restored = service.import(service.export(savedPage.templateId, "library"));
  assert.equal(restored.postType, "elementor_library");
  assert.equal(restored.document.type, "page");
});
