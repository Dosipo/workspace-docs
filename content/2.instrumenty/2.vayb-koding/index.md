---
title: Вайб-кодинг
description: Как сотруднику без опыта программирования начать писать скрипты и программы с ИИ-агентом и что установить по порядку.
navigation: false
type: Overview
resource: /instrumenty/vayb-koding
tags: [vibe-coding, ai-coding, vscode, ide, getting-started]
generated: { by: claude/opus-5-5, at: "2026-12-01T18:42:56+03:00" }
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

Вайб-кодинг — работа с ИИ-агентом, при которой вы описываете задачу обычными словами, а агент пишет код, создаёт файлы и запускает команды на вашем компьютере. Знать программирование не нужно: ваша часть работы — поставить задачу и проверить результат. Раздел открыт всем сотрудникам.

Примеры задач: собрать несколько Excel-файлов в сводный отчёт, найти различия между версиями документа, переименовать и разложить файлы по папкам, сделать калькулятор или простую веб-страницу. Подробнее о подходе — на странице [что такое вайб-кодинг](/instrumenty/vayb-koding/chto-takoe).

## Что понадобится

- компьютер, на который можно установить программы;
- личный API-ключ для доступа к моделям, его выдаёт администратор ИИ-инструментов (контакты — в [частых вопросах](/faq)).

## С чего начать

1. Прочитайте, [что такое вайб-кодинг](/instrumenty/vayb-koding/chto-takoe) и для каких задач он подходит.
2. [Установите Visual Studio Code](/instrumenty/vayb-koding/vscode/ustanovka) — редактор, в котором работает агент.
3. [Создайте SSH-ключ](/instrumenty/vayb-koding/ssh-klyuch) — он нужен, чтобы хранить код на GitHub или GitLab без ввода пароля.
4. [Создайте репозиторий в Git](/instrumenty/vayb-koding/git/privatnyy-repozitoriy) — там будут храниться версии вашего проекта.
5. Подключите агента в редакторе: [Claude Code](/instrumenty/vayb-koding/vscode/claude-code) или [Kilo Code](/instrumenty/vayb-koding/vscode/kilo-code). Если вы предпочитаете терминал, вместо них подойдёт [OpenCode](/instrumenty/vayb-koding/opencode).
6. Прочитайте, [как ставить задачу агенту в IDE](/instrumenty/vayb-koding/ii-v-ide), и пройдите учебный пример [«Золотая жила»](/instrumenty/vayb-koding/igra-zolotaya-zhila).

Шаги 3 и 4 можно пропустить, если проект нужен только вам и хранится в одной папке на компьютере.

## Страницы раздела

| Страница | Что на ней |
|---|---|
| [Что такое вайб-кодинг](/instrumenty/vayb-koding/chto-takoe) | Как работает агент, какие задачи решает, ограничения |
| [VSCode](/instrumenty/vayb-koding/vscode) | Установка редактора, Claude Code, Kilo Code, правила и навыки для 1С |
| [OpenCode](/instrumenty/vayb-koding/opencode) | Агент в терминале, установка и подключение |
| [SSH-ключ для Git](/instrumenty/vayb-koding/ssh-klyuch) | Как создать ключ и добавить его в GitHub |
| [Git](/instrumenty/vayb-koding/git) | Приватный репозиторий и доступ для коллег |
| [Работа с ИИ в IDE](/instrumenty/vayb-koding/ii-v-ide) | Как подготовить папку проекта и поставить задачу агенту |
| [Игра «Золотая жила»](/instrumenty/vayb-koding/igra-zolotaya-zhila) | Учебный пример: браузерная игра за несколько промптов |
| [MCP Market](/instrumenty/vayb-koding/mcp-market) | Каталог MCP-серверов для подключения агента к внешним инструментам |
| [Vue Flow](/instrumenty/vayb-koding/vue-flow) | Библиотека графов для Vue 3, на которой построены схемы docus-viz |

::warning
Не передавайте агенту персональные и конфиденциальные данные, пароли, токены и реальные клиентские базы. Результат работы агента проверяете вы: агент ошибается.
::
