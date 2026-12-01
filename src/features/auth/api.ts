import type { LoggedInUser } from './types'
import { apiUrl } from '../../api'

const LOGIN_URL = apiUrl('/technician/login/')
const REGISTER_URL = apiUrl('/technician/register/')

async function login(username: string, password: string): Promise<LoggedInUser> {
  const response = await fetch(LOGIN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) throw new Error(result?.detail ?? result?.message ?? `Unable to sign in (${response.status})`)
  sessionStorage.setItem('warehouseToken', result.token)
  return result.user as LoggedInUser
}

async function register(username: string, password: string, roleType: 'technician' | 'auditor'): Promise<void> {
  const response = await fetch(REGISTER_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, role_type: roleType }),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) throw new Error(result?.detail ?? result?.message ?? `Unable to create account (${response.status})`)
}

export { login, register }
