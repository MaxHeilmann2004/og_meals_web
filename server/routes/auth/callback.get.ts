import * as client from 'openid-client'
import { createError, getCookie, getRequestURL, sendRedirect, setResponseHeader } from 'h3'
import {
  adminLoginCookieName,
  getProvider,
  loginCookie,
  requireAdminAuthConfig,
  sessionCookie,
  toAdminSession,
} from '../../utils/adminAuth'

const failed = () => createError({
  statusCode: 401,
  statusMessage: 'Anmeldung fehlgeschlagen. Bitte erneut versuchen.',
})

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const auth = requireAdminAuthConfig(event)

  if (!getCookie(event, adminLoginCookieName)) throw failed()
  const login = await loginCookie(event, auth)
  const { verifier, state } = login.data
  await login.clear()
  if (!verifier || !state) throw failed()

  // Built from the configured address, not from what the request claims to be.
  const callbackUrl = new URL(`/auth/callback${getRequestURL(event).search}`, auth.appUrl)

  try {
    const provider = await getProvider(auth)
    const tokens = await client.authorizationCodeGrant(
      provider,
      callbackUrl,
      { pkceCodeVerifier: verifier, expectedState: state },
      { resource: auth.resource },
    )
    // The name is not part of the ID token. It is only shown, so a failure here does not stop the sign-in.
    const subject = tokens.claims()?.sub
    const user = subject
      ? await client.fetchUserInfo(provider, tokens.access_token, subject).catch(() => undefined)
      : undefined

    const session = await sessionCookie(event, auth)
    await session.update(toAdminSession(tokens, String(user?.name || user?.email || '')))
  } catch (error) {
    console.error('[auth] sign-in failed:', error instanceof Error ? error.message : error)
    throw failed()
  }

  return sendRedirect(event, '/', 302)
})
