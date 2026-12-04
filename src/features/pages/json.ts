/** 解析严格 JSON，并拒绝标准 JSON.parse 会静默覆盖的重复属性。 */
export function parseJson(text: string): unknown {
  const normalized = text.replace(/^\uFEFF/, "");
  const value: unknown = JSON.parse(normalized);
  const stack: (Set<string> | null)[] = [];
  const tokens = /"(?:\\[\s\S]|[^"\\])*"|[{}\[\]]/g;
  for (const match of normalized.matchAll(tokens)) {
    const token = match[0];
    if (token === "{" || token === "[") {
      stack.push(token === "{" ? new Set() : null);
      if (stack.length > 160) throw new Error("JSON exceeds the depth limit.");
    } else if (token === "}" || token === "]") {
      stack.pop();
    } else {
      let next = match.index + token.length;
      while (/\s/.test(normalized[next] ?? "") && next < normalized.length) next++;
      if (normalized[next] === ":") {
        const keys = stack.at(-1);
        const key: string = JSON.parse(token);
        if (keys?.has(key)) throw new Error(`Duplicate JSON property: ${key}`);
        keys?.add(key);
      }
    }
  }
  return value;
}
