import { SPACES } from './lib/spaces'

export default defineAppConfig({
  spaces: SPACES,
  repo: {
    label: 'GitLab',
    url: 'https://gitlab.arealdev.ru/Dosipo/areal-development-knowledgebase',
    branch: 'staging',
  },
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
    title: 'База знаний Ареал Девелопмент',
    description: 'Единая база знаний Ареал Девелопмент для сотрудников и ИИ-агентов',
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
    title: 'База знаний Ареал Девелопмент',
    logo: {
      light: '/logo-light.svg',
      dark: '/logo-dark.svg',
      alt: 'База знаний Ареал Девелопмент',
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
