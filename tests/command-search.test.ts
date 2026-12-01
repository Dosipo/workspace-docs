import { describe, expect, it } from "vitest";
import { searchPages, searchSections, searchSpaces } from "~/lib/command-search";
import { currentNode, toNavNodes } from "~/lib/nav-tree";

const pages = [
  { path: "/grr/polevye-raboty", title: "Полевые работы", description: "Документирование керна" },
  { path: "/normativy/gost-12071", title: "ГОСТ 12071-2014", description: "Отбор образцов" },
];

describe("command search", () => {
  it("ranks title matches above description matches and ignores ё", () => {
    expect(searchPages("гост", pages).map((p) => p.to)).toEqual(["/normativy/gost-12071"]);
    expect(searchPages("керн", pages).map((p) => p.to)).toEqual(["/grr/polevye-raboty"]);
    expect(searchPages("полевые работы", pages)[0]?.label).toBe("Полевые работы");
    expect(searchPages("отбор образцов", pages)).toHaveLength(1);
  });

  it("finds headings inside pages not already found by title", () => {
    const sections = [
      { id: "/grr/polevye-raboty#kern", title: "Керн", titles: ["Полевые работы"], content: "Описание керна" },
      { id: "/grr/otchet#obem", title: "Объёмы", titles: ["Отчёт"], content: "Отбор керновых проб" },
      { id: "/grr/otchet", title: "Отчёт", titles: [], content: "керн" },
    ];
    const found = searchSections("керн", sections, new Set(["/grr/polevye-raboty"]));
    expect(found.map((s) => s.to)).toEqual(["/grr/otchet#obem"]);
    expect(found[0]?.label).toBe("Отчёт › Объёмы");
  });

  it("marks spaces that are not ready yet", () => {
    const spaces = [
      { id: "grr", label: "Геологоразведка", description: "ГРР", status: "active" as const, to: "/grr" },
      { id: "hr", label: "Кадры", description: "Адаптация", status: "soon" as const, to: "/razdel/hr" },
    ];
    expect(searchSpaces("", spaces)).toHaveLength(2);
    expect(searchSpaces("адаптац", spaces)).toEqual([
      { value: "space:hr", label: "Кадры", hint: "скоро", to: "/razdel/hr" },
    ]);
  });
});

describe("navigation tree", () => {
  const nav = [
    {
      title: "Онбординг",
      path: "/nachalo-raboty/onboarding",
      page: false as const,
      children: [
        { title: "Онбординг", path: "/nachalo-raboty/onboarding" },
        { title: "Первый день", path: "/nachalo-raboty/onboarding/day-1" },
      ],
    },
    { title: "Папка", path: "/x", page: false as const, children: [{ title: "Лист", path: "/x/leaf" }] },
    { title: "Скрытая", path: "/hidden", navigation: false },
  ];

  it("turns folder index pages into links and drops hidden pages", () => {
    const nodes = toNavNodes(nav);
    expect(nodes.map((n) => n.href)).toEqual(["/nachalo-raboty/onboarding", undefined]);
    expect(nodes[0]?.children?.map((n) => n.label)).toEqual(["Первый день"]);
    expect(nodes).toHaveLength(2);
  });

  it("selects the deepest node that contains the route", () => {
    const nodes = toNavNodes(nav);
    expect(currentNode("/nachalo-raboty/onboarding/day-1", nodes)).toBe("/nachalo-raboty/onboarding/day-1");
    expect(currentNode("/x/leaf/old-page", nodes)).toBe("/x/leaf");
    expect(currentNode("/other", nodes)).toBeNull();
  });
});
