export interface AuditPallet {
  pallet_number: number
  barcode: string
  item_name: string
  quantity: number
  location: string
}

export interface OccupancyDay {
  date: string
  occupied: number
  free: number
}

export interface AuditDashboardData {
  current: {
    total_locations: number
    occupied: number
    free: number
    locked: number
    occupancy_percent: number
  }
  occupancy_history: OccupancyDay[]
  pallets: AuditPallet[]
  daily_definition: string
  history_available: boolean
}
