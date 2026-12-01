
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import AdminUsersPage from '../features/admin/AdminUsersPage'
import AuditDashboard from '../features/audit/AuditDashboard'
import { login, register } from '../features/auth/api'
import type { LoggedInUser } from '../features/auth/types'
import { getWarehouseSnapshot, releaseLocation, removePalletRequest, reserveLocation } from '../features/warehouse/api'
import PalletDetailsModal from '../features/warehouse/components/PalletDetailsModal'
import PalletModal from '../features/warehouse/components/PalletModal'
import { findShortestRoute } from '../features/warehouse/pathfinding'
import type { PalletPayload } from '../features/warehouse/types'

type CellState = 'entry' | 'filled' | 'empty' | 'locked'

const GRID_SIZE = 5
const TOTAL_CELLS = GRID_SIZE * GRID_SIZE
const ENTRY_INDEX = 0
const SLOT_COUNT = TOTAL_CELLS - 1


const CELL_COLORS: Record<CellState, string> = {
  entry: 'bg-[#4472c4]',
  empty: 'bg-[#70ad47]',
  filled: 'bg-[#e5484d]',
  locked: 'bg-[#f5c542]',
}

const LEGEND: { state: CellState; label: string }[] = [
  { state: 'entry', label: 'Entry point' },
  { state: 'empty', label: 'Empty' },
  { state: 'locked', label: 'Locked' },
  { state: 'filled', label: 'Filled' },
]

const CELL_BASE =
  '@container relative flex aspect-square min-w-0 flex-col items-center justify-center gap-1.5 overflow-hidden rounded-md border border-black p-1.5 text-black transition duration-200'

const CELL_FOCUS =
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-black'

const INPUT_CLASS =
  'w-full rounded-lg border border-black bg-white px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-black/30 read-only:bg-gray-100 read-only:text-gray-600'

const getCellLabel = (index: number) => {
  const row = Math.floor(index / GRID_SIZE)
  const column = index % GRID_SIZE
  return `${String.fromCharCode(65 + column)}${row + 1}`
}

const getLocationIndex = (location: string) => {
  const row = Number(location.slice(1)) - 1
  const column = location.charCodeAt(0) - 65
  return row * GRID_SIZE + column
}

function PalletDashboard({
  canOperate,
}: {
  canOperate: boolean
}) {
  const [pallets, setPallets] = useState<Record<number, PalletPayload>>({})
  const [statuses, setStatuses] = useState<Record<number, number>>({})
  const [activeCell, setActiveCell] = useState<number | null>(null)
  const [selectedPalletCell, setSelectedPalletCell] = useState<number | null>(null)
  const [truckPosition, setTruckPosition] = useState<number | null>(null)
  const [highlightedRouteCells, setHighlightedRouteCells] = useState<ReadonlySet<number>>(new Set())
  const [isTruckMoving, setIsTruckMoving] = useState(false)
  const [requestError, setRequestError] = useState<string | null>(null)
  const [isReserving, setIsReserving] = useState(false)
  const truckTimer = useRef<number | null>(null)

  const filledCount = Object.values(statuses).filter((status) => status === 1).length
  const blockedCells = useMemo(
    () => new Set(
      Object.entries(statuses)
        .filter(([, status]) => status !== 0)
        .map(([index]) => Number(index)),
    ),
    [statuses],
  )
  const getTruckRoute = useCallback((destination: number) => {
    const blockedLocations = new Set(blockedCells)
    blockedLocations.delete(destination)
    const outbound = findShortestRoute(ENTRY_INDEX, destination, GRID_SIZE, blockedLocations)
    const returnTrip = findShortestRoute(destination, ENTRY_INDEX, GRID_SIZE, blockedLocations)
    if (!outbound || !returnTrip) return null
    return [...outbound, ...returnTrip.slice(1)]
  }, [blockedCells])

  const animateTruck = useCallback((truckRoute: number[], destination: number) => new Promise<void>((resolve) => {
    if (truckTimer.current !== null) window.clearTimeout(truckTimer.current)
    let step = 0
    setIsTruckMoving(true)
    setTruckPosition(truckRoute[0])
    setHighlightedRouteCells(new Set(truckRoute))

    const moveNext = () => {
      if (step >= truckRoute.length - 1) {
        setTruckPosition(truckRoute[truckRoute.length - 1])
        truckTimer.current = window.setTimeout(() => {
          setHighlightedRouteCells(new Set())
          setIsTruckMoving(false)
          truckTimer.current = null
          resolve()
        }, 1500)
        return
      }

      step += 1
      setTruckPosition(truckRoute[step])
      const loadingAtPallet = truckRoute[step] === destination && step < truckRoute.length - 1
      truckTimer.current = window.setTimeout(moveNext, loadingAtPallet ? 1000 : 450)
    }

    truckTimer.current = window.setTimeout(moveNext, 450)
  }), [])

  useEffect(() => () => {
    if (truckTimer.current !== null) window.clearTimeout(truckTimer.current)
  }, [])

  const closeModal = () => setActiveCell(null)

  const reserveCell = async (index: number) => {
    if (!canOperate || isReserving || isTruckMoving) return
    setTruckPosition(null)
    setHighlightedRouteCells(new Set())
    setRequestError(null)
    setIsReserving(true)
    const location = getCellLabel(index)

    try {
      await reserveLocation(location)
      setActiveCell(index)
      void fetchAllPallets()
    } catch (error) {
      await fetchAllPallets()
      setRequestError(error instanceof Error ? error.message : `Unable to reserve ${location}`)
    } finally {
      setIsReserving(false)
    }
  }

  const cancelReservation = async () => {
    const location = activeCell === null ? null : getCellLabel(activeCell)
    closeModal()
    if (!location) return

    try {
      await releaseLocation(location)
      void fetchAllPallets()
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : `Unable to release ${location}`)
      void fetchAllPallets()
    }
  }

  const fetchAllPallets = useCallback(async () => {
    try {
      const snapshot = await getWarehouseSnapshot()
      const updatedStatuses: Record<number, number> = {}
      const updatedPallets: Record<number, PalletPayload> = {}

      for (const location of snapshot) {
        const index = getLocationIndex(location.location)
        if (index <= ENTRY_INDEX || index >= TOTAL_CELLS) continue
        updatedStatuses[index] = location.status
        if (location.status === 1 && location.pallet) updatedPallets[index] = location.pallet
      }

      setStatuses(updatedStatuses)
      setPallets(updatedPallets)
      setRequestError(null)
      return true
    } catch (error) {
      console.error('Unable to refresh warehouse snapshot:', error)
      setRequestError(error instanceof Error ? error.message : 'Unable to refresh warehouse')
      return false
    }
  }, [])

  useEffect(() => {
    let timerId: number | undefined
    let isStopped = false
    let isRefreshing = false
    let pollDelay = 1000

    const poll = async () => {
      if (isStopped || isRefreshing) return
      if (document.visibilityState === 'hidden') {
        timerId = window.setTimeout(poll, 5000)
        return
      }

      isRefreshing = true
      try {
        const refreshed = await fetchAllPallets()
        pollDelay = refreshed ? 1000 : Math.min(pollDelay * 2, 15000)
      } finally {
        isRefreshing = false
        if (!isStopped) timerId = window.setTimeout(poll, pollDelay + Math.random() * 200)
      }
    }

    const refreshWhenVisible = () => {
      if (document.visibilityState !== 'visible') return
      if (timerId !== undefined) window.clearTimeout(timerId)
      if (!isRefreshing) void poll()
    }

    void poll()
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => {
      isStopped = true
      if (timerId !== undefined) window.clearTimeout(timerId)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [fetchAllPallets])

  const handlePalletCreated = (payload: PalletPayload) => {
    if (activeCell === null || activeCell === ENTRY_INDEX) return

    setPallets((current) => ({ ...current, [activeCell]: payload }))
    setStatuses((current) => ({ ...current, [activeCell]: 1 }))
    const truckRoute = getTruckRoute(activeCell)
    if (truckRoute) void animateTruck(truckRoute, activeCell)
    else setRequestError('Pallet was saved, but the truck has no clear route to this location.')
    closeModal()
  }

  const removePallet = async (index: number) => {
    if (index === ENTRY_INDEX || isTruckMoving) return

    const truckRoute = getTruckRoute(index)
    if (!truckRoute) throw new Error('The truck has no clear route to this pallet and back to A1.')

    try {
      await animateTruck(truckRoute, index)
      await removePalletRequest(getCellLabel(index))
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to remove pallet')
      fetchAllPallets()
      throw error
    }

    setPallets((current) => {
      const next = { ...current }
      delete next[index]
      return next
    })

    setStatuses((current) => ({ ...current, [index]: 0 }))
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-white p-4 text-black">
      <section className="flex w-full max-w-7xl flex-col gap-5 rounded-3xl border border-black bg-white p-4 sm:p-6 landscape:flex-row landscape:items-center landscape:gap-[clamp(1.5rem,4vw,3rem)]">
        <header className="flex flex-col gap-4 landscape:w-[clamp(11rem,28vw,18rem)] landscape:shrink-0">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight xl:text-3xl">
              Pallet storage
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              {filledCount} of {SLOT_COUNT} slots filled
            </p>
            {requestError && <p role="alert" className="mt-2 text-sm text-[#e5484d]">{requestError}</p>}
          </div>

          <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-gray-600 landscape:flex-col">
            {LEGEND.map(({ state, label }) => (
              <li key={state} className="flex items-center gap-2">
                <span
                  className={`size-3 rounded-sm border border-black ${CELL_COLORS[state]}`}
                />
                {label}
              </li>
            ))}
          </ul>
        </header>

        <div
          className="mx-auto grid aspect-square w-full max-w-[calc(100svh-6rem)] grid-cols-5 gap-1.5 md:gap-3 landscape:w-auto landscape:min-w-0 landscape:flex-1"
          role="group"
          aria-label="Storage grid"
        >
          {Array.from({ length: TOTAL_CELLS }, (_, index) => {
            const status = statuses[index] ?? 0
            const label = getCellLabel(index)
            const isRouteHighlighted = highlightedRouteCells.has(index)
            const truckDot = truckPosition === index && (
              <span role="img" aria-label="Truck" title="Truck" className="absolute bottom-2 right-2 z-10 size-3 rounded-full border-2 border-white bg-black shadow-md motion-safe:animate-pulse" />
            )

            const labelBadge = (
              <span className="absolute top-1.5 left-2 text-[11px] font-semibold text-black/70">
                {label}
              </span>
            )

            if (index === ENTRY_INDEX) {
              return (
                <div
                  key={index}
                  aria-label={`Cell ${label}: entry point`}
                  className={`${CELL_BASE} ${isRouteHighlighted ? 'bg-blue-500' : CELL_COLORS.entry} text-white`}
                >
                  <span className="absolute top-1.5 left-2 text-[11px] font-semibold text-white/90">
                    {label}
                  </span>
                  <span className="text-xs font-semibold sm:text-sm">Entry</span>
                  {truckDot}
                </div>
              )
            }

            // Status 0: Empty / Green
            if (status === 0) {
              if (!canOperate) {
                return (
                  <div key={index} aria-label={`Cell ${label}: empty`} className={`${CELL_BASE} ${CELL_COLORS.empty}`}>
                    {labelBadge}
                  </div>
                )
              }
              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => void reserveCell(index)}
                  disabled={isReserving || isTruckMoving}
                  aria-label={`Reserve ${label} to add a pallet`}
                  className={`${CELL_BASE} ${isRouteHighlighted ? 'bg-blue-500' : CELL_COLORS.empty} cursor-pointer hover:brightness-110 ${CELL_FOCUS}`}
                >
                  {labelBadge}
                  {truckDot}
                </button>
              )
            }

            // Status 2: Locked / Yellow
            if (status === 2) {
              return (
                <div
                  key={index}
                  aria-label={`Cell ${label}: locked`}
                  className={`${CELL_BASE} ${isRouteHighlighted ? 'bg-blue-500' : CELL_COLORS.locked}`}
                >
                  {labelBadge}
                  <span className="text-xs font-semibold sm:text-sm">Locked</span>
                  {truckDot}
                </div>
              )
            }

            // Status 1: Full / Red
            return (
              <button
                key={index}
                type="button"
                aria-label={`View pallet details for ${label}`}
                onClick={() => setSelectedPalletCell(index)}
                disabled={isTruckMoving}
                className={`${CELL_BASE} ${isRouteHighlighted ? 'bg-blue-500' : CELL_COLORS.filled} cursor-pointer hover:brightness-105 ${CELL_FOCUS}`}
              >
                {labelBadge}
                {truckDot}
              </button>
            )
          })}
        </div>
      </section>

      {canOperate && activeCell !== null && (
        <PalletModal
          key={activeCell}
          location={getCellLabel(activeCell)}
          onClose={cancelReservation}
          onCreated={handlePalletCreated}
        />
      )}
      {selectedPalletCell !== null && (
        <PalletDetailsModal
          location={getCellLabel(selectedPalletCell)}
          pallet={pallets[selectedPalletCell]}
          onClose={() => setSelectedPalletCell(null)}
          canRemove={canOperate}
          onRemove={canOperate ? () => removePallet(selectedPalletCell) : undefined}
        />
      )}
    </main>
  )
}

type AppRole = 'admin' | 'auditor' | 'technician' | null

const getUserRole = (user: LoggedInUser): AppRole => {
  const roles = [user.role_name, user.role_type].map((value) => value.trim().toLowerCase())
  if (roles.some((role) => role === 'admin' || role === 'administrator')) return 'admin'
  if (roles.some((role) => role === 'auditor' || role === 'audit')) return 'auditor'
  if (roles.some((role) => role === 'technician' || role === 'tech')) return 'technician'
  return null
}

const homeForRole = (role: AppRole) => role === 'admin'
  ? '/admin/users'
  : role === 'auditor'
    ? '/audit'
    : '/warehouse'

const isPathAllowed = (role: AppRole, path: string) => {
  if (role === 'admin') return ['/warehouse', '/audit', '/admin/users'].includes(path)
  if (role === 'auditor') return ['/warehouse', '/audit'].includes(path)
  return role === 'technician' && path === '/warehouse'
}

function App() {
  const [user, setUser] = useState<LoggedInUser | null>(null)
  const [currentPath, setCurrentPath] = useState(window.location.pathname)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isCreatingAccount, setIsCreatingAccount] = useState(false)
  const [newUserRole, setNewUserRole] = useState<'technician' | 'auditor'>('technician')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const syncPath = () => setCurrentPath(window.location.pathname)
    window.addEventListener('popstate', syncPath)
    return () => window.removeEventListener('popstate', syncPath)
  }, [])

  const role = user ? getUserRole(user) : null
  useEffect(() => {
    if (!user || !role) return
    const safeHome = homeForRole(role)
    if (!isPathAllowed(role, currentPath)) {
      window.history.replaceState({}, '', safeHome)
      setCurrentPath(safeHome)
    }
  }, [user, role, currentPath])

  const navigate = (path: string) => {
    window.history.pushState({}, '', path)
    setCurrentPath(path)
  }

  const logout = () => {
    sessionStorage.removeItem('warehouseToken')
    setUser(null)
    navigate('/login')
  }

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSuccess(null)
    setIsSubmitting(true)
    try {
      const loggedInUser = await login(username.trim(), password)
      const loggedInRole = getUserRole(loggedInUser)
      if (!loggedInRole) {
        sessionStorage.removeItem('warehouseToken')
        throw new Error('This account does not have an application role.')
      }
      setUser(loggedInUser)
      setPassword('')
      const destination = homeForRole(loggedInRole)
      window.history.replaceState({}, '', destination)
      setCurrentPath(destination)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSuccess(null)
    setIsSubmitting(true)
    try {
      await register(username.trim(), password, newUserRole)
      setPassword('')
      setIsCreatingAccount(false)
      setSuccess('Account created. Sign in with your name and password.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (user) {
    if (!role) return null

    return (
      <>
        <nav aria-label="Main navigation" className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-3 text-black sm:px-8">
          <div className="flex flex-wrap items-center gap-2">
            {role !== 'technician' && (
              <button type="button" onClick={() => navigate('/audit')} className="rounded-lg border border-black px-3 py-2 text-sm font-semibold hover:bg-gray-100">
                Audit dashboard
              </button>
            )}
            {role === 'admin' && (
              <button type="button" onClick={() => navigate('/admin/users')} className="rounded-lg border border-black px-3 py-2 text-sm font-semibold hover:bg-gray-100">
                Users and roles
              </button>
            )}
            {role !== 'technician' && (
              <button type="button" onClick={() => navigate('/warehouse')} className="rounded-lg border border-black px-3 py-2 text-sm font-semibold hover:bg-gray-100">
                Warehouse map
              </button>
            )}
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-gray-600">{user.username} · {role}</span>
            <button type="button" onClick={logout} className="rounded-lg border border-black px-3 py-2 font-semibold hover:bg-gray-100">Log out</button>
          </div>
        </nav>
        {currentPath === '/admin/users' && role === 'admin' ? (
          <AdminUsersPage />
        ) : currentPath === '/audit' && (role === 'admin' || role === 'auditor') ? (
          <AuditDashboard />
        ) : (
          <PalletDashboard canOperate={role === 'admin' || role === 'technician'} />
        )}
      </>
    )
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-white p-4 text-black">
      <form onSubmit={isCreatingAccount ? handleRegister : handleLogin} className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-black p-6">
        <div>
          <h1 className="text-2xl font-semibold">{isCreatingAccount ? 'Create account' : 'Sign in'}</h1>
          <p className="mt-1 text-sm text-gray-600">{isCreatingAccount ? 'Create a warehouse account to get started.' : 'Use your warehouse account.'}</p>
        </div>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {isCreatingAccount ? 'Name' : 'Name or User ID'}
          <input value={username} onChange={(event) => setUsername(event.target.value)} required autoComplete="username" className={INPUT_CLASS} />
        </label>
        {isCreatingAccount && (
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Role type
            <select value={newUserRole} onChange={(event) => setNewUserRole(event.target.value as 'technician' | 'auditor')} className={INPUT_CLASS}>
              <option value="technician">Technician</option>
              <option value="auditor">Auditor</option>
            </select>
          </label>
        )}
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Password
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={isCreatingAccount ? 8 : undefined} autoComplete={isCreatingAccount ? 'new-password' : 'current-password'} className={INPUT_CLASS} />
        </label>
        {error && <p role="alert" className="text-sm text-[#e5484d]">{error}</p>}
        {success && <p role="status" className="text-sm text-green-800">{success}</p>}
        <button type="submit" disabled={isSubmitting} className="rounded-lg border border-black bg-black px-5 py-3 font-semibold text-white hover:not-disabled:bg-neutral-800 disabled:opacity-50">
          {isSubmitting ? (isCreatingAccount ? 'Creating account...' : 'Signing in...') : (isCreatingAccount ? 'Create account' : 'Sign in')}
        </button>
        <button type="button" disabled={isSubmitting} onClick={() => { setIsCreatingAccount((current) => !current); setError(null); setSuccess(null) }} className="text-sm font-semibold underline underline-offset-4 disabled:opacity-50">
          {isCreatingAccount ? 'Already have an account? Sign in' : 'Create a new account'}
        </button>
      </form>
    </main>
  )
}

export default App
