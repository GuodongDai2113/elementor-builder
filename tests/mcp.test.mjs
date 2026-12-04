import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile, mkdir, stat, realpath } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { createMcpServer } from "../build/src/mcp/server.js";
import { FileExchange } from "../build/src/config/files.js";

test("通过 MCP 完成页面、库模板编辑和文件往返", async () => {
  const directory = await mkdtemp(join(tmpdir(), "elementor-mcp-"));
  const server = createMcpServer(directory);
  const client = new Client({ name: "test", version: "1" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  /** 调用工具并将协议错误转换为断言失败。 */
  async function call(name, args = {}) {
    const result = await client.callTool({ name, arguments: args });
    assert.notEqual(result.isError, true, JSON.stringify(result.content));
    return JSON.parse(result.content[0].text);
  }
  try {
    const { tools } = await client.listTools();
    assert.equal(tools.length, 14);
    assert.equal(tools.filter((tool) => tool.name.startsWith("elementor_template_")).length, 11);
    assert.ok(tools.every((tool) => !tool.name.startsWith("elementor_page_")));
    for (const tool of tools.filter((tool) => tool.inputSchema.properties.templateId)) {
      assert.ok(tool.inputSchema.required.includes("templateId"));
      assert.equal("pageId" in tool.inputSchema.properties, false);
    }
    for (const tool of tools) {
      assert.doesNotMatch(tool.description, /[\u3400-\u9fff]/);
      assert.ok(tool.description.length < 200);
    }
    assert.ok(tools.find((tool) => tool.name === "elementor_template_element_move").inputSchema.properties.elementId);
    assert.ok((await call("elementor_common_query")).documents.length >= 4);
    assert.equal((await call("elementor_container_query")).examples.length, 2);
    assert.equal((await call("elementor_widget_query")).widgets.length, 22);
    assert.equal((await call("elementor_widget_query", { mode: "all" })).widgets.length, 138);
    const catalogPage = await call("elementor_widget_query", { mode: "all", offset: 100, limit: 1 });
    assert.equal(catalogPage.widgets.length, 1);
    assert.equal(catalogPage.nextOffset, 101);
    assert.equal("common" in await call("elementor_widget_query", { widget: "heading", includeCommon: false }), false);
    const requiredControl = await call("elementor_widget_query", { widget: "form", mode: "all", view: "source", controlKey: "required", receiver: "$repeater", controlType: "SWITCHER" });
    assert.ok(requiredControl.total > 0);
    assert.ok(requiredControl.controls.every((control) => control.key === "required"));
    assert.equal((await call("elementor_container_query", { view: "source", controlKey: "position" })).controls[0].key, "position");
    const querySchema = tools.find((tool) => tool.name === "elementor_widget_query").inputSchema.properties;
    for (const name of ["offset", "limit", "controlKey", "controlSearch", "controlType", "receiver", "includeCommon"]) assert.ok(querySchema[name].description);
    for (const widget of (await call("elementor_widget_query")).pageEditorWidgets) {
      assert.ok((await call("elementor_widget_query", { widget })).guide.length > 100);
    }
    assert.equal((await call("elementor_widget_query", { plugin: "elementor-pro", search: "form" })).total, 0);
    const hidden = await client.callTool({ name: "elementor_widget_query", arguments: { widget: "form", view: "source" } });
    assert.equal(hidden.isError, true);
    assert.match(hidden.content[0].text, /mode: "all"/);
    const formSource = await call("elementor_widget_query", { widget: "form", mode: "all", view: "source", limit: 5 });
    assert.equal(formSource.controls.length, 5);
    assert.equal(formSource.nextOffset, 5);
    assert.equal(formSource.pageEditorSupported, false);
    assert.equal((await call("elementor_common_query", { topic: "dynamic" })).documents.length, 1);
    assert.ok((await call("elementor_container_query", { view: "source", limit: 5 })).controls.length > 0);
    const atomic = await client.callTool({ name: "elementor_widget_query", arguments: { widget: "e-heading" } });
    assert.equal(atomic.isError, true);
    const { templateId } = await call("elementor_template_create", { title: "测试页" });
    assert.equal(typeof templateId, "string");
    const result = await call("elementor_template_element_create", { templateId, element: { elType: "container" } });
    const parentId = result.results[0].elementId;
    assert.match(parentId, /^[0-9a-f]{7}$/);
    await call("elementor_template_element_batch", { templateId, expectedRevision: 2, operations: [
      { operation: "create", parentId, element: { id: "heading", elType: "widget", widgetType: "heading", settings: { title: "你好" } } },
      { operation: "create", element: { id: "second", elType: "container" } }
    ] });
    await call("elementor_template_element_update", { templateId, elementId: "heading", settings: { title: "欢迎" } });
    await call("elementor_template_element_move", { templateId, elementId: "heading", parentId: "second" });
    assert.equal((await call("elementor_template_element_query", { templateId, elementId: "heading" })).parentId, "second");
    await call("elementor_template_element_delete", { templateId, elementId: parentId });
    const tree = await call("elementor_template_query", { templateId });
    assert.equal(tree.templateId, templateId);
    assert.equal("pageId" in tree, false);
    const partial = await call("elementor_template_query", { templateId, maxDepth: 0, includeSettings: false });
    assert.equal(partial.truncated, true);
    assert.equal(partial.revision, tree.revision);
    assert.equal("page_settings" in partial.document, false);
    assert.equal(partial.document.content[0].omittedChildren, 1);
    const partialElement = await call("elementor_template_element_query", { templateId, elementId: "second", maxDepth: 0 });
    assert.equal(partialElement.element.omittedChildren, 1);
    const headingOnly = await call("elementor_template_query", { templateId, view: "hierarchy", widgetType: "heading", limit: 1 });
    assert.equal(headingOnly.total, 1);
    assert.equal(headingOnly.elements[0].id, "heading");
    assert.equal((await client.callTool({ name: "elementor_template_query", arguments: { templateId, limit: 1 } })).isError, true);
    assert.equal((await client.callTool({ name: "elementor_template_query", arguments: { templateId, maxDepth: -1 } })).isError, true);
    assert.equal((await call("elementor_widget_query", { search: "标题" })).widgets[0], "heading");
    assert.doesNotMatch((await call("elementor_container_query", { layout: "grid", compactGuide: true })).guide, /^## Flexbox/m);
    assert.equal((await call("elementor_template_query", { templateId, view: "hierarchy" })).elements.length, 2);
    const exported = await call("elementor_template_export", { templateId });
    assert.match(exported.sha256, /^[0-9a-f]{64}$/);
    assert.deepEqual(JSON.parse(await readFile(exported.file, "utf8")), tree.document);
    assert.deepEqual((await call("elementor_template_import", { file: exported.file })).document, tree.document);
    const raw = await call("elementor_template_export", { templateId, format: "data" });
    assert.deepEqual(JSON.parse(await readFile(raw.file, "utf8")), tree.document.content);
    const bad = await client.callTool({ name: "elementor_template_import", arguments: { data: [], file: exported.file } });
    assert.equal(bad.isError, true);
    assert.equal(bad.content[0].text, "Provide either data or file, not both.");
    const invalid = await client.callTool({ name: "elementor_template_element_update", arguments: { templateId, elementId: "missing", settings: {} } });
    assert.equal(invalid.isError, true);
    assert.equal(invalid.content[0].text, "Element not found: missing");
    const header = await call("elementor_template_create", { title: "Header", postType: "elementor_library", templateType: "header", conditions: ["include/general"] });
    const footer = await call("elementor_template_update", { templateId: header.templateId, expectedRevision: 1, templateType: "footer", title: "Footer" });
    assert.equal(footer.document.type, "footer");
    const library = await call("elementor_template_export", { templateId: header.templateId, format: "library" });
    assert.equal(library.conditionsIncluded, true);
    const restored = await call("elementor_template_import", { file: library.file });
    assert.equal(restored.postType, "elementor_library");
    assert.deepEqual(restored.conditions, ["include/general"]);
    assert.equal(restored.document.page_settings.content_wrapper_html_tag, "footer");
    assert.match((await call("elementor_common_query", { topic: "library" })).documents[0], /_elementor_conditions/);
  } finally {
    await client.close();
    await server.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test("文件交换拒绝覆盖、目录穿越和无效 JSON", async () => {
  const directory = await mkdtemp(join(tmpdir(), "elementor-files-"));
  try {
    const files = new FileExchange(directory);
    await files.write([], "test.json");
    await assert.rejects(files.write([], "test.json"), /EEXIST/);
    await assert.rejects(files.write([], "../escape.json"));
    await assert.rejects(files.read(resolve("package.json")), /exchange directory/);
    await writeFile(join(directory, "elementor-page", "invalid.json"), "{oops}");
    await assert.rejects(files.read("invalid.json"));
    await writeFile(join(directory, "elementor-page", "duplicate.json"), '{"title":"a","\\u0074itle":"b"}');
    await assert.rejects(files.read("duplicate.json"), /Duplicate JSON property/);
    await writeFile(join(directory, "elementor-page", "utf8.json"), Buffer.from([0xff]));
    await assert.rejects(files.read("utf8.json"));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("导出按项目 .agents 文件夹选择目录且不主动创建 .agents", async () => {
  const directory = await mkdtemp(join(tmpdir(), "elementor-project-"));
  try {
    const projectRoot = await realpath(directory);
    const files = new FileExchange(projectRoot);
    const fallback = await files.write([], "fallback.json");
    assert.equal(fallback.file, join(projectRoot, "elementor-page", "fallback.json"));
    await assert.rejects(stat(join(projectRoot, ".agents")), { code: "ENOENT" });
    assert.deepEqual(await files.read("fallback.json"), []);
    await mkdir(join(projectRoot, ".agents"));
    const preferred = await files.write([], "preferred.json");
    assert.equal(preferred.file, join(projectRoot, ".agents", "elementor-page", "preferred.json"));
    assert.deepEqual(await files.read(preferred.file), []);
    await assert.rejects(files.read(fallback.file), /exchange directory/);
    const other = join(projectRoot, "other");
    await mkdir(other);
    await writeFile(join(other, ".agents"), "普通文件");
    assert.equal((await new FileExchange(other).write([], "file.json")).file, join(other, "elementor-page", "file.json"));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("实际 stdio 启动完成握手和工具调用", async () => {
  const transport = new StdioClientTransport({ command: process.execPath, args: [resolve("build/bin/elementor-builder-mcp.js")], stderr: "pipe" });
  const client = new Client({ name: "stdio-test", version: "1" });
  try {
    await client.connect(transport);
    assert.equal((await client.listTools()).tools.length, 14);
    const response = await client.callTool({ name: "elementor_template_create", arguments: { title: "stdio" } });
    assert.notEqual(response.isError, true);
  } finally {
    await client.close();
  }
});
