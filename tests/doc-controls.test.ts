import { render, screen } from "@testing-library/vue";
import { createAgent } from "@ui-sdk/vue/agent";
import { beforeEach, expect, test, vi } from "vitest";
import { defineComponent, h, nextTick } from "vue";
import DocActionsDropdown from "~/components/DocActionsDropdown.vue";
import DocMcpModal from "~/components/DocMcpModal.vue";
import DocTemplateBanner from "~/components/DocTemplateBanner.vue";

vi.mock("@vueuse/core", () => ({
  useClipboard: () => ({ copy: vi.fn(async () => {}) }),
}));
vi.mock("~/composables/useSpaces", () => ({
  useSpaces: () => ({ current: { value: { id: "ai", label: "ИИ" } } }),
}));

const agent = createAgent();

function visible() {
  return agent
    .snapshot()
    .filter(
      (entry) => !entry.offPage && !["more", "closed"].includes(entry.component),
    );
}

function expectNamed(labels: string[]) {
  const components = visible();
  for (const entry of components) {
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
  }
  const found = components.map((entry) => entry.label);
  for (const label of labels) {
    expect(found, `${label} is missing from the snapshot`).toContain(label);
  }
}

beforeEach(() => {
  vi.mocked(globalThis.$fetch as unknown as ReturnType<typeof vi.fn>).mockClear();
});

test("an agent can read a template's history and copy its markup", async () => {
  render(DocTemplateBanner, {
    props: {
      page: {
        path: "/spravochnik/shablony/dogovor",
        meta: {
          type: "Template",
          template: {
            version: "1.1",
            history: [
              { version: "1.1", date: "2026-11-20", summary: "Уточнены сроки оплаты" },
              { version: "1.0", date: "2026-10-01", summary: "Первая редакция" },
            ],
          },
        },
      },
    },
  });

  expectNamed(["Скопировать разметку", "История (2)"]);
  expect(screen.queryByText("Первая редакция", { exact: false })).toBeNull();

  const result = await agent.act({
    steps: [
      { ref: "История (2)", action: "setOpen", args: [true] },
      { ref: "Скопировать разметку", action: "press", args: [] },
    ],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(screen.getByText("— Первая редакция", { exact: false })).toBeTruthy();
  expect(globalThis.$fetch).toHaveBeenCalledWith("/raw/spravochnik/shablony/dogovor.md");
});

test("an agent can pick the MCP scope and client", async () => {
  const Host = defineComponent({
    setup: () => () =>
      h(DocMcpModal, { path: "/ai/models", title: "Модели", spaceId: "ai", spaceLabel: "ИИ" }, {
        default: ({ open }: { open: () => void }) =>
          h("button", { type: "button", onClick: open }, "open"),
      }),
  });
  render(Host);
  screen.getByText("open").click();
  await nextTick();

  expectNamed([
    "Область видимости для агента",
    "ИИ-клиент или среда",
    "Скопировать конфигурацию",
  ]);
  expect(screen.getByRole("dialog", { name: "Подключение к ИИ-агенту через MCP" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Закрыть" })).toBeTruthy();

  const result = await agent.act({
    steps: [
      { ref: "Область видимости для агента", action: "setValue", args: ["Раздел"] },
      { ref: "ИИ-клиент или среда", action: "setValue", args: ["Claude Desktop"] },
    ],
  });
  expect(result.ok, result.error?.message).toBe(true);

  const snippet = JSON.parse(document.querySelector("pre")!.textContent!);
  expect(JSON.stringify(snippet.mcpServers)).toContain("/api/mcp?space=ai");
});

test("an agent can run a page action from the menu", async () => {
  const opened = vi.fn();
  const modal = (name: string) =>
    defineComponent({
      setup(_, { expose }) {
        expose({ open: () => opened(name) });
        return () => null;
      },
    });
  render(DocActionsDropdown, {
    props: { path: "/ai/models", title: "Модели" },
    global: {
      stubs: { DocHistoryModal: modal("history"), DocMcpModal: modal("mcp") },
    },
  });

  expectNamed(["Действия"]);

  let result = await agent.act({
    steps: [{ ref: "Действия", action: "press", args: ["История изменений"] }],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(opened).toHaveBeenCalledWith("history");

  result = await agent.act({
    steps: [{ ref: "Действия", action: "press", args: ["Копировать Markdown"] }],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(globalThis.$fetch).toHaveBeenCalledWith("/raw/ai/models.md");
});
