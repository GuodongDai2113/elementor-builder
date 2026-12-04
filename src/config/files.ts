import { mkdir, realpath, open, unlink, stat } from "node:fs/promises";
import { resolve, dirname, basename } from "node:path";
import { randomUUID, createHash } from "node:crypto";
import { MAX_BYTES } from "../features/pages/validation.js";
import { parseJson } from "../features/pages/json.js";

/** 本地交换目录，只允许该目录直接包含的 JSON 文件。 */
export class FileExchange {
  /** 当前业务项目根目录，不是 MCP 安装目录。 */
  private readonly projectDirectory: string;

  /** 使用显式项目根目录或项目环境变量；省略时使用启动工作目录，不接受任意导出目录覆盖。 */
  constructor(projectDirectory = process.env.ELEMENTOR_BUILDER_PROJECT_DIR || process.cwd()) {
    this.projectDirectory = resolve(projectDirectory);
  }

  /** 已有 .agents 文件夹时优先使用其 elementor-page 子目录，否则使用项目根级 elementor-page；不自动新建 .agents。 */
  private async root(): Promise<string> {
    const agents = resolve(this.projectDirectory, ".agents");
    let hasAgentsDirectory = false;
    try {
      hasAgentsDirectory = (await stat(agents)).isDirectory();
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    const directory = resolve(hasAgentsDirectory ? agents : this.projectDirectory, "elementor-page");
    await mkdir(directory, { recursive: true });
    return realpath(directory);
  }

  /** 读取大小受限的 JSON 文件，不允许穿越目录或文件链接逃逸。 */
  async read(file: string): Promise<unknown> {
    const root = await this.root();
    const path = await realpath(resolve(root, file));
    if (dirname(path) !== root || !path.toLowerCase().endsWith(".json")) throw new Error("Use a JSON file in the exchange directory.");
    const handle = await open(path, "r");
    try {
      const stat = await handle.stat();
      if (!stat.isFile() || stat.size > MAX_BYTES) throw new Error("Expected a regular file no larger than 10 MiB.");
      const bytes = Buffer.alloc(MAX_BYTES + 1);
      let total = 0;
      while (total < bytes.length) {
        const { bytesRead } = await handle.read(bytes, total, bytes.length - total, null);
        if (!bytesRead) break;
        total += bytesRead;
      }
      if (total > MAX_BYTES) throw new Error("Import file exceeds 10 MiB.");
      return parseJson(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, total)));
    } finally {
      await handle.close();
    }
  }

  /** 排他创建导出文件，绝不覆盖已有文件，并返回校验摘要。 */
  async write(data: unknown, filename = `elementor-${randomUUID()}.json`) {
    if (basename(filename) !== filename || !/^[a-zA-Z0-9][a-zA-Z0-9._-]*\.json$/.test(filename)) throw new Error("Use a plain filename ending in .json.");
    const root = await this.root();
    const path = resolve(root, filename);
    const text = JSON.stringify(data, null, 2) + "\n";
    if (Buffer.byteLength(text) > MAX_BYTES) throw new Error("Export file exceeds 10 MiB.");
    const handle = await open(path, "wx");
    try {
      await handle.writeFile(text, "utf8");
      await handle.sync();
    } catch (error) {
      await handle.close();
      await unlink(path).catch(() => undefined);
      throw error;
    }
    await handle.close();
    return { file: path, bytes: Buffer.byteLength(text), sha256: createHash("sha256").update(text).digest("hex") };
  }
}
