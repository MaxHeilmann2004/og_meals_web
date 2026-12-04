import { forwardAdminAction } from '../../utils/adminApi'

export default defineEventHandler((event) =>
  forwardAdminAction(event, { permission: 'og-meals:sync', method: 'POST', path: '/meals/sync-now' }))
