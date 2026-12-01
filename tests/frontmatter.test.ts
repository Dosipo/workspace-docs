import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { TYPE_LABELS, STATUS_VIEW, parseOkfDate } from "~/lib/okf-view.js";

const ROOT = join(__dirname, "..", "content");
// The change log is appended by agents and has no page metadata.
const SKIP = new Set(["log.md"]);
const REQUIRED = ["title", "description", "type", "status", "created", "updated", "created_by", "updated_by"];
const ACTOR_ID = /^(human:[\w.-]+|[^\s/]+\/[^\s/]+)$/;

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? walk(join(dir, entry.name))
      : entry.name.endsWith(".md")
        ? [join(dir, entry.name)]
        : [],
  );
}

function problems(file: string): string[] {
  const match = readFileSync(file, "utf8").match(/^---\n([\s\S]*?)\n---/);
  if (!match) return ["no frontmatter"];
  const fm = (parse(match[1]!) ?? {}) as Record<string, any>;
  const found = REQUIRED.filter((key) => fm[key] == null || fm[key] === "").map((key) => `missing ${key}`);
  if (fm.type && !(fm.type in TYPE_LABELS)) found.push(`unknown type ${fm.type}`);
  if (fm.status && !(fm.status in STATUS_VIEW)) found.push(`unknown status ${fm.status}`);
  for (const key of ["created", "updated"]) {
    if (fm[key] && parseOkfDate(fm[key]) === null) found.push(`bad date ${key}`);
  }
  for (const key of ["created_by", "updated_by"]) {
    if (fm[key] && !ACTOR_ID.test(fm[key].id ?? "")) found.push(`bad actor ${key}`);
  }
  return found;
}

describe("page metadata (OKF)", () => {
  const files = walk(ROOT).filter((file) => !SKIP.has(relative(ROOT, file)));

  it("every page has complete frontmatter", () => {
    expect(files.length).toBeGreaterThan(50);
    const report = Object.fromEntries(
      files.map((file) => [relative(ROOT, file), problems(file)]).filter(([, list]) => list.length),
    );
    expect(report).toEqual({});
  });
});
