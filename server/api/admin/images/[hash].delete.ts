import { createError, getRouterParam } from 'h3'
import { forwardAdminAction } from '../../../utils/adminApi'

export default defineEventHandler((event) => {
  const hash = getRouterParam(event, 'hash') ?? ''
  if (!/^[A-Za-z0-9_-]{1,200}$/.test(hash)) throw createError({ statusCode: 400, statusMessage: 'Invalid image hash.' })

  return forwardAdminAction(event, { permission: 'og-meals:delete-images', method: 'DELETE', path: `/img/admin/${hash}` })
})
