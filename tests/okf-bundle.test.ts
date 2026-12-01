import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { checkBundle, exportBundle, sitePathOf } from "~/lib/okf-bundle.js";
import { SPACES, matchSpace } from "~/lib/spaces";

const ROOT = join(__dirname, "..", "content");
const SITE = "https://wiki.multicaareal.ru";

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

const sources = walk(ROOT)
  .filter((f) => f.endsWith(".md") || f.endsWith(".navigation.yml"))
  .map((f) => ({ path: relative(ROOT, f).split(sep).join("/"), text: readFileSync(f, "utf8") }));

const byPath = (files: { path: string; text: string }[]) => new Map(files.map((f) => [f.path, f.text]));

describe("OKF v0.3 export", () => {
  it("maps Docus files to site paths", () => {
    expect(sitePathOf("3.modeli/1.claude.md")).toBe("/modeli/claude");
    expect(sitePathOf("3.modeli/index.md")).toBe("/modeli");
    expect(sitePathOf("1.nachalo-raboty.md")).toBe("/nachalo-raboty");
    expect(sitePathOf("index.md")).toBe("/");
  });

  it("produces a conformant bundle with no broken in-bundle links", () => {
    const files = exportBundle(sources, { siteUrl: SITE });
    const result = checkBundle(files);
    expect(result.errors).toEqual([]);
    expect(result.problems).toEqual([]);
    expect(result.broken).toEqual([]);
  });

  it("rewrites links, resource and index files", () => {
    const files = byPath(exportBundle(sources, { siteUrl: SITE }));
    const root = files.get("index.md")!;
    expect(root).toMatch(/^---\nokf_version: "0\.3"\n/);
    expect(files.get("modeli/index.md")).not.toMatch(/^---/);
    const overview = files.get("modeli/overview.md")!;
    expect(overview).toContain(`resource: ${SITE}/modeli\n`);
    expect(overview).not.toMatch(/^navigation:/m);
    expect(overview).toContain("](claude.md");
    expect(files.has("log.md")).toBe(true);
  });

  it("keeps closed spaces out of a filtered bundle and links to them by URL", () => {
    const include = (path: string) => {
      const groups = matchSpace(path, SPACES)?.access.groups ?? ["all"];
      return groups.includes("all");
    };
    const files = exportBundle(sources, { siteUrl: SITE, include, includeLog: false });
    expect(files.some((f) => f.path.startsWith("proekty-dobychi/"))).toBe(false);
    expect(files.some((f) => f.path === "log.md")).toBe(false);
    expect(checkBundle(files).broken).toEqual([]);
  });

  it("reports spec violations", () => {
    const { errors, problems } = checkBundle([
      { path: "index.md", text: "# Root\n\n* [A](a.md)\n" },
      { path: "a.md", text: "---\ntype: Guide\nstale_after: 01.02.2027\n---\nText\n" },
      { path: "sub/index.md", text: "---\ntitle: X\n---\n# Sub\n\n* [A](../a.md)\n" },
      { path: "log.md", text: "---\ntitle: Log\n---\n## 2026-01-01\n" },
    ]);
    expect(errors).toHaveLength(2);
    expect(problems[0]).toContain("stale_after");
  });
});
