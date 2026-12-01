import { render, screen } from "@testing-library/vue";
import { beforeAll, describe, expect, it, vi } from "vitest";

const open = vi.fn();

beforeAll(() => {
  Object.assign(globalThis, {
    useCommandPalette: () => ({ open }),
    useAppConfig: () => ({ docus: { title: "База" } }),
  });
});

describe("HomeView", () => {
  it("opens search from the hero", async () => {
    const { default: HomeView } = await import("~/components/content/HomeView.vue");
    render(HomeView);


    screen.getByRole("button", { name: /Найти/ }).click();
    expect(open).toHaveBeenCalled();
  });
});
