import { expandRoles, DEFAULT_SPACES_POLICY } from './auth'

export interface CorporateUser {
  id: string
  name: string
  email: string
  roleTitle: string
  department: string
  groups: string[]
  isAgent?: boolean
  status: 'active' | 'suspended'
}

export const SYNTHETIC_USERS: CorporateUser[] = [
  {
    id: 'dev-user',
    name: 'Даниил Осипов',
    email: 'daniil@company.local',
    roleTitle: 'Руководитель цифровых продуктов',
    department: 'Управление продуктами',
    groups: ['kb-admin', 'management', 'engineering', 'it-platform'],
    status: 'active'
  },
  {
    id: 'usr-01',
    name: 'Алексей Смирнов',
    email: 'a.smirnov@company.local',
    roleTitle: 'Ведущий DevOps-инженер',
    department: 'Инфраструктура и IT',
    groups: ['it-platform', 'engineering'],
    status: 'active'
  },
  {
    id: 'usr-02',
    name: 'Елена Васильева',
    email: 'e.vasilieva@company.local',
    roleTitle: 'Главный геолог проектов ГРР',
    department: 'Геология и запасы',
    groups: ['engineering', 'management'],
    status: 'active'
  },
  {
    id: 'usr-03',
    name: 'Михаил Ковалев',
    email: 'm.kovalev@company.local',
    roleTitle: 'Директор по строительству ГОК',
    department: 'Горные проекты',
    groups: ['management', 'engineering'],
    status: 'active'
  },
  {
    id: 'usr-04',
    name: 'Анна Морозова',
    email: 'a.morozova@company.local',
    roleTitle: 'Ведущий экономист-сметчик',
    department: 'Финансы и сметы',
    groups: ['finance'],
    status: 'active'
  },
  {
    id: 'usr-05',
    name: 'Сергей Новиков',
    email: 's.novikov@company.local',
    roleTitle: 'Руководитель юридической службы',
    department: 'Правовое обеспечение',
    groups: ['legal'],
    status: 'active'
  },
  {
    id: 'usr-06',
    name: 'Ольга Кузнецова',
    email: 'o.kuznetsova@company.local',
    roleTitle: 'HR-бизнес-партнер',
    department: 'Кадры и онбординг',
    groups: ['hr'],
    status: 'active'
  },
  {
    id: 'usr-07',
    name: 'Дмитрий Попов',
    email: 'd.popov@company.local',
    roleTitle: 'Горный инженер-проектировщик',
    department: 'Горные проекты',
    groups: ['engineering'],
    status: 'active'
  },
  {
    id: 'usr-08',
    name: 'Иван Петров',
    email: 'i.petrov@company.local',
    roleTitle: 'Стажер геологической службы',
    department: 'Геология и запасы',
    groups: ['all'],
    status: 'active'
  },
  {
    id: 'agent-multica',
    name: 'Ассистент Multica',
    email: 'agent-multica@ai.local',
    roleTitle: 'Корпоративный ИИ-агент',
    department: 'ИИ-платформа',
    groups: ['engineering', 'it-platform'],
    isAgent: true,
    status: 'active'
  },
  {
    id: 'ext-auditor',
    name: 'Внешний консультант',
    email: 'auditor@partner.org',
    roleTitle: 'Внешний аудит отчетов ГКЗ',
    department: 'Внешний подрядчик',
    groups: ['guest'],
    status: 'active'
  }
]

/**
 * Check if a user has access to a space policy
 */
export function checkUserSpaceAccess(user: CorporateUser, spaceId: string): boolean {
  const space = DEFAULT_SPACES_POLICY.find(s => s.id === spaceId)
  if (!space) return false
  if (space.access?.class === 'open') return true

  const userExpanded = expandRoles(user.groups)
  if (userExpanded.has('kb-admin')) return true

  const requiredGroups = space.access?.groups || ['all']
  return requiredGroups.some(g => userExpanded.has(g))
}

/**
 * Compute full access map for each user
 */
export function getUserAccessSummary() {
  return SYNTHETIC_USERS.map(user => {
    const accessibleSpaces: string[] = []
    const deniedSpaces: string[] = []

    for (const space of DEFAULT_SPACES_POLICY) {
      if (checkUserSpaceAccess(user, space.id)) {
        accessibleSpaces.push(space.label)
      } else {
        deniedSpaces.push(space.label)
      }
    }

    return {
      user,
      accessibleCount: accessibleSpaces.length,
      deniedCount: deniedSpaces.length,
      accessibleSpaces,
      deniedSpaces
    }
  })
}
