---
title: Шаблоны документов
description: Типовые ТЗ, акты, отчёты и паспорта с версиями — как найти шаблон, заполнить его и добавить новый.
navigation: false
type: Overview
resource: /shablony
status: stable
created: "30.11.2026"
updated: "01.12.2026"
created_by: { id: human:dosipo, name: Даниил Осипов }
contributors:
  - { id: human:dosipo, name: Даниил Осипов }
  - { id: kb-editor/claude-sonnet-5-5, name: Редактор базы знаний }
  - { id: claude/opus-5-5, name: Claude Opus 5.5 }
tags: [templates, catalog, forms, documents, versioning]
generated: { by: claude/opus-5-5, at: "2026-12-01T18:23:12+03:00" }
updated_by: { id: claude/opus-5-5, name: Claude Opus 5.5 }
---

Каталог типовых документов компании. У каждого шаблона есть код, версия, история изменений и поля для заполнения.

::doc-template-catalog
::

## Шаблоны

| Код | Шаблон |
|---|---|
| ТЗ-ИИ-01 | [ТЗ на разработку ИИ-сервиса](/shablony/tz-na-razrabotku) |
| АКТ-ПР-02 | [Акт приёмки выполненных работ](/shablony/akt-priyomki-rabot) |
| ГРР-ОТЧ-03 | [Отчёт о полевых работах ГРР](/shablony/otchet-o-polevyh-rabotah) |
| ПАСП-АГ-04 | [Паспорт ИИ-агента](/shablony/pasport-ii-agenta) |

## Как заполнить шаблон

1. Найдите шаблон в каталоге выше или в боковом меню.
2. Нажмите **Скопировать разметку** в шапке шаблона или скопируйте нужный раздел вручную.
3. Если к шаблону приложен файл Word или Excel, скачайте его кнопкой в шапке.
4. Замените поля-плейсхолдеры значениями своего проекта.

## Версии и статусы

| Значение | Когда ставят |
|---|---|
| Мажорная версия (`2.0`) | изменилась структура, обязательные поля или юридические требования |
| Минорная версия (`1.1`) | уточнены формулировки, исправлены опечатки, добавлены подсказки |
| `stable` | действующий шаблон |
| `draft` | шаблон на согласовании |
| `deprecated` | шаблон выведен из обращения; в поле `superseded_by` — ссылка на замену |

## Как добавить шаблон

Создайте файл `.md` в папке `10.shablony/` или в профильном разделе (ГРР, IT, Управление) с такими метаданными:

```yaml
---
title: Название шаблона
description: Краткое назначение документа
type: Template
status: stable
template:
  id: tpl-unique-id
  code: КОД-01
  version: "1.0"
  category: "IT и разработка"
  purpose: "Для чего предназначен шаблон"
  effective_from: "2026-11-30"
  review_before: "2027-11-30"
  status: stable
  history:
    - version: "1.0"
      date: "2026-11-30"
      author: "human:ivanov"
      summary: "Первая утвержденная редакция"
---
```

Изменяемые поля в тексте шаблона размечайте компонентом:
`:doc-template-field{label="Название поля" hint="Подсказка" required}`
