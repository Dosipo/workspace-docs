import { fireEvent, render, screen } from "@testing-library/vue";
import { parse } from "yaml";
import { expect, test } from "vitest";
import ResearchFeedView from "~/components/ResearchFeedView.vue";
import { convertDigest, slugFor } from "~/scripts/research-import.mjs";
import type { ResearchItem } from "~/types/research-item";

const item = (p: Partial<ResearchItem> & Pick<ResearchItem, "path" | "title">): ResearchItem => ({
  description: "",
  type: "Digest",
  status: "stable",
  published: "",
  publisher: "",
  ...p,
});

const items = [
  item({ path: "/rynok/a", title: "Дайджест недели", published: "29.11.2026", status: "draft" }),
  item({ path: "/rynok/b", title: "Отчёт о добыче", type: "Research", published: "02.12.2026" }),
  item({ path: "/rynok/c", title: "Доклад на форуме", type: "Talk", published: "15.10.2026" }),
];

const titles = () => screen.queryAllByRole("link").map((l) => l.textContent?.trim());

test("lists materials newest first and filters by type", async () => {
  render(ResearchFeedView, { props: { items } });
  expect(titles()).toEqual(["Отчёт о добыче", "Дайджест недели", "Доклад на форуме"]);
  expect(screen.getByText("черновик")).toBeTruthy();

  await fireEvent.click(screen.getByRole("button", { name: "Доклад" }));
  expect(titles()).toEqual(["Доклад на форуме"]);

  await fireEvent.click(screen.getByRole("button", { name: "Все" }));
  expect(titles()).toHaveLength(3);
});

test("hides the type filter when all materials are of one type", () => {
  render(ResearchFeedView, { props: { items: [items[0]!] } });
  expect(screen.queryByRole("group", { name: "Тип материала" })).toBeNull();
});

const digest = `---
title: Технологии
kicker: Еженедельный дайджест
period: 23.11 – 29.11.2026
date: 01.12.2026
kpi:
  - { label: Новых решений, value: 3, delta: за неделю, note: AEC }
---

# Технологии: 23.11 – 29.11.2026

> **Главное за неделю**
> - **Сбер открыл веса GigaChat 4.** Для нас: кандидат на разбор.

## Ключевые события

- **GigaChat 4.** *Для нас:* разобрать. [Lenta.ru](https://lenta.ru/x), 26.11

\`\`\`chart
{"type": "bar", "title": "Цены", "unit": "$", "categories": ["A", "B"], "series": [{"name": "Вход", "values": [1.5, 2]}], "source": "TecAdmin"}
\`\`\`

## Источники и методика
- Пробелы есть.
`;

test("converts a Scout digest into a section page", () => {
  const page = convertDigest(digest, { stream: "tech", pdfName: "digest-tech.pdf", now: new Date("2026-12-02T09:00:00Z") });
  const fm = parse(page.match(/^---\n([\s\S]*?)\n---/)![1]!);
  expect(fm.type).toBe("Digest");
  expect(fm.status).toBe("draft");
  expect(fm.published).toBe("01.12.2026");
  expect(fm.sources.map((s: { resource: string }) => s.resource)).toEqual(["file:digest-tech.pdf", "https://lenta.ru/x"]);
  expect(fm.generated.by).toBe("scout-tech/multica");
  expect(page).toContain("## Кратко\n\n- Сбер открыл веса GigaChat 4.");
  expect(page).toContain("| Новых решений | 3 | за неделю | AEC |");
  expect(page).toContain("```chart\ntitle: Цены\ntype: bar\nunit: $\nПоказатель | Вход\nA | 1.5\nB | 2\n```");
  expect(page).toContain("## Источники и ограничения");
  expect(page).not.toContain("**");
  expect(page).not.toMatch(/^# /m);
  expect(slugFor("tech", fm.period)).toBe("nedelya-2026-11-29");
  expect(slugFor("month", "01.11 – 30.11.2026")).toBe("noyabr-2026");
});
