import type { ManagedUser, RoleOption } from './types'
import { apiUrl } from '../../api'

const ADMIN_API = apiUrl('/api/admin')

const headers = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${sessionStorage.getItem('warehouseToken') ?? ''}`,
})

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { ...options, headers: { ...headers(), ...(options.headers as Record<string, string> | undefined) } })
  const result = await response.json().catch(() => null)
  if (!response.ok) throw new Error(result?.detail ?? result?.message ?? `Request failed (${response.status})`)
  return result as T
}

const getRoles = () => request<RoleOption[]>(`${ADMIN_API}/roles/`)
const getUsers = () => request<ManagedUser[]>(`${ADMIN_API}/users/`)

const createUser = (user: {
  user_id: string
  username: string
  password: string
  role_id: string
}) => request<ManagedUser>(`${ADMIN_API}/users/`, {
  method: 'POST',
  body: JSON.stringify(user),
})

const updateUser = (userId: string, update: Partial<Pick<ManagedUser, 'role_id'>> & { password?: string }) =>
  request<ManagedUser>(`${ADMIN_API}/users/${encodeURIComponent(userId)}/`, {
    method: 'PATCH',
    body: JSON.stringify(update),
  })

const deleteUser = (userId: string) => request<void>(`${ADMIN_API}/users/${encodeURIComponent(userId)}/`, {
  method: 'DELETE',
})

export { createUser, deleteUser, getRoles, getUsers, updateUser }
