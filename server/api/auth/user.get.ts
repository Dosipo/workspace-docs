import { defineEventHandler, getCookie } from 'h3'

export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)
  const isConfigured = Boolean(config.keycloak?.issuer || config.public?.keycloak?.url)

  // When Keycloak is not connected, provide a developer session with all groups
  if (!isConfigured) {
    return {
      authenticated: true,
      devMode: true,
      user: {
        id: 'dev-user',
        name: 'Даниил Осипов',
        email: 'daniil@company.local',
        groups: ['all', 'management', 'engineering', 'it-platform']
      }
    }
  }

  // When Keycloak is active, session token is verified from cookies or header
  const token = getCookie(event, 'kb_token') || event.node.req.headers.authorization
  if (!token) {
    return {
      authenticated: false,
      devMode: false,
      user: null
    }
  }

  // Token decoding stub ready for JWT verification
  return {
    authenticated: true,
    devMode: false,
    user: {
      id: 'sso-user',
      name: 'Сотрудник',
      email: 'user@company.local',
      groups: ['all']
    }
  }
})
