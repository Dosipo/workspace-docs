export interface SpaceRepoConfig {
  id: string
  label: string
  category: 'engineering' | 'platform' | 'normativy' | 'general'
  repoUrl: string
  branch: string
  mountPath: string
  accessClass: 'open' | 'internal' | 'restricted'
  requiredGroups: string[]
  description: string
}

export const SPACES_REGISTRY: SpaceRepoConfig[] = [
  {
    id: 'engineering',
    label: 'Горно-геологический блок (ГРР и ГОК)',
    category: 'engineering',
    repoUrl: 'git@gitlab.arealdev.ru:Dosipo/kb-engineering.git',
    branch: 'main',
    mountPath: 'content/7.grr',
    accessClass: 'restricted',
    requiredGroups: ['engineering', 'management'],
    description: 'Стадии ГРР, полевые работы, отчетность ГКЗ, стандарты ГОК и проекты добычи'
  },
  {
    id: 'platform',
    label: 'ИИ-платформа и DevOps-инфраструктура',
    category: 'platform',
    repoUrl: 'git@gitlab.arealdev.ru:Dosipo/kb-platform.git',
    branch: 'main',
    mountPath: 'content/2.instrumenty',
    accessClass: 'internal',
    requiredGroups: ['it-platform', 'engineering', 'management'],
    description: 'Регламенты работы с LLM, Multica, Claude, n8n, вайб-кодинг и K8s кластер'
  },
  {
    id: 'normativy',
    label: 'Нормативно-техническая база (ГОСТ и СП)',
    category: 'normativy',
    repoUrl: 'git@gitlab.arealdev.ru:Dosipo/kb-normativy.git',
    branch: 'main',
    mountPath: 'content/9.normativy',
    accessClass: 'open',
    requiredGroups: ['guest', 'all'],
    description: 'ГОСТ 12071, ГОСТ 25100, СП 47.13330, СП 446.1325800 и классификаторы грунтов'
  },
  {
    id: 'general',
    label: 'Общие регламенты, онбординг и команда',
    category: 'general',
    repoUrl: 'git@gitlab.arealdev.ru:Dosipo/kb-general.git',
    branch: 'main',
    mountPath: 'content/1.nachalo-raboty',
    accessClass: 'internal',
    requiredGroups: ['all'],
    description: 'Введение, онбординг сотрудников, справочники моделей и состав команд'
  }
]
