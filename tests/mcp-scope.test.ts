import { describe, expect, it } from "vitest";
import { inScope, parseScope } from "~/lib/mcp-scope";

describe("MCP scope", () => {
  it("a path scope covers the page and its subpages only", () => {
    const scope = parseScope({ path: "faq/" });
    expect(scope).toEqual({ kind: "path", path: "/faq" });
    if ("error" in scope) return;
    expect(inScope("/faq", scope)).toBe(true);
    expect(inScope("/faq/dostup", scope)).toBe(true);
    expect(inScope("/faqs", scope)).toBe(false);
    expect(inScope("/grr", scope)).toBe(false);
  });

  it("a space scope uses catalog roots", () => {
    const ai = parseScope({ space: "ai" });
    const dobycha = parseScope({ space: "dobycha" });
    if ("error" in ai || "error" in dobycha) throw new Error("known spaces");
    expect(inScope("/faq/dostup", ai)).toBe(true);
    expect(inScope("/instrumenty/ii-platforma", ai)).toBe(true);
    expect(inScope("/instrumenty/n8n/start", ai)).toBe(true);
    expect(inScope("/devops-arhitektura/harbor", ai)).toBe(false);
    expect(inScope("/proekty-dobychi/gok-standart", dobycha)).toBe(true);
    expect(inScope("/proekty-dobychi/gok-standart", ai)).toBe(false);
  });

  it("rejects unknown spaces instead of widening to the whole base", () => {
    expect(parseScope({ space: "faq" })).toHaveProperty("error");
    expect(parseScope({})).toEqual({ kind: "all" });
  });
});
