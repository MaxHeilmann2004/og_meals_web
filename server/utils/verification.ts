import { createError } from 'h3'
import type { H3Event } from 'h3'

export const verificationCookieName = 'og-meals-verification'

export interface BackendVerificationStatus {
  configured: boolean
  authenticated: boolean
}

const verificationUnavailable = () => createError({
  statusCode: 503,
  statusMessage: 'Der Zugriff konnte beim Backend nicht überprüft werden.',
})

export const getBackendVerificationStatus = async (event: H3Event, token?: string): Promise<BackendVerificationStatus> => {
  const config = useRuntimeConfig(event)
  let verificationUrl: URL
  try {
    verificationUrl = new URL('/verification', config.public.apiBaseUrl)
  } catch {
    throw verificationUnavailable()
  }

  let response: Response
  try {
    response = await fetch(verificationUrl, {
      cache: 'no-store',
      headers: {
        'cache-control': 'no-store',
        ...(token ? { 'x-verification-code': token } : {}),
      },
    })
  } catch {
    throw verificationUnavailable()
  }

  if (!response.ok) throw verificationUnavailable()

  let status: unknown
  try {
    status = await response.json()
  } catch {
    throw verificationUnavailable()
  }

  if (
    typeof status !== 'object'
    || status === null
    || !('configured' in status)
    || typeof status.configured !== 'boolean'
    || !('authenticated' in status)
    || typeof status.authenticated !== 'boolean'
  ) {
    throw verificationUnavailable()
  }

  return {
    configured: status.configured,
    authenticated: status.authenticated,
  }
}
