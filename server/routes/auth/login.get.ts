import * as client from 'openid-client'
import { sendRedirect, setResponseHeader } from 'h3'
import { getProvider, loginCookie, requireAdminAuthConfig } from '../../utils/adminAuth'

// Admins bookmark this address. Nothing on the site links to it.
export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const auth = requireAdminAuthConfig(event)
  const provider = await getProvider(auth)

  const verifier = client.randomPKCECodeVerifier()
  const state = client.randomState()
  const login = await loginCookie(event, auth)
  await login.update({ verifier, state })

  const url = client.buildAuthorizationUrl(provider, {
    redirect_uri: new URL('/auth/callback', auth.appUrl).href,
    scope: 'openid profile email offline_access',
    resource: auth.resource,
    state,
    code_challenge: await client.calculatePKCECodeChallenge(verifier),
    code_challenge_method: 'S256',
  })
  return sendRedirect(event, url.href, 302)
})
