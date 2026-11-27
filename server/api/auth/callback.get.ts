import { defineEventHandler, getQuery, setCookie, sendRedirect } from 'h3'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const query = getQuery(event)
  const code = query.code as string
  const state = query.state ? decodeURIComponent(query.state as string) : '/'

  const baseUrl = config.public?.keycloak?.url || config.keycloak?.issuer || ''
  const realm = config.public?.keycloak?.realm || config.keycloak?.realm || 'company'
  const clientId = config.public?.keycloak?.clientId || config.keycloak?.clientId || 'workspace-docs'
  const clientSecret = config.keycloak?.clientSecret || ''

  if (!code || !baseUrl) {
    return sendRedirect(event, state)
  }

  try {
    const redirectUri = `${getRequestURL(event).origin}/api/auth/callback`
    const tokenUrl = `${baseUrl.replace(/\/+$/, '')}/realms/${realm}/protocol/openid-connect/token`

    const params = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: clientId,
      redirect_uri: redirectUri
    })
    if (clientSecret) {
      params.append('client_secret', clientSecret)
    }

    const tokenRes = await $fetch<{ access_token: string, id_token: string }>(tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString()
    })

    if (tokenRes.access_token) {
      setCookie(event, 'kb_token', tokenRes.access_token, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/'
      })
    }
  } catch (err) {
    console.error('Keycloak token exchange error:', err)
  }

  return sendRedirect(event, state)
})
