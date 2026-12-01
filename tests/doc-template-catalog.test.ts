import { fireEvent, render, screen } from "@testing-library/vue";
import { createAgent } from "@ui-sdk/vue/agent";
import { expect, test } from "vitest";
import DocTemplateCatalogView from "~/components/DocTemplateCatalogView.vue";
import type { TemplateCard } from "~/types/template-card";

const agent = createAgent();

function card(partial: Partial<TemplateCard> & Pick<TemplateCard, "path" | "title">): TemplateCard {
  return {
    description: "",
    code: "",
    version: "1.0",
    status: "active",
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
  card({ path: "/t/akt", title: "Акт приёмки работ", category: "Акты", status: "draft" }),
  card({ path: "/t/memo", title: "Служебная записка", category: "Общие", status: "deprecated" }),
];

function cardTitles() {
  return screen.queryAllByRole("link").map((link) => link.textContent?.trim());
}

test("an agent can find and use every catalog control", async () => {
  const { emitted } = render(DocTemplateCatalogView, { props: { templates } });

  const components = agent
    .snapshot()
    .filter((entry) => !entry.offPage && entry.component !== "more");
  for (const entry of components) {
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
  }
  const labels = components.map((entry) => entry.label);
  for (const label of [
    "Поиск шаблона",
    "Статус шаблона",
    "Категория шаблона",
    "Скопировать разметку: Договор подряда",
  ]) {
    expect(labels, `${label} is missing from the snapshot`).toContain(label);
  }

  let result = await agent.act({
    steps: [{ ref: "Статус шаблона", action: "setValue", args: ["Черновики"] }],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(cardTitles()).toEqual(["Акт приёмки работ"]);

  result = await agent.act({
    steps: [
      { ref: "Статус шаблона", action: "setValue", args: ["Все статусы"] },
      { ref: "Категория шаблона", action: "setValue", args: ["Договоры"] },
    ],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(cardTitles()).toEqual(["Договор подряда"]);

  result = await agent.act({
    steps: [
      { ref: "Категория шаблона", action: "setValue", args: ["all"] },
      { ref: "Поиск шаблона", action: "setValue", args: ["записка"] },
    ],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(cardTitles()).toEqual(["Служебная записка"]);

  result = await agent.act({
    steps: [
      { ref: "Поиск шаблона", action: "clear", args: [] },
      { ref: "Скопировать разметку: Договор подряда", action: "press", args: [] },
    ],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(cardTitles()).toHaveLength(3);
  expect(emitted().copy).toEqual([["/t/dogovor"]]);
});

test("a person can filter from the keyboard and pointer", async () => {
  render(DocTemplateCatalogView, { props: { templates } });

  await fireEvent.update(screen.getByRole("searchbox", { name: "Поиск шаблона" }), "акт");
  expect(cardTitles()).toEqual(["Акт приёмки работ"]);

  await fireEvent.click(screen.getByRole("button", { name: "Очистить поиск шаблона" }));
  await fireEvent.click(screen.getByRole("radio", { name: "Акты" }));
  expect(cardTitles()).toEqual(["Акт приёмки работ"]);
});
