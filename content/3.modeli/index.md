---
title: Как выбрать модель
description: Какую ИИ-модель взять под задачу, какие модели подключены на ИИ-платформе, в n8n, вайб-кодинге и Excel и что делать, если модель отключат.
navigation:
  title: Как выбрать
  icon: heroicons:adjustments-horizontal
type: Guide
resource: /modeli
tags: [models, model-selection, ai-platform, n8n, vibe-coding, excel, claude]
generated: { by: claude/opus-5-5, at: "2026-12-01T18:23:12+03:00" }
status: stable
stale_after: "2027-01-01T00:00:00Z"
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
  - { id: Docs/claude-sonnet-5-5, name: Docs }
  - { id: Analyst/multica, name: Analyst }
  - { id: kb-editor/claude-sonnet-5-5, name: Редактор базы знаний }
sources:
  - resource: file:claude-research.md
    title: "Фактура по Claude: линейка, бенчмарки, выбор модели (снимок 05.11.2026)"
  - resource: https://platform.claude.com/docs/en/models/overview
    title: "Anthropic: Models overview (снимок 01.12.2026)"
  - resource: https://platform.claude.com/docs/en/about-claude/model-deprecations
    title: "Anthropic: Model deprecations (снимок 01.12.2026)"
  - resource: https://www.anthropic.com/claude-sonnet-5-5
    title: "Anthropic: анонс Claude Sonnet 5.5"
---

Страница помогает выбрать модель из подключённых у нас. Имена моделей — как в списках ИИ-платформы, n8n и вайб-кодинга, данные на 01.12.2026. ID, цены и бенчмарки моделей Anthropic — на странице [Модели Claude](/modeli/claude).

## Правило выбора

1. Конфиденциальные данные обрабатывайте только локальной моделью `gti-local/Qwen3.8`, какой бы сложной ни была задача.
2. Остальные задачи начинайте на компактной модели.
3. Если ответ слабый или цена ошибки высока, повторите запрос на крупной модели.

| Задача | Модель | Где доступна |
|---|---|---|
| Резюме, черновик, перевод, перефразирование | `geotech/zai/glm-5.3-flash` или `geotech/gemini/gemini-3.5-flash-lite` | ИИ-платформа |
| Извлечь факты, классифицировать, отформатировать | `geotech/zai/glm-5.3-flash`, `geotech/openai/gpt-5.4-nano` | ИИ-платформа |
| Лучшее соотношение цены и качества | `geotech/zai/glm-5.3` | n8n |
| Многошаговое рассуждение, сложный анализ, финальная версия важного документа | `geotech/anthropic/claude-opus-5` | по запросу |
| Код и агенты в VSCode | Модели Claude через LiteLLM: `anthropic/claude-sonnet-5-5`, для сложных задач `anthropic/claude-opus-5-5` | вайб-кодинг |
| Конфиденциальные данные | `gti-local/Qwen3.8` | ИИ-платформа, вайб-кодинг |
| Генерация изображений | `geotech/gemini/gemini-3.1-flash-image` | ИИ-платформа |
| Распознать текст, расшифровать аудио, поискать в интернете | агент, например `deepagent/office-assistant`, см. [Агенты ИИ-платформы](/instrumenty/ii-platforma/agenty) | ИИ-платформа |
| Таблицы в Excel | Claude Sonnet, например `anthropic/claude-sonnet-5`; для массовой обработки строк — компактная модель | надстройка Excel |

Для Excel Anthropic указывает, что Sonnet 5.5 создаёт документы, слайды и таблицы ([анонс Sonnet 5.5](https://www.anthropic.com/claude-sonnet-5-5)). Sonnet 5.5 подключена у нас через LiteLLM как `anthropic/claude-sonnet-5-5`.

Если выбираете среди моделей Claude: Anthropic советует начинать с Opus 5.5 для большинства задач ([Models overview](https://platform.claude.com/docs/en/models/overview)). Sonnet 5.5 вдвое дешевле ($2 / $10 против $4 / $20 за 1M токенов), Haiku 5.5 — для классификации, извлечения и маршрутизации, Fable 5.2 — для тяжёлых рассуждений и долгой агентной работы. Цены и цифры — в [Моделях Claude](/modeli/claude).

## Какие модели где доступны

Рейтинг — Artificial Analysis Intelligence Index v4.3 (максимум 100 баллов, данные v4.3.2 от 22.10.2026). «—» — модель без текстового рейтинга: изображения, речь, эмбеддинги, OCR.

### ИИ-платформа

Набор по умолчанию в списке моделей чата. Агенты и специализированные модели выбирают в том же списке: см. [Агенты ИИ-платформы](/instrumenty/ii-platforma/agenty) и [Как создать специализированную модель](/instrumenty/ii-platforma/specializirovannaya-model).

| Модель | Рейтинг | Примечание |
|---|---|---|
| `geotech/zai/glm-5.3-flash` | 41.8 | |
| `geotech/gemini/gemini-3.7-flash` | 39.6 | |
| `gti-local/Qwen3.8` | 33.7 | локальная, для конфиденциальных данных |
| `geotech/gemini/gemini-3.5-flash-anon` | 33.6 | доступ по запросу на ai@geotech.in |
| `geotech/openai/gpt-5.4-mini` | 24.1 | |
| `geotech/gemini/gemini-3.5-flash-lite` | 22.2 | |
| `geotech/openai/gpt-5.4-nano` | 20.7 | |
| `geotech/gemini/gemini-3.1-flash-image` | — | генерация изображений |
| `ocr-experiment-a`, `ocr-experiment-b` | — | локальный OCR, доступ по запросу |

### n8n

| Категория | Модели и рейтинг |
|---|---|
| Крупные LLM | `geotech/zai/glm-5.3` (44.8), gpt-5.6-terra (42.1) |
| Gemini | gemini-3.7-flash (39.6), gemini-3.5-flash (33.6) |
| Claude | claude-sonnet-5 (38.2), claude-sonnet-4-6 (30.1) |
| OpenAI | gpt-5.4 (39.0), gpt-5.2 (30.4), gpt-4o (8.4) |
| Другие | grok-4-latest (22.5), Qwen3.6-27B (21.4) |
| Эмбеддинги | text-embedding-3-large, text-embedding-3-small |
| Синтез речи | tts-1, tts-1-hd |
| OCR | mistral-ocr-latest |

Кроме того, в n8n открыт доступ по маске к моделям `openai/*`, `xai/*`, `gemini/*`. Настройка нод — в [Начале работы с n8n](/instrumenty/n8n/nachalo-raboty).

### Вайб-кодинг

| Модель | Рейтинг | Примечание |
|---|---|---|
| `geotech/zai/glm-5.3-flash` | 41.8 | |
| `geotech/gemini/gemini-3.7-flash` | 39.6 | |
| `geotech/openai/gpt-5.6-luna` | 37.3 | |
| `gti-local/Qwen3.8` | 33.7 | локальная, для конфиденциальных данных |
| `geotech/gemini/gemini-3.5-flash` | 33.6 | |
| text-embedding (small, large) | — | эмбеддинги |

### Excel

Надстройка отправляет запросы через корпоративный прокси LiteLLM. Модель по умолчанию и список моделей задают в её настройках, ID модели — например, `anthropic/claude-sonnet-5`. См. [Надстройка Excel](/instrumenty/excel/nadstroyka).

### Цены

Цены нашей платформы на 10.11.2026, $ за 1M токенов.

| Модель | Вход | Выход |
|---|---|---|
| `geotech/zai/glm-5.3` | 1.40 | 4.40 |
| `geotech/zai/glm-5.3-flash` | 0.15 | 0.50 |
| `geotech/gemini/gemini-3.7-flash` | 0.75 | 3.75 |
| `geotech/anthropic/claude-sonnet-5` | 2.00 | 10.00 |
| `gti/claude-sonnet-4-6` | 3.00 | 15.00 |
| `gti/gemini-3.5-flash` | 1.50 | 9.00 |
| `geotech/openai/gpt-5.4-mini` | 0.75 | 4.50 |
| `gti/claude-opus-4-6` | 5.00 | 25.00 |
| `geotech/openai/gpt-5.4-nano` | 0.20 | 1.25 |
| `gti/gemini-3.1-pro-preview` | 2.00 | 12.00 |
| `geotech/gemini/gemini-3.5-flash-lite` | 0.30 | 2.50 |

Цены Claude совпадают с ценами Anthropic. Сколько токенов займёт текст: по нашей оценке без замера, одно русское слово — 2–2,5 токена. У моделей Claude 4.7 и новее токенизатор даёт примерно на 30% больше токенов на тот же текст ([Pricing](https://platform.claude.com/docs/en/about-claude/pricing)).

### Модели Claude, которые выводят

| Имя у нас | Статус у Anthropic на 01.12.2026 |
|---|---|
| `geotech/anthropic/claude-sonnet-4-5` | отключена 30.11.2026 в Claude API; на Amazon Bedrock ещё работает как устаревшая |
| `geotech/anthropic/claude-opus-4-5` | устарела с 23.11.2026, отключение 22.01.2027 |
| `geotech/anthropic/claude-haiku-4-5` | активна; дата «не ранее 15.10.2026» прошла, объявления о выводе нет |

Статусы остальных имён — в таблице [соответствия нашим именам](/modeli/claude#соответствие-нашим-именам), источник — [Model deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations).

## Если модель отключат

Цель: перевести сценарий на рабочую модель до даты отключения.

1. Найдите дату отключения в таблице [Модели Claude](/modeli/claude) или у администраторов платформы.
2. Выберите замену:
   - вместо `geotech/anthropic/claude-sonnet-4-5` — `geotech/anthropic/claude-sonnet-4-6`, `gti/claude-sonnet-4-6` или `geotech/anthropic/claude-sonnet-5`; Anthropic рекомендует `claude-sonnet-5-5`;
   - вместо `geotech/anthropic/claude-opus-4-5` — `geotech/anthropic/claude-opus-5` или `gti/claude-opus-4-6`; Anthropic рекомендует `claude-opus-5-5`;
   - для других вендоров — модель того же класса из таблиц выше.
3. Замените ID модели везде, где он прописан: в нодах n8n, в настройках надстройки Excel, в конфиге вайб-кодинга, в специализированных моделях ИИ-платформы.
4. Прогоните 5–10 типовых запросов на новой модели и сравните ответы со старыми. Как это сделать — в [Оценке моделей](/praktiki/ocenka-modeley).
5. Если нужной модели нет в списках, запросите доступ у администраторов платформы.

Результат: сценарий работает на модели со статусом «активна», ответы не хуже прежних.

<!-- okf:related:start -->
## Связанные материалы

- [Модели Claude](/modeli/claude) — ID, цены, статусы и бенчмарки моделей Anthropic.
- [Как улучшить ответы ИИ](/praktiki/uluchshit-otvety) — как не тратить дорогие модели на рутину.
- [Оценка моделей](/praktiki/ocenka-modeley) — как проверить модель на своих данных.
<!-- okf:related:end -->
