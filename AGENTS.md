# База знаний Ареал Девелопмент

Сайт wiki.multicaareal.ru на Nuxt 4 и Docus 5. Страницы лежат в `content/`, адрес страницы равен пути файла без числовых префиксов и `.md`.

Правила для авторов и агентов, которые пишут в базу:

- [docs/authoring.md](docs/authoring.md): frontmatter, заголовки, навигация, шаблон страницы.
- [docs/diataxis.md](docs/diataxis.md): четыре типа страниц Diátaxis, как выбрать тип и значение `type`, как улучшать страницы.
- [docs/visualizations.md](docs/visualizations.md): схемы, графики, карты и календарные планы блоками docus-viz.
- [docs/research.md](docs/research.md): как добавить в «Рынок и аналитика» дайджест, исследование, доклад или кейс.
- [docs/templates.md](docs/templates.md): как добавить шаблон документа и вести его версии.
- [docs/okf.md](docs/okf.md): Open Knowledge Format v0.3, поля frontmatter и экспорт бандла (`npm run okf:export`).

Каталог разделов и права доступа: `lib/spaces.ts`. Проверки перед коммитом: `npm test`, `npm run viz:check`.
