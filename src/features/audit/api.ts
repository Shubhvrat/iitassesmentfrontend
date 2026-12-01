import type { AuditDashboardData } from './types'
import { apiUrl } from '../../api'

const AUDIT_DASHBOARD_URL = apiUrl('/api/audit/dashboard/')

async function getAuditDashboard(): Promise<AuditDashboardData> {
  const response = await fetch(AUDIT_DASHBOARD_URL, {
    headers: {
      Authorization: `Bearer ${sessionStorage.getItem('warehouseToken') ?? ''}`,
    },
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) throw new Error(result?.detail ?? result?.message ?? `Unable to load audit dashboard (${response.status})`)
  return result as AuditDashboardData
}

export { getAuditDashboard }
