import { describe, expect, it } from "vitest";
import { CLUSTERS, SPACES, matchSpace } from "~/lib/spaces";
import { SPACES_REGISTRY } from "~/spaces.config";
import { DEFAULT_SPACES_POLICY, isPathAuthorized } from "~/server/utils/auth";

describe("spaces catalog", () => {
  it("keeps 15 spaces with unique ids in known clusters", () => {
    expect(SPACES).toHaveLength(15);
    expect(new Set(SPACES.map((s) => s.id)).size).toBe(SPACES.length);
    for (const space of SPACES) expect(CLUSTERS).toContain(space.cluster);
  });

  it("sends spaces without content to their own placeholder page", () => {
    for (const space of SPACES.filter((s) => s.status === "soon")) {
      expect(space.to).toBe(`/razdel/${space.id}`);
      expect(space.paths).toEqual([`/razdel/${space.id}`]);
    }
  });

  it("matches the most specific space for a path", () => {
    expect(matchSpace("/instrumenty/vayb-koding/git", SPACES)?.id).toBe("ai");
    expect(matchSpace("/devops-arhitektura/harbor", SPACES)?.id).toBe("devops");
    expect(matchSpace("/instrumenty/excel", SPACES)?.id).toBe("ai");
    expect(matchSpace("/grr/polevye-raboty", SPACES)?.id).toBe("grr");
    expect(matchSpace("/grrx", SPACES)).toBeUndefined();
    expect(matchSpace("/", SPACES)).toBeUndefined();
  });

  it("derives the server access policy from the same catalog", () => {
    expect(DEFAULT_SPACES_POLICY.map((s) => s.id)).toEqual(SPACES.map((s) => s.id));
    expect(isPathAuthorized("/proekty-dobychi/gok-standart", ["all"])).toBe(false);
    expect(isPathAuthorized("/proekty-dobychi/gok-standart", ["engineering"])).toBe(true);
  });

  it("mounts every synced content repository inside an active space", () => {
    for (const repo of SPACES_REGISTRY) {
      const route = `/${repo.mountPath.split("/").pop()!.replace(/^\d+\./, "")}`;
      expect(matchSpace(route, SPACES)?.status, repo.id).toBe("active");
    }
  });
});
