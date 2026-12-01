import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { createUser, deleteUser, getRoles, getUsers, updateUser } from './api'
import type { ManagedUser, RoleOption } from './types'

const INPUT_CLASS = 'w-full rounded-lg border border-black bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-black/30'

function AdminUsersPage() {
  const [users, setUsers] = useState<ManagedUser[]>([])
  const [roles, setRoles] = useState<RoleOption[]>([])
  const [userId, setUserId] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [roleId, setRoleId] = useState('')
  const [resetPasswords, setResetPasswords] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const refresh = useCallback(async () => {
    setIsLoading(true)
    try {
      const [roleData, userData] = await Promise.all([getRoles(), getUsers()])
      setRoles(roleData)
      setUsers(userData)
      setRoleId((current) => current || roleData[0]?.role_id || '')
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load user administration')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSaving(true)
    setError(null)
    setMessage(null)
    try {
      await createUser({ user_id: userId.trim(), username: username.trim(), password, role_id: roleId })
      setUserId('')
      setUsername('')
      setPassword('')
      setMessage('User created.')
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create user')
    } finally {
      setIsSaving(false)
    }
  }

  const changeRole = async (user: ManagedUser, nextRoleId: string) => {
    try {
      const updated = await updateUser(user.user_id, { role_id: nextRoleId })
      setUsers((current) => current.map((item) => item.user_id === updated.user_id ? updated : item))
      setMessage(`Role updated for ${user.username}.`)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update role')
    }
  }

  const removeAccount = async (user: ManagedUser) => {
    if (!window.confirm(`Remove the account for ${user.username}?`)) return
    try {
      await deleteUser(user.user_id)
      setUsers((current) => current.filter((item) => item.user_id !== user.user_id))
      setMessage(`Account removed for ${user.username}.`)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove account')
    }
  }

  const resetPassword = async (user: ManagedUser) => {
    const nextPassword = resetPasswords[user.user_id] ?? ''
    if (!nextPassword) return
    try {
      await updateUser(user.user_id, { password: nextPassword })
      setResetPasswords((current) => ({ ...current, [user.user_id]: '' }))
      setMessage(`Password reset for ${user.username}.`)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password')
    }
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-6xl flex-col gap-6 p-4 text-black sm:p-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wider text-gray-500">Administration</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Users and roles</h1>
        <p className="mt-2 text-sm text-gray-600">Create accounts, assign roles, reset passwords, or remove accounts. RoleId determines permissions; Access_Status is 0 for technicians, 1 for auditors, and 2 for admins.</p>
      </header>

      <section className="rounded-2xl border border-black bg-white p-5">
        <h2 className="text-lg font-semibold">Create user</h2>
        <form onSubmit={handleCreate} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            User ID
            <input className={INPUT_CLASS} value={userId} onChange={(event) => setUserId(event.target.value)} required />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Username
            <input className={INPUT_CLASS} value={username} onChange={(event) => setUsername(event.target.value)} required autoComplete="off" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Temporary password
            <input className={INPUT_CLASS} type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} autoComplete="new-password" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Role
            <select className={INPUT_CLASS} value={roleId} onChange={(event) => setRoleId(event.target.value)} required>
              {roles.map((role) => <option key={role.role_id} value={role.role_id}>{role.role_name}</option>)}
            </select>
          </label>
          <button type="submit" disabled={isSaving || roles.length === 0} className="rounded-lg border border-black bg-black px-4 py-2.5 font-semibold text-white hover:bg-neutral-800 disabled:opacity-50 sm:col-span-2">
            {isSaving ? 'Creating...' : 'Create user'}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-black bg-white p-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">User accounts</h2>
          <button type="button" onClick={refresh} className="rounded-lg border border-black px-3 py-2 text-sm font-semibold hover:bg-gray-100">Refresh</button>
        </div>
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {message && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{message}</p>}
        {isLoading ? <p className="mt-4 text-sm text-gray-600">Loading users...</p> : users.length === 0 ? <p className="mt-4 text-sm text-gray-600">No user accounts found.</p> : (
          <ul className="mt-4 divide-y divide-gray-200">
            {users.map((user) => (
              <li key={user.user_id} className="grid gap-4 py-5 lg:grid-cols-[1fr_1fr_2fr_auto] lg:items-center">
                <div>
                  <p className="font-semibold">{user.username}</p>
                  <p className="text-xs text-gray-500">ID: {user.user_id}</p>
                </div>
                <label className="flex flex-col gap-1 text-xs font-medium text-gray-600">
                  Role
                  <select className={INPUT_CLASS} value={user.role_id} onChange={(event) => changeRole(user, event.target.value)}>
                    {roles.map((role) => <option key={role.role_id} value={role.role_id}>{role.role_name}</option>)}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs font-medium text-gray-600">
                  Reset password
                  <input className={INPUT_CLASS} type="password" minLength={8} autoComplete="new-password" value={resetPasswords[user.user_id] ?? ''} onChange={(event) => setResetPasswords((current) => ({ ...current, [user.user_id]: event.target.value }))} placeholder="Enter new password" />
                </label>
                <div className="flex gap-2 lg:flex-col">
                  <button type="button" onClick={() => resetPassword(user)} disabled={!resetPasswords[user.user_id]} className="rounded-lg border border-black px-3 py-2 text-sm font-semibold hover:bg-gray-100 disabled:opacity-40">Reset password</button>
                  <button type="button" onClick={() => removeAccount(user)} className="rounded-lg border border-red-700 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">
                    Remove account
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}

export default AdminUsersPage
