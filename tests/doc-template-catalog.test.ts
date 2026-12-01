import { fireEvent, render, screen } from "@testing-library/vue";
import { expect, test } from "vitest";
import DocTemplateCatalogView from "~/components/DocTemplateCatalogView.vue";
import type { TemplateCard } from "~/types/template-card";

function card(partial: Partial<TemplateCard> & Pick<TemplateCard, "path" | "title">): TemplateCard {
  return {
    description: "",
    code: "",
    version: "1.0",
    status: "stable",
    category: "Общие",
    effectiveFrom: "",
    reviewBefore: "",
    historyCount: 1,
    downloadUrl: "",
    formats: ["md"],
    ...partial,
  };
}

const templates = [
  card({ path: "/t/dogovor", title: "Договор подряда", code: "ДП-01", category: "Договоры" }),
  card({ path: "/t/akt", title: "Акт приёмки работ", category: "Акты", status: "draft", version: "1.1" }),
  card({ path: "/t/memo", title: "Служебная записка", category: "Общие", status: "deprecated" }),
];

const titles = () => screen.queryAllByRole("link").map((link) => link.textContent?.trim());

test("lists templates by category without search for a short list", () => {
  render(DocTemplateCatalogView, { props: { templates } });

  expect(screen.queryByRole("searchbox")).toBeNull();
  expect(screen.getAllByRole("region").map((r) => r.getAttribute("aria-label"))).toEqual(["Акты", "Договоры", "Общие"]);
  expect(titles()).toEqual(["Акт приёмки работ", "Договор подряда", "Служебная записка"]);
  expect(screen.getByText("ДП-01 · v1.0")).toBeTruthy();
  expect(screen.getByText("черновик")).toBeTruthy();
  expect(screen.getByText("устарел")).toBeTruthy();
  expect(screen.queryByText("действующий", { exact: false })).toBeNull();
});

test("shows search when the list is long and filters by it", async () => {
  const many = Array.from({ length: 9 }, (_, i) =>
    card({ path: `/t/${i}`, title: `Шаблон ${i}`, code: `К-${i}` }),
  );
  render(DocTemplateCatalogView, { props: { templates: [...many, templates[0]!] } });

  await fireEvent.update(screen.getByRole("searchbox", { name: "Поиск шаблона" }), "подряд");
  expect(titles()).toEqual(["Договор подряда"]);

  await fireEvent.update(screen.getByRole("searchbox", { name: "Поиск шаблона" }), "нет такого");
  expect(screen.getByText("Шаблоны не найдены")).toBeTruthy();
});
