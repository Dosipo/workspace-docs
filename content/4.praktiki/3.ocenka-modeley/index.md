---
title: Оценка моделей
description: Как проверить модель перед внедрением — публичные бенчмарки для отбора, свой голденсет и тест на промпт-инъекции.
navigation: false
type: Overview
resource: /praktiki/ocenka-modeley
tags: [evaluation, benchmarks, golden-set, safety, prompt-injection]
generated: { by: Docs/claude-sonnet-5-5, at: "2026-11-05T15:00:00Z" }
status: stable
stale_after: "2027-02-05T00:00:00Z"
created: "05.11.2026"
updated: "01.12.2026"
created_by: { id: Docs/claude-sonnet-5-5, name: Docs }
updated_by: { id: claude/opus-5-5, name: Claude Opus 5.5 }
contributors:
  - { id: Docs/claude-sonnet-5-5, name: Docs }
  - { id: Analyst/multica, name: Analyst }
  - { id: kb-editor/claude-sonnet-5-5, name: Редактор базы знаний }
  - { id: claude/opus-5-5, name: Claude Opus 5.5 }
---

Раздел для тех, кто внедряет ИИ: подключает модель к процессу, собирает агента или сценарий n8n. Если вы просто работаете в чате, модель выбирайте по странице [Как выбрать модель](/modeli).

Публичные бенчмарки помогают отобрать кандидатов. Подходит ли модель под вашу задачу, показывает только проверка на ваших данных.

## Порядок проверки

1. Отберите 2–3 кандидата по публичным цифрам: [бенчмарки качества](/praktiki/ocenka-modeley/benchmarki-kachestva).
2. Прогоните кандидатов по своему набору проверок: [голденсеты](/praktiki/ocenka-modeley/goldensety).
3. Проверьте безопасность: [бенчмарки безопасности](/praktiki/ocenka-modeley/benchmarki-bezopasnosti), а если модель читает внешние данные — [проверка на промпт-инъекции](/praktiki/ocenka-modeley/prompt-inyekcii).
4. Сохраните результат рядом с версией набора.

## Что смотреть под задачу

| Задача | Публичные бенчмарки для отбора | Затем обязательно |
|---|---|---|
| Кодинг, агент в терминале | Terminal-Bench, SWE-bench, LiveCodeBench | свой голденсет на ваших репозиториях |
| Агент с инструментами | τ-bench, OSWorld | тест на промпт-инъекции |
| Длинные документы | RULER, LongBench | голденсет на ваших документах |
| Следование формату ответа | IFEval | проверка схемы JSON кодом |
| Чат-ассистент для людей | LMArena (предпочтения) | голденсет с рубрикой |
| Любой сценарий с внешними данными | AgentDojo, InjecAgent | [проверка на инъекции](/praktiki/ocenka-modeley/prompt-inyekcii) |

Результатов конкретных моделей в разделе нет: они быстро устаревают. Цифры Claude — на странице [Модели Claude](/modeli/claude), список доступных у нас моделей — на странице [Как выбрать модель](/modeli).
