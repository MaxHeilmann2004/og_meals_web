import { createError, getCookie, setResponseHeader, setResponseStatus } from 'h3'
import type { H3Event } from 'h3'
import { assertSameOrigin, getAdminSession, requireAdminAuthConfig } from './adminAuth'
import { verificationCookieName } from './verification'

export type AdminPermission = 'og-meals:delete-images' | 'og-meals:sync'

/**
 * Passes one admin action on to the backend with the signed-in admin's access token.
 * The backend checks the token and its permissions itself.
 */
export const forwardAdminAction = async (
  event: H3Event,
  action: { permission: AdminPermission, method: 'POST' | 'DELETE', path: string },
) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const auth = requireAdminAuthConfig(event)
  assertSameOrigin(event, auth)

  const session = await getAdminSession(event, auth)
  if (!session) throw createError({ statusCode: 401, statusMessage: 'Bitte erneut anmelden.' })
  if (!session.permissions.includes(action.permission)) {
    throw createError({ statusCode: 403, statusMessage: 'Dafür fehlt die Berechtigung.' })
  }

  const verificationToken = getCookie(event, verificationCookieName)
  if (!verificationToken) throw createError({ statusCode: 401, statusMessage: 'Verifizierung erforderlich.' })

  const config = useRuntimeConfig(event)
  const response = await fetch(new URL(action.path, config.public.apiBaseUrl), {
    method: action.method,
    headers: {
      authorization: `Bearer ${session.accessToken}`,
      'x-verification-code': verificationToken,
    },
  })
  setResponseStatus(event, response.status)
  return await response.json().catch(() => ({}))
}
