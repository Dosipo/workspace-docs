export default defineAppConfig({
  // AREA-145: right-hand table of contents title (Docus toc.title)
  // AREA-180 (GitHub #38): links to corporate services — the single source.
  // Docus renders them under the right-hand TOC; components/AppSidebar.vue reads the same list
  // for the left sidebar (desktop) and the mobile menu.
  // Spaces catalog (Stripe/AWS-style Space Switcher).
  // Scalable to dozens of sections grouped by clusters.
  spaces: [
    // --- Cluster 1: IT и ИИ ---
    {
      id: 'ai',
      label: 'ИИ и агенты',
      cluster: 'IT и ИИ',
      description: 'Платформа, корпоративный ассистент, промпты, каталог моделей и регламенты',
      access: { class: 'internal', groups: ['all'] },
      paths: ['/nachalo-raboty', '/instrumenty', '/praktiki', '/spravochnik', '/komanda'],
      to: '/nachalo-raboty/introduction'
    },
    {
      id: 'devops',
      label: 'DevOps и кластер',
      cluster: 'IT и ИИ',
      description: 'Кластер Kubernetes, SeaweedFS, Harbor, PostgreSQL и сетевая инфраструктура',
      access: { class: 'internal', groups: ['it-platform', 'management'] },
      paths: ['/devops-arhitektura'],
      to: '/devops-arhitektura'
    },
    {
      id: 'vibe',
      label: 'Вайб-кодинг',
      cluster: 'IT и ИИ',
      description: 'Разработка с ИИ-агентами: VSCode, Claude Code, Git, SSH и терминал',
      access: { class: 'internal', groups: ['it-platform', 'engineering'] },
      paths: ['/instrumenty/vayb-koding'],
      to: '/instrumenty/vayb-koding'
    },
    {
      id: 'n8n',
      label: 'Автоматизация n8n',
      cluster: 'IT и ИИ',
      description: 'Сценарии интеграций, вебхуки, базы данных и фоновые процессы',
      access: { class: 'internal', groups: ['it-platform', 'management'] },
      paths: ['/instrumenty/n8n'],
      to: '/instrumenty/n8n'
    },

    // --- Cluster 2: Недра и производство ---
    {
      id: 'grr',
      label: 'Геологоразведка (ГРР)',
      cluster: 'Недра и производство',
      description: 'Стадии работ, колонковое бурение, документация керна, ТЭО кондиций и ГКЗ',
      access: { class: 'internal', groups: ['engineering', 'management'] },
      paths: ['/grr'],
      to: '/grr'
    },
    {
      id: 'dobycha',
      label: 'Проекты добычи и ГОК',
      cluster: 'Недра и производство',
      description: 'Стандарты управления проектами ГОК, стадийность Gates 0-5 и реестр активов',
      access: { class: 'restricted', groups: ['engineering', 'management'] },
      paths: ['/proekty-dobychi'],
      to: '/proekty-dobychi'
    },
    {
      id: 'survey',
      label: 'Маркшейдерия и БПЛА',
      cluster: 'Недра и производство',
      description: 'Аэрофотосъемка, лазерное сканирование, подсчет объемов выемки и насыпей',
      access: { class: 'internal', groups: ['engineering', 'management'] },
      paths: ['/proekty-dobychi/reestr-proektov'],
      to: '/proekty-dobychi/reestr-proektov'
    },
    {
      id: 'safety',
      label: 'Промбезопасность и ОТ',
      cluster: 'Недра и производство',
      description: 'Регламенты Ростехнадзора, наряды-допуски, СИЗ и производственный контроль',
      access: { class: 'internal', groups: ['all'] },
      paths: ['/spravochnik/faq'],
      to: '/spravochnik/faq'
    },

    // --- Cluster 3: Инжиниринг и стройка ---
    {
      id: 'design',
      label: 'Проектирование и ГГЭ',
      cluster: 'Инжиниринг и стройка',
      description: 'Стадия П по ПП РФ № 87, Главгосэкспертиза, технологические решения и ООС',
      access: { class: 'internal', groups: ['engineering', 'management'] },
      paths: ['/proekty-dobychi/etapy-stroitelstva'],
      to: '/proekty-dobychi/etapy-stroitelstva'
    },
    {
      id: 'smr',
      label: 'Строительный контроль',
      cluster: 'Инжиниринг и стройка',
      description: 'Управление подрядчиками, суточный мониторинг СМР, акты КС-2 и КС-3',
      access: { class: 'internal', groups: ['engineering', 'management'] },
      paths: ['/proekty-dobychi/gok-standart'],
      to: '/proekty-dobychi/gok-standart'
    },
    {
      id: 'estimates',
      label: 'Сметы и расценки',
      cluster: 'Инжиниринг и стройка',
      description: 'Единичные расценки, сметные нормативы, проверка достоверности стоимости',
      access: { class: 'restricted', groups: ['finance', 'management'] },
      paths: ['/instrumenty/excel'],
      to: '/instrumenty/excel'
    },
    {
      id: 'equipment',
      label: 'Горная техника и ТОиР',
      cluster: 'Инжиниринг и стройка',
      description: 'Дробильно-сортировочные комплексы, карьерные самосвалы и графики ТОиР',
      access: { class: 'internal', groups: ['engineering', 'management'] },
      paths: ['/instrumenty/ii-platforma'],
      to: '/instrumenty/ii-platforma'
    },

    // --- Cluster 4: Корпоративное и стандарты ---
    {
      id: 'norms',
      label: 'ГОСТ, СП и СТО',
      cluster: 'Корпоративное и стандарты',
      description: 'Единый реестр нормативно-технической документации, строительных ГОСТ и СП для ГРР',
      access: { class: 'open', groups: ['all'] },
      paths: ['/normativy'],
      to: '/normativy'
    },
    {
      id: 'contracts',
      label: 'Договоры и закупки',
      cluster: 'Корпоративное и стандарты',
      description: 'Типовые формы договоров подряда, поставки оборудования и соглашений NDA',
      access: { class: 'restricted', groups: ['legal', 'management'] },
      paths: ['/komanda/uslugi'],
      to: '/komanda/uslugi'
    },
    {
      id: 'hr',
      label: 'Кадры и онбординг',
      cluster: 'Корпоративное и стандарты',
      description: 'Организационная структура, должностные роли, адаптация и регламенты',
      access: { class: 'internal', groups: ['all'] },
      paths: ['/komanda/sostav'],
      to: '/komanda/sostav'
    },
    {
      id: 'research',
      label: 'Рынок и аналитика',
      cluster: 'Корпоративное и стандарты',
      description: 'Динамика цен на металлы, отраслевые обзоры и дайджесты рынков',
      access: { class: 'internal', groups: ['all'] },
      paths: ['/spravochnik/modeli'],
      to: '/spravochnik/modeli'
    }
  ],
  toc: {
    title: 'На этой странице',
    bottom: {
      title: 'Сервисы',
      links: [
        {
          icon: 'i-lucide-bot',
          label: 'Корпоративный ИИ-агент',
          to: 'https://chat.geotech.user.events/',
          target: '_blank',
          rel: 'noopener noreferrer'
        },
        {
          icon: 'i-lucide-users',
          label: 'Платформа амбассадоров',
          to: 'https://ambassadors.geotech.user.events',
          target: '_blank',
          rel: 'noopener noreferrer'
        }
      ]
    }
  },
  docus: {
    locale: 'ru',
    title: 'База знаний ИИ Ареал',
    description: 'Центральная база знаний по корпоративным ИИ-инструментам для команды и агентов',
    socials: {},
    github: {
      owner: 'Dosipo',
      repo: 'workspace-docs',
      branch: 'main',
      root: 'content',
      edit: true,
      contributors: false
    },
    aside: {
      level: 0,
      collapsed: false,
      exclude: []
    },
    main: {
      padded: true,
      fluid: false
    },
    header: {
      logo: false,
      showLinkIcon: true,
      exclude: [],
      fluid: false
    },
    footer: {
      credits: false,
      textLinks: [],
      iconLinks: [],
      fluid: false
    }
  },
  ui: {
    // OpenCode V2 neutral palette
    colors: {
      primary: 'neutral',
      neutral: 'neutral'
    },
    // Homepage (content/index.md) — compact, calm, left-aligned layout
    pageHero: {
      slots: {
        container: 'max-w-240 py-8 sm:py-10 gap-0 sm:gap-y-0',
        title: 'text-2xl sm:text-3xl tracking-tight font-medium text-highlighted',
        description: 'text-sm/relaxed text-muted max-w-2xl mt-2',
        footer: 'mt-4',
        links: 'gap-2.5'
      },
      variants: {
        orientation: {
          vertical: {
            wrapper: 'text-left',
            description: 'text-pretty',
            links: 'justify-start'
          }
        },
        title: {
          true: { description: 'mt-2' }
        }
      }
    },
    pageSection: {
      slots: {
        root: 'pb-6 last:pb-10',
        container: 'max-w-240 py-0 sm:py-0 lg:py-0 gap-2 sm:gap-2',
        title: 'text-xs sm:text-xs lg:text-xs font-medium text-muted',
        body: 'mt-2'
      },
      variants: {
        orientation: {
          vertical: { title: 'text-left' }
        }
      }
    },
    pageGrid: {
      base: 'gap-2 sm:gap-2'
    },
    pageCard: {
      slots: {
        container: 'p-3.5 sm:p-3.5 gap-y-0 rounded-lg',
        leading: 'mb-2',
        leadingIcon: 'size-4 text-muted',
        title: 'text-xs font-medium text-highlighted',
        description: 'text-xs/relaxed text-muted'
      }
    },
    // AREA-145: TOC typography/spacing; title icon is in components/DocsAsideRight.vue (#leading).
    // Active item stays monochrome (AREA-120): neutral color + neutral indicator.
    // AREA-147: left sidebar — pill for the active page, collapsible sub-folders with a chevron
    // (Docus hides linkTrailing by default because its sidebar is not collapsible).
    contentNavigation: {
      slots: {
        trigger: 'font-normal',
        linkTrailing: 'ms-auto inline-flex gap-1.5 items-center',
        linkTrailingIcon: 'size-4 text-dimmed'
      }
    },
    contentToc: {
      slots: {
        trigger: 'gap-2 lg:mb-2',
        title: 'text-highlighted',
        link: 'leading-5'
      },
      defaultVariants: {
        color: 'neutral',
        highlightColor: 'neutral'
      }
    },
    prose: {
      a: {
        // AREA-190: stronger underline in dark so links differ from body text without hover
        // wrap-anywhere: long URLs must not cause horizontal scroll on mobile (AREA-124)
        base: 'border-primary/30 dark:border-primary/50 wrap-anywhere'
      },
      code: {
        // inline code is inline-block: allow breaking long tokens so it fits 375 px (AREA-124)
        base: 'max-w-full wrap-anywhere'
      }
    }
  },
  header: {
    title: 'База знаний ИИ Ареал',
    logo: {
      light: '/logo-light.svg',
      dark: '/logo-dark.svg',
      alt: 'База знаний ИИ Ареал',
    },
  },
  assistant: {
    // Suggested questions shown in the empty chat (same set as components/content/AskKb.vue)
    faqQuestions: [
      'С чего начать новому сотруднику?',
      'Какую модель выбрать для работы с документами?',
      'Как подключить Claude Code в VSCode?',
      'Куда писать, если не могу войти на ИИ-платформу?'
    ],
    floatingInput: false,
    explainWithAi: true,
    shortcuts: {
      focusInput: 'meta_i'
    }
  }
})
