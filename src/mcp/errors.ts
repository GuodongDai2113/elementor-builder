import { z } from "zod";

/** 将校验和文件错误转换为简短英文提示，保留必要的字段位置与修正方向。 */
export function formatToolError(error: unknown): string {
  if (error instanceof z.ZodError) {
    const issues = error.issues.slice(0, 3).map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`);
    return `Invalid input. ${issues.join("; ")}${error.issues.length > 3 ? "; more issues omitted." : ""}`;
  }
  if (error instanceof SyntaxError) return "Invalid JSON. Check the file syntax.";
  if (error instanceof Error && "code" in error) {
    switch (error.code) {
      case "ENOENT": return "File or directory not found. Check the path.";
      case "EEXIST": return "File already exists. Choose another filename.";
      case "EACCES":
      case "EPERM": return "Access denied. Check file permissions.";
      case "EISDIR": return "Expected a JSON file, not a directory.";
      case "ERR_ENCODING_INVALID_ENCODED_DATA": return "Invalid text encoding. Use UTF-8.";
    }
  }
  return error instanceof Error ? error.message : "Operation failed.";
}
