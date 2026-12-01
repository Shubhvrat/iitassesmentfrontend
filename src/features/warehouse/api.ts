import type { PalletPayload } from './types'
import type { WarehouseLocationSnapshot } from './types'
import { apiUrl } from '../../api'

const CREATE_PALLET_URL = apiUrl('/technician/createPallet/')
const GET_PALLETS_URL = apiUrl('/technician/products')
const LOCATION_STATUS_URL = apiUrl('/technician/locationStatus')
const RESERVE_LOCATION_URL = apiUrl('/technician/reserveLocation/')
const RELEASE_LOCATION_URL = apiUrl('/technician/releaseLocation/')
const REMOVE_PALLET_URL = apiUrl('/technician/pallets')
const WAREHOUSE_SNAPSHOT_URL = apiUrl('/technician/warehouseSnapshot/')

const authHeaders = () => ({
  Authorization: `Bearer ${sessionStorage.getItem('warehouseToken') ?? ''}`,
})

async function createPallet(payload: PalletPayload): Promise<void> {
  const response = await fetch(CREATE_PALLET_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(payload),
  })
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`)
}

async function updateLocationReservation(url: string, location: string): Promise<void> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ location }),
  })
  if (!response.ok) {
    const result = await response.json().catch(() => null)
    throw new Error(result?.message ?? `Unable to update ${location}: ${response.status}`)
  }
}

const reserveLocation = (location: string) => updateLocationReservation(RESERVE_LOCATION_URL, location)
const releaseLocation = (location: string) => updateLocationReservation(RELEASE_LOCATION_URL, location)

async function removePalletRequest(location: string): Promise<void> {
  const response = await fetch(`${REMOVE_PALLET_URL}/${encodeURIComponent(location)}/`, {
    method: 'DELETE',
    headers: authHeaders(),
  })
  if (!response.ok) {
    const result = await response.json().catch(() => null)
    throw new Error(result?.message ?? `Unable to remove pallet from ${location}`)
  }
}

async function getPallet(location: string): Promise<PalletPayload[]> {
  const response = await fetch(
    `${GET_PALLETS_URL}?location=${encodeURIComponent(location)}`,
    { headers: authHeaders() },
  )
  if (!response.ok) throw new Error(`Failed to fetch pallets: ${response.status}`)

  const result = await response.json()
  if (Array.isArray(result)) return result
  if (Array.isArray(result.data)) return result.data
  if (result.data) return [result.data]
  return []
}

async function getLocationStatus(location: string): Promise<number> {
  const response = await fetch(
    `${LOCATION_STATUS_URL}?location=${encodeURIComponent(location)}`,
    { headers: authHeaders() },
  )
  if (!response.ok) throw new Error(`Failed to fetch status for ${location}: ${response.status}`)

  const result = await response.json()
  const status = typeof result === 'number'
    ? result
    : result.status ?? result.data?.status ?? result.data ?? result.location_status
  const parsedStatus = Number(status)
  if (![0, 1, 2].includes(parsedStatus)) throw new Error(`Invalid status returned for ${location}`)
  return parsedStatus
}

async function getWarehouseSnapshot(): Promise<WarehouseLocationSnapshot[]> {
  const response = await fetch(WAREHOUSE_SNAPSHOT_URL, {
    headers: { ...authHeaders(), 'Cache-Control': 'no-cache' },
    cache: 'no-store',
  })
  if (!response.ok) throw new Error(`Unable to refresh warehouse: ${response.status}`)
  const result = await response.json()
  if (!Array.isArray(result.locations)) throw new Error('Invalid warehouse snapshot returned')
  return result.locations
}

export { createPallet, getLocationStatus, getPallet, getWarehouseSnapshot, releaseLocation, removePalletRequest, reserveLocation }
