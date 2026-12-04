import { computed } from 'vue'
import { adminApi } from '~/services/adminApi'

export interface AdminAccess {
  signedIn: boolean
  name: string
  permissions: string[]
}

const signedOut = (): AdminAccess => ({ signedIn: false, name: '', permissions: [] })

/** Who is signed in for the admin tools. Admins sign in at /auth/login. */
export const useAdminAccess = () => {
  // Only in the browser: a renewed sign-in has to reach the browser's cookie.
  const { data, refresh } = useFetch<AdminAccess>('/api/admin/session', {
    key: 'admin-session',
    server: false,
    lazy: true,
    default: signedOut,
  })

  const isAdmin = computed(() => data.value?.signedIn === true)
  const adminName = computed(() => data.value?.name ?? '')
  const canDeleteImages = computed(() => data.value?.permissions.includes('og-meals:delete-images') === true)
  const canSync = computed(() => data.value?.permissions.includes('og-meals:sync') === true)

  const signOut = async () => {
    await adminApi.signOut()
    await refresh()
  }

  return { isAdmin, adminName, canDeleteImages, canSync, refresh, signOut }
}
