import test from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { formatToolError } from "../build/src/mcp/errors.js";

test("校验错误保留字段位置并限制输出数量", () => {
  const result = z.object({ title: z.string(), count: z.number(), active: z.boolean(), items: z.array(z.string()) }).safeParse({});
  const message = formatToolError(result.error);
  assert.match(message, /^Invalid input\. title:/);
  assert.match(message, /count:/);
  assert.match(message, /more issues omitted/);
  assert.doesNotMatch(message, /"code"|"expected"|\n/);
});

test("文件错误使用简短英文并保留业务错误信息", () => {
  assert.equal(formatToolError(Object.assign(new Error("raw details"), { code: "EEXIST" })), "File already exists. Choose another filename.");
  assert.equal(formatToolError(Object.assign(new Error("raw details"), { code: "ENOENT" })), "File or directory not found. Check the path.");
  assert.equal(formatToolError(new SyntaxError("raw parser details")), "Invalid JSON. Check the file syntax.");
  assert.equal(formatToolError(new Error("Revision conflict. Current revision: 3")), "Revision conflict. Current revision: 3");
});
