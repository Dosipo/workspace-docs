---
title: Excel + ИИ
description: Надстройка Excel для Windows — чат с моделью по данным таблицы, формула LLM() и обработка целого столбца одним запросом.
navigation: false
type: Overview
resource: /instrumenty/excel
tags: [excel, ai-integration]
generated: { by: claude/opus-5-5, at: "2026-12-01T18:23:12+03:00" }
status: stable
created: "30.10.2026"
updated: "01.12.2026"
created_by: { id: Mika/multica, name: Mika }
updated_by: { id: claude/opus-5-5, name: Claude Opus 5.5 }
contributors:
  - { id: Mika/multica, name: Mika }
  - { id: multica-agent/multica, name: multica-agent }
  - { id: human:dosipo, name: Даниил Осипов }
  - { id: claude/sonnet-4-6, name: Claude Sonnet 4.6 }
  - { id: claude/opus-5-5, name: Claude Opus 5.5 }
---

В Excel для Windows можно подключить собственную надстройку и работать с ИИ, не выходя из таблицы:

- окно чата отвечает на вопросы по выделенным ячейкам, листу или книге и пишет формулы;
- формула `=LLM("запрос"; A2)` возвращает ответ модели в ячейку;
- пакетная обработка отправляет запрос по каждой ячейке столбца и пишет ответы рядом.

Как собрать, подключить и настроить надстройку — [Надстройка для Excel](/instrumenty/excel/nadstroyka).
