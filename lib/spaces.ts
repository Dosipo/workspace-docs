export type AccessClass = 'open' | 'internal' | 'restricted'
export type SpaceStatus = 'active' | 'soon'

export interface SpaceAccess {
  class?: AccessClass
  groups?: string[]
}

export interface Space {
  id: string
  label: string
  cluster: string
  description: string
  status: SpaceStatus
  icon: string
  access: SpaceAccess
  paths: string[]
  to: string
  related?: string[]
}

export const CLUSTERS = [
  'ИИ и цифровые инструменты',
  'Недра и производство',
  'Инжиниринг и стройка',
  'Корпоративное и стандарты',
] as const

const soon = (
  id: string,
  space: Omit<Space, 'id' | 'status' | 'paths' | 'to'>,
): Space => ({
  id,
  status: 'soon',
  paths: [`/razdel/${id}`],
  to: `/razdel/${id}`,
  ...space,
})

export const SPACES: Space[] = [
  {
    id: 'ai',
    label: 'ИИ и агенты',
    cluster: 'ИИ и цифровые инструменты',
    description: 'ИИ-платформа, Multica, Claude, промпты, выбор моделей, справочники и FAQ',
    status: 'active',
    icon: 'i-lucide-sparkles',
    access: { class: 'internal', groups: ['all'] },
    paths: ['/nachalo-raboty', '/instrumenty', '/praktiki', '/spravochnik', '/faq', '/komanda'],
    to: '/nachalo-raboty/introduction',
  },
  {
    id: 'vibe',
    label: 'Вайб-кодинг',
    cluster: 'ИИ и цифровые инструменты',
    description: 'Разработка с ИИ-агентами: VSCode, Claude Code, OpenCode, Git, SSH',
    status: 'active',
    icon: 'i-lucide-code-2',
    access: { class: 'internal', groups: ['it-platform', 'engineering'] },
    paths: ['/instrumenty/vayb-koding'],
    to: '/instrumenty/vayb-koding',
  },
  {
    id: 'n8n',
    label: 'Автоматизация n8n',
    cluster: 'ИИ и цифровые инструменты',
    description: 'Сценарии интеграций, вебхуки, базы данных и фоновые процессы',
    status: 'active',
    icon: 'i-lucide-workflow',
    access: { class: 'internal', groups: ['it-platform', 'management'] },
    paths: ['/instrumenty/n8n'],
    to: '/instrumenty/n8n',
  },
  {
    id: 'devops',
    label: 'DevOps и кластер',
    cluster: 'ИИ и цифровые инструменты',
    description: 'Kubernetes, Harbor, SeaweedFS, PostgreSQL и устройство платформы',
    status: 'active',
    icon: 'i-lucide-server',
    access: { class: 'internal', groups: ['it-platform', 'management'] },
    paths: ['/devops-arhitektura'],
    to: '/devops-arhitektura',
  },
  {
    id: 'grr',
    label: 'Геологоразведка',
    cluster: 'Недра и производство',
    description: 'Стадии ГРР, полевые работы, документация керна, отчётность в ГКЗ',
    status: 'active',
    icon: 'i-lucide-compass',
    access: { class: 'internal', groups: ['engineering', 'management'] },
    paths: ['/grr'],
    to: '/grr',
  },
  {
    id: 'dobycha',
    label: 'Проекты добычи и ГОК',
    cluster: 'Недра и производство',
    description: 'Стандарт управления проектами ГОК, гейты 0–5, реестр проектов',
    status: 'active',
    icon: 'i-lucide-pickaxe',
    access: { class: 'restricted', groups: ['engineering', 'management'] },
    paths: ['/proekty-dobychi'],
    to: '/proekty-dobychi',
  },
  soon('survey', {
    label: 'Маркшейдерия и БПЛА',
    cluster: 'Недра и производство',
    description: 'Аэрофотосъёмка, лазерное сканирование, подсчёт объёмов',
    icon: 'i-lucide-scan-line',
    access: { class: 'internal', groups: ['engineering', 'management'] },
    related: ['/proekty-dobychi/reestr-proektov'],
  }),
  soon('safety', {
    label: 'Промбезопасность и ОТ',
    cluster: 'Недра и производство',
    description: 'Требования Ростехнадзора, наряды-допуски, СИЗ, производственный контроль',
    icon: 'i-lucide-hard-hat',
    access: { class: 'internal', groups: ['all'] },
  }),
  soon('design', {
    label: 'Проектирование и ГГЭ',
    cluster: 'Инжиниринг и стройка',
    description: 'Стадия П по ПП РФ № 87, Главгосэкспертиза, технологические решения',
    icon: 'i-lucide-drafting-compass',
    access: { class: 'internal', groups: ['engineering', 'management'] },
    related: ['/proekty-dobychi/etapy-stroitelstva'],
  }),
  soon('smr', {
    label: 'Строительный контроль',
    cluster: 'Инжиниринг и стройка',
    description: 'Подрядчики, ежедневный контроль СМР, акты КС-2 и КС-3',
    icon: 'i-lucide-clipboard-check',
    access: { class: 'internal', groups: ['engineering', 'management'] },
    related: ['/proekty-dobychi/gok-standart'],
  }),
  soon('estimates', {
    label: 'Сметы и расценки',
    cluster: 'Инжиниринг и стройка',
    description: 'Единичные расценки, сметные нормативы, проверка стоимости',
    icon: 'i-lucide-calculator',
    access: { class: 'restricted', groups: ['finance', 'management'] },
  }),
  soon('equipment', {
    label: 'Горная техника и ТОиР',
    cluster: 'Инжиниринг и стройка',
    description: 'Дробильно-сортировочные комплексы, карьерные самосвалы, графики ТОиР',
    icon: 'i-lucide-truck',
    access: { class: 'internal', groups: ['engineering', 'management'] },
  }),
  {
    id: 'norms',
    label: 'ГОСТ, СП и СТО',
    cluster: 'Корпоративное и стандарты',
    description: 'Реестр нормативных документов для изысканий и ГРР',
    status: 'active',
    icon: 'i-lucide-scale',
    access: { class: 'open', groups: ['all'] },
    paths: ['/normativy'],
    to: '/normativy',
  },
  soon('contracts', {
    label: 'Договоры и закупки',
    cluster: 'Корпоративное и стандарты',
    description: 'Типовые договоры подряда и поставки, соглашения NDA',
    icon: 'i-lucide-file-signature',
    access: { class: 'restricted', groups: ['legal', 'management'] },
  }),
  soon('hr', {
    label: 'Кадры и адаптация',
    cluster: 'Корпоративное и стандарты',
    description: 'Оргструктура, роли, адаптация новых сотрудников',
    icon: 'i-lucide-users',
    access: { class: 'internal', groups: ['all'] },
  }),
  soon('research', {
    label: 'Рынок и аналитика',
    cluster: 'Корпоративное и стандарты',
    description: 'Цены на металлы, отраслевые обзоры, дайджесты рынков',
    icon: 'i-lucide-line-chart',
    access: { class: 'internal', groups: ['all'] },
  }),
]

export const isWithin = (path: string, root: string) => path === root || path.startsWith(`${root}/`)

// The longest matching root wins, so a nested space takes priority over its parent.
export function matchSpace<T extends Pick<Space, 'paths'>>(path: string, spaces: T[]): T | undefined {
  let best: T | undefined
  let bestLength = -1
  for (const space of spaces) {
    for (const root of space.paths) {
      if (isWithin(path, root) && root.length > bestLength) {
        best = space
        bestLength = root.length
      }
    }
  }
  return best
}
