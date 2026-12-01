---
title: n8n
description: Что автоматизируют в корпоративном n8n, как туда войти и в каком порядке читать инструкции, доступы, справочник нод и демо.
navigation: false
type: Overview
resource: /instrumenty/n8n
tags: [n8n, automation, workflows]
generated: { by: claude/opus-5-5, at: "2026-12-01T18:23:12+03:00" }
status: stable
created: "02.11.2026"
updated: "01.12.2026"
created_by: { id: human:dosipo, name: Даниил Осипов }
updated_by: { id: claude/opus-5-5, name: Claude Opus 5.5 }
contributors:
  - { id: human:dosipo, name: Даниил Осипов }
  - { id: claude/opus-5-5, name: Claude Opus 5.5 }
  - { id: multica-agent/multica, name: multica-agent }
---

n8n — сервис автоматизации: вы собираете цепочку действий (workflow) из готовых блоков (нод) мышкой, и она выполняется по кнопке, по расписанию или по событию. Подходит для повторяющейся обработки: чат-бот с моделью, распознавание сканов из Nextcloud, загрузка данных в базу.

Корпоративный n8n: https://n8n.geotech.user.events/. Вход через корпоративную учётную запись (SSO).

## С чего начать

1. [Соберите первый workflow](/instrumenty/n8n/nachalo-raboty) — чат с моделью из трёх нод, импорт и экспорт workflow.
2. Посмотрите, какие [доступы и модели](/instrumenty/n8n/credentials) уже настроены: личные ключи не нужны.
3. Повторите демо: [Data table](/instrumenty/n8n/demo-data-table) и [OCR файлов из Nextcloud](/instrumenty/n8n/demo-ocr-nextcloud).

## Страницы раздела

| Страница | Что на ней |
|---|---|
| [Начало работы](/instrumenty/n8n/nachalo-raboty) | Как собрать workflow вручную, импортировать и экспортировать JSON |
| [Доступы (credentials)](/instrumenty/n8n/credentials) | Общие credentials, доступные модели, как запросить доступ |
| [Работа с PostgreSQL](/instrumenty/n8n/postgresql) | Загрузка данных и векторных embeddings в PostgreSQL |
| [Список нод](/instrumenty/n8n/spisok-nod) | Какие ноды разрешены в корпоративном n8n |
| [Демо: Data table](/instrumenty/n8n/demo-data-table) | Чтение и запись строк во встроенной таблице n8n |
| [Демо: OCR из Nextcloud](/instrumenty/n8n/demo-ocr-nextcloud) | Распознавание PDF и изображений из папки Nextcloud |
