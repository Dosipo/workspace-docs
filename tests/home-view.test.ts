import { render, screen, within } from "@testing-library/vue";
import { computed } from "vue";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { SPACES } from "~/lib/spaces";

const open = vi.fn();

beforeAll(() => {
  Object.assign(globalThis, {
    useSpaces: () => ({
      clusters: computed(() => [
        { name: "Недра и производство", items: SPACES.filter((s) => s.cluster === "Недра и производство") },
      ]),
    }),
    useCommandPalette: () => ({ open }),
    useAppConfig: () => ({ docus: { title: "База" }, repo: { url: "https://gitlab.example/kb" } }),
    useRequestURL: () => new URL("https://wiki.example"),
  });
});

describe("HomeView", () => {
  it("lists spaces by cluster and marks the ones without content", async () => {
    const { default: HomeView } = await import("~/components/content/HomeView.vue");
    render(HomeView, { props: { heading: "База знаний Ареал Девелопмент" } });

    expect(screen.getByRole("heading", { level: 1, name: "База знаний Ареал Девелопмент" })).toBeTruthy();
    const soon = screen.getByRole("link", { name: /Маркшейдерия и БПЛА/ });
    expect(soon.getAttribute("href")).toBe("/razdel/survey");
    expect(soon.textContent).toContain("скоро");
    expect(screen.getByRole("link", { name: /Геологоразведка/ }).textContent).not.toContain("скоро");
  });

  it("gives agents copyable endpoints and opens search", async () => {
    const { default: HomeView } = await import("~/components/content/HomeView.vue");
    render(HomeView);

    const agents = screen.getByRole("region", { name: "Для агентов" });
    expect(within(agents).getByText("https://wiki.example/api/mcp")).toBeTruthy();
    expect(within(agents).getAllByRole("button", { name: /Скопировать адрес/ })).toHaveLength(4);

    screen.getByRole("button", { name: /Найти/ }).click();
    expect(open).toHaveBeenCalled();
  });
});
