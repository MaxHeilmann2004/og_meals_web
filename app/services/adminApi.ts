import { apiUrl } from './apiClient'

// These go to this app's own server, which adds the signed-in admin's token.
export const adminApi = {
  deleteImage(imageHash: string) {
    return $fetch<{ success?: boolean; data?: { linkedMealsDeleted?: number } }>(
      `/api/admin/images/${encodeURIComponent(imageHash)}`,
      { method: 'DELETE' },
    )
  },

  syncMeals() {
    return $fetch<{ success?: boolean }>('/api/admin/sync', { method: 'POST' })
  },

  signOut() {
    return $fetch<{ success: boolean }>('/auth/logout', { method: 'POST' })
  },

  imageUrl(path: string) {
    return apiUrl(path)
  },
}
