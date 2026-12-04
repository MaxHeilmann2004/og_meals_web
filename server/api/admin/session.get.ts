import { setResponseHeader } from 'h3'
import { getAdminAuthConfig, getAdminSession } from '../../utils/adminAuth'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const auth = getAdminAuthConfig(event)
  const session = auth ? await getAdminSession(event, auth) : null

  return {
    signedIn: session !== null,
    name: session?.name ?? '',
    permissions: session?.permissions ?? [],
  }
})
