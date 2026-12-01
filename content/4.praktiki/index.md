---
title: Практики работы с ИИ
description: Как ставить задачу модели, тратить меньше токенов и проверять модели перед внедрением.
navigation: false
type: Overview
resource: /praktiki
tags: [best-practices, prompting, ai-usage]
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
  - { id: kb-editor/claude-sonnet-5-5, name: Редактор базы знаний }
---

Первые две страницы нужны всем, кто пишет запросы в чат ИИ-платформы, Excel или Multica. Оценка моделей нужна тем, кто внедряет ИИ: подключает модель к процессу, собирает агента или сценарий в n8n.

## Для всех

- [Как написать промпт](/praktiki/napisat-prompt) — из чего состоит запрос, шаблон и примеры.
- [Как улучшить ответы ИИ](/praktiki/uluchshit-otvety) — как не раздувать чат и не тратить лишние токены.

Какую модель взять под задачу — на странице [Как выбрать модель](/modeli).

## Для тех, кто внедряет ИИ

[Оценка моделей](/praktiki/ocenka-modeley) — как проверить модель на своих данных до запуска в работу:

- [Бенчмарки качества](/praktiki/ocenka-modeley/benchmarki-kachestva) — что меряют публичные тесты и как читать их цифры.
- [Бенчмарки безопасности](/praktiki/ocenka-modeley/benchmarki-bezopasnosti) — отказы на вредные запросы и ложные отказы.
- [Голденсеты](/praktiki/ocenka-modeley/goldensety) — свой набор проверок и прогон при смене модели.
- [Проверка на промпт-инъекции](/praktiki/ocenka-modeley/prompt-inyekcii) — как проверить агента, который читает внешние данные.
