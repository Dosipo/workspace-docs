---
title: IT-платформа
description: Какой кластер Kubernetes держит GitLab, Harbor, ИИ-сервисы и n8n, в каких namespaces они работают и что ещё не подтверждено.
navigation: false
type: Overview
resource: /devops-arhitektura
tags: [devops, kubernetes, harbor, seaweedfs, postgresql, overview]
generated: { by: Docs/claude-sonnet-5-5, at: "2026-11-10T09:30:00Z" }
status: draft
sources:
  - resource: file:image.png
    title: Схема кластера (вложение AREA-208)
    author: Лев Ткач, DevOps
created: "10.11.2026"
updated: "01.12.2026"
created_by: { id: Docs/claude-sonnet-5-5, name: Docs }
updated_by: { id: claude/opus-5-5, name: Claude Opus 5.5 }
contributors:
  - { id: Docs/claude-sonnet-5-5, name: Docs }
  - { id: claude/opus-5-5, name: Claude Opus 5.5 }
---

Внутренние сервисы компании работают в одном кластере Kubernetes с внутренней сетью `10.99.217.0/24`. Снаружи к кластеру идёт соединение по TCP/8443 к Harbor API. Раздел описан по одной схеме кластера от Льва Ткача (DevOps); всё, чего на схеме нет, помечено «не указано».

## Где что работает

| Что ищете | Компонент | Namespace |
|---|---|---|
| Git-репозитории | GitLab (gitlab.geotech.in) | `gitlab` |
| Реестр образов контейнеров | [Harbor](/devops-arhitektura/harbor) | `harbor` |
| Чат, шлюз к моделям, трассировка запросов | OpenWebUI, LiteLLM, Langfuse | `ai-box` |
| Агенты и MCP | Product API, Deep Agents, MCP Gateway | `ai-core` |
| Автоматизация | n8n | `n8n` |
| Вход по учётной записи | Keycloak, dex | `keycloak`, `dex` |
| Логи и метрики | Grafana, Loki, VictoriaMetrics, Prometheus | `grafana-logs` |
| Развёртывание | Argo CD | `argocd` |

Все 18 namespaces и их компоненты — на странице [Кластер и namespaces](/devops-arhitektura/klaster).

## Связи на схеме

```graph
title: Связи стека
ext [external] Внешний вход
harbor [service] Harbor
gitlab [service] GitLab
seaweed [store] SeaweedFS
  | Нет на схеме.
pg [store] PostgreSQL
  | Нет на схеме.
ext -> harbor : TCP/8443
harbor -> gitlab
```

SeaweedFS и PostgreSQL входят в стек, но на схеме их нет: где они развёрнуты и с чем связаны, не указано.

## Страницы раздела

| Страница | Что на ней |
|---|---|
| [Кластер и namespaces](/devops-arhitektura/klaster) | диаграмма и полный список namespaces с компонентами |
| [Kubernetes](/devops-arhitektura/kubernetes) | адресация, control plane, что не указано |
| [Harbor](/devops-arhitektura/harbor) | реестр образов, порт, связь с GitLab |
| [SeaweedFS](/devops-arhitektura/seaweedfs) | хранилище: известна только роль |
| [PostgreSQL](/devops-arhitektura/postgresql) | база данных: известна только роль |
