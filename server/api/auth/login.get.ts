import { defineEventHandler, getQuery, sendRedirect } from 'h3'

export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)
  const query = getQuery(event)
  const returnTo = typeof query.returnTo === 'string' ? query.returnTo : '/'

  const baseUrl = config.public?.keycloak?.url || config.keycloak?.issuer || ''
  const realm = config.public?.keycloak?.realm || config.keycloak?.realm || 'company'
  const clientId = config.public?.keycloak?.clientId || config.keycloak?.clientId || 'workspace-docs'

  if (!baseUrl) {
    // Keycloak not configured, redirect back to return URL
    return sendRedirect(event, returnTo)
  }

  const redirectUri = `${getRequestURL(event).origin}/api/auth/callback`
  const authUrl = `${baseUrl.replace(/\/+$/, '')}/realms/${realm}/protocol/openid-connect/auth?` +
    new URLSearchParams({
      client_id: clientId,
      response_type: 'code',
      scope: 'openid profile email groups',
      redirect_uri: redirectUri,
      state: encodeURIComponent(returnTo)
    }).toString()

  return sendRedirect(event, authUrl)
})
