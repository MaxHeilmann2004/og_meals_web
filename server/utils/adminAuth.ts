import * as client from 'openid-client'
import { createError, getCookie, getRequestHeader, useSession } from 'h3'
import type { H3Event } from 'h3'

// Sign-in for the admin tools through the auth server (OpenID Connect, authorization code with PKCE).
// Tokens stay on this server's side: the browser only holds them in a sealed, HttpOnly cookie.

export const adminSessionCookieName = 'og-meals-admin'
export const adminLoginCookieName = 'og-meals-admin-login'
const sessionMaxAge = 60 * 60 * 24 * 30
const loginMaxAge = 60 * 10
/** How long a used refresh token still answers with its successor. */
const renewalReplayMs = 60_000

export interface AdminAuthConfig {
  issuer: string
  clientId: string
  clientSecret: string
  sessionSecret: string
  resource: string
  appUrl: string
}

export interface AdminSession {
  name: string
  permissions: string[]
  accessToken: string
  refreshToken: string
  /** Milliseconds since the epoch at which the access token stops working. */
  expiresAt: number
}

export interface AdminLogin {
  verifier: string
  state: string
}

/** Null until a client ID, client secret and a long enough session secret are configured. */
export const getAdminAuthConfig = (event: H3Event): AdminAuthConfig | null => {
  const { auth } = useRuntimeConfig(event)
  const config: AdminAuthConfig = {
    issuer: String(auth.issuer),
    clientId: String(auth.clientId),
    clientSecret: String(auth.clientSecret),
    sessionSecret: String(auth.sessionSecret),
    resource: String(auth.resource),
    appUrl: String(auth.appUrl),
  }
  if (!config.clientId || !config.clientSecret || config.sessionSecret.length < 32) return null
  return config
}

export const requireAdminAuthConfig = (event: H3Event) => {
  const config = getAdminAuthConfig(event)
  if (!config) throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  return config
}

let provider: Promise<client.Configuration> | undefined

export const getProvider = (config: AdminAuthConfig) => {
  if (!provider) {
    const issuer = new URL(config.issuer)
    // Plain HTTP only for an auth server on this machine.
    const local = issuer.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(issuer.hostname)
    provider = client.discovery(
      issuer,
      config.clientId,
      undefined,
      client.ClientSecretBasic(config.clientSecret),
      local ? { execute: [client.allowInsecureRequests] } : undefined,
    )
    provider.catch(() => {
      provider = undefined
    })
  }
  return provider
}

const adminCookie = <T extends object>(event: H3Event, config: AdminAuthConfig, name: string, maxAge: number) =>
  useSession<T>(event, {
    name,
    password: config.sessionSecret,
    maxAge,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.appUrl.startsWith('https://'),
      path: '/',
    },
  })

export const loginCookie = (event: H3Event, config: AdminAuthConfig) =>
  adminCookie<AdminLogin>(event, config, adminLoginCookieName, loginMaxAge)

export const sessionCookie = (event: H3Event, config: AdminAuthConfig) =>
  adminCookie<AdminSession>(event, config, adminSessionCookieName, sessionMaxAge)

export const toAdminSession = (
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
  name: string,
): AdminSession => {
  const claims = tokens.claims()
  if (!claims || !tokens.refresh_token) throw new Error('Incomplete token response')

  return {
    name,
    permissions: Array.isArray(claims.permissions)
      ? claims.permissions.filter((permission): permission is string => typeof permission === 'string')
      : [],
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresAt: Date.now() + (tokens.expiresIn() ?? 0) * 1000,
  }
}

// A refresh token works once, and the auth server signs the person out everywhere if it sees one twice.
// Requests arriving together, or still carrying the previous cookie, therefore share one renewal.
const renewals = new Map<string, Promise<AdminSession>>()

const renew = (config: AdminAuthConfig, { refreshToken, name }: { refreshToken: string, name: string }) => {
  let renewal = renewals.get(refreshToken)
  if (!renewal) {
    renewal = getProvider(config)
      .then((discovered) => client.refreshTokenGrant(discovered, refreshToken, { resource: config.resource }))
      .then((tokens) => toAdminSession(tokens, name))
    renewals.set(refreshToken, renewal)
    renewal.then(
      () => setTimeout(() => renewals.delete(refreshToken), renewalReplayMs).unref(),
      () => renewals.delete(refreshToken),
    )
  }
  return renewal
}

/** The signed-in admin, with a usable access token, or null. */
export const getAdminSession = async (event: H3Event, config: AdminAuthConfig): Promise<AdminSession | null> => {
  // Without this check every visitor would be handed an empty session cookie.
  if (!getCookie(event, adminSessionCookieName)) return null

  const cookie = await sessionCookie(event, config)
  const current = cookie.data as Partial<AdminSession>
  if (!current.accessToken || !current.refreshToken) return null
  if ((current.expiresAt ?? 0) - Date.now() > 30_000) return current as AdminSession

  try {
    const renewed = await renew(config, { refreshToken: current.refreshToken, name: current.name ?? '' })
    await cookie.update(renewed)
    return renewed
  } catch (error) {
    // Refused: access was taken away or the token is spent. Anything else may pass, so keep the cookie.
    if (error instanceof client.ResponseBodyError && error.error === 'invalid_grant') {
      await cookie.clear()
      return null
    }
    console.error('[auth] could not renew the sign-in:', error instanceof Error ? error.message : error)
    throw createError({ statusCode: 503, statusMessage: 'Der Anmeldeserver ist nicht erreichbar.' })
  }
}

export const signOutAdmin = async (event: H3Event, config: AdminAuthConfig) => {
  if (!getCookie(event, adminSessionCookieName)) return

  const cookie = await sessionCookie(event, config)
  const { refreshToken } = cookie.data as Partial<AdminSession>
  if (refreshToken) {
    try {
      // Revoke the newest token: presenting a used one would end the sign-ins on other devices too.
      const latest = (await renewals.get(refreshToken))?.refreshToken ?? refreshToken
      await client.tokenRevocation(await getProvider(config), latest, { token_type_hint: 'refresh_token' })
    } catch (error) {
      console.warn('[auth] could not revoke the token:', error instanceof Error ? error.message : error)
    }
  }
  await cookie.clear()
}

/** Refuses requests that other websites, including other subdomains, make with the admin's cookie. */
export const assertSameOrigin = (event: H3Event, config: AdminAuthConfig) => {
  if (getRequestHeader(event, 'origin') !== new URL(config.appUrl).origin) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }
}
