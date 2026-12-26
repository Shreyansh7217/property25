import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * A server component that calls a function exported from a "use client" file fails only in a real
 * build, never in jsdom tests. This follows imports from every server page and lists such calls.
 */
const files = new Map<string, string>();
const walk = (dir: string) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.tsx?$/.test(name)) files.set(path, readFileSync(path, "utf8"));
  }
};
walk("src");

const isClient = (path: string) => /^\s*(\/\*[\s\S]*?\*\/\s*)?["']use client["']/.test(files.get(path)!);

function resolve(specifier: string, from: string): string | null {
  const base = specifier.startsWith("@/")
    ? join("src", specifier.slice(2))
    : specifier.startsWith(".")
      ? normalize(join(dirname(from), specifier))
      : null;
  if (!base) return null;
  return [".ts", ".tsx", "/index.ts", "/index.tsx"].map((end) => base + end).find((path) => files.has(path)) ?? null;
}

describe("server and browser code", () => {
  it("never calls a browser-only function while rendering on the server", () => {
    const queue = [...files.keys()].filter((path) => path.startsWith(join("src", "app")) && !isClient(path));
    const seen = new Set(queue);
    const mistakes: string[] = [];
    for (let path = queue.pop(); path; path = queue.pop()) {
      const source = files.get(path)!;
      for (const [, typeOnly, names, specifier] of source.matchAll(
        /import\s+(type\s+)?\{([^}]*)\}\s*from\s*"([^"]+)"/g
      )) {
        const target = typeOnly ? null : resolve(specifier!, path);
        if (!target) continue;
        if (!isClient(target)) {
          if (!seen.has(target)) {
            seen.add(target);
            queue.push(target);
          }
          continue;
        }
        for (const raw of names!.split(",")) {
          const name = raw.trim().split(/\s+as\s+/).pop()!;
          if (name && !name.startsWith("type ") && new RegExp(`(?<![<\\w.])${name}\\(`).test(source)) {
            mistakes.push(`${path} calls ${name} from ${target}`);
          }
        }
      }
    }
    expect(seen.size).toBeGreaterThan(200);
    expect(mistakes).toEqual([]);
  });
});
