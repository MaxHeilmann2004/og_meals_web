import { setResponseHeader } from 'h3'
import { assertSameOrigin, requireAdminAuthConfig, signOutAdmin } from '../../utils/adminAuth'

// Signs out of OG Meals on this device. The sign-in at the auth server itself stays.
export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const auth = requireAdminAuthConfig(event)
  assertSameOrigin(event, auth)
  await signOutAdmin(event, auth)
  return { success: true }
})
