import { fireEvent, render, screen, waitFor } from "@testing-library/vue";
import { describe, expect, it } from "vitest";
import AppCommandView from "~/components/AppCommandView.vue";

const props = {
  pages: [
    { path: "/grr/polevye-raboty", title: "Полевые работы", description: "Документирование керна" },
    { path: "/normativy/gost-12071", title: "ГОСТ 12071-2014", description: "Отбор образцов" },
  ],
  sections: [],
  spaces: [
    { id: "grr", label: "Геологоразведка", description: "ГРР", status: "active" as const, to: "/grr" },
    { id: "hr", label: "Кадры и адаптация", description: "Адаптация", status: "soon" as const, to: "/razdel/hr" },
  ],
  actions: [
    { value: "action:ask", label: "Спросить ассистента" },
    { value: "action:theme", label: "Сменить тему оформления" },
  ],
};

describe("AppCommandView", () => {
  it("shows actions and spaces before typing", async () => {
    render(AppCommandView, { props });
    expect(await screen.findByRole("group", { name: "Действия" })).toBeTruthy();
    expect(screen.getByRole("option", { name: /Кадры и адаптация/ }).textContent).toContain("скоро");
  });

  it("highlights the best page and runs it on Enter", async () => {
    const { emitted } = render(AppCommandView, { props });
    const input = screen.getByRole("combobox", { name: "Поиск по базе знаний" });
    await fireEvent.update(input, "керн");
    await waitFor(() => {
      const first = screen.getAllByRole("option")[0]!;
      expect(first.textContent).toContain("Полевые работы");
      expect(first.getAttribute("aria-selected")).toBe("true");
    });
    expect(screen.getByRole("option", { name: /Спросить ассистента: «керн»/ })).toBeTruthy();

    await fireEvent.keyDown(input, { key: "Enter" });
    const [[entry, query]] = emitted("action") as [[{ to: string }, string]];
    expect(entry.to).toBe("/grr/polevye-raboty");
    expect(query).toBe("керн");
  });

  it("says when nothing matches", async () => {
    render(AppCommandView, { props: { ...props, actions: [] } });
    await fireEvent.update(screen.getByRole("combobox"), "zzzz");
    await waitFor(() =>
      expect(document.querySelector("[data-slot=command-empty]")?.textContent).toContain(
        "Ничего не найдено",
      ),
    );
  });
});
