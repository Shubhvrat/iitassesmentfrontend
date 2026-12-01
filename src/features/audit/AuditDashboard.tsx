import { useCallback, useEffect, useState } from 'react'
import { getAuditDashboard } from './api'
import type { AuditDashboardData, OccupancyDay } from './types'

const numberFormat = new Intl.NumberFormat()
const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })

function AuditDashboard() {
  const [dashboard, setDashboard] = useState<AuditDashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      setDashboard(await getAuditDashboard())
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load audit dashboard')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    const intervalId = window.setInterval(() => void refresh(), 5000)
    return () => window.clearInterval(intervalId)
  }, [refresh])

  if (!dashboard && isLoading) {
    return <main className="mx-auto min-h-svh w-full max-w-7xl p-4 sm:p-8"><p className="text-sm text-gray-600">Loading audit dashboard...</p></main>
  }

  if (!dashboard) {
    return <main className="mx-auto min-h-svh w-full max-w-7xl p-4 sm:p-8"><p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error ?? 'Unable to load audit dashboard.'}</p></main>
  }

  const { current, occupancy_history: history } = dashboard
  const chartWidth = 760
  const chartHeight = 300
  const padding = { top: 24, right: 24, bottom: 48, left: 54 }
  const plotWidth = chartWidth - padding.left - padding.right
  const plotHeight = chartHeight - padding.top - padding.bottom
  const capacity = Math.max(current.total_locations, 1)
  const x = (index: number) => padding.left + (history.length <= 1 ? plotWidth / 2 : index * plotWidth / (history.length - 1))
  const y = (value: number) => padding.top + plotHeight - Math.min(value, capacity) / capacity * plotHeight
  const occupiedPoints = history.map((day, index) => `${x(index)},${y(day.occupied)}`).join(' ')
  const freePoints = history.map((day, index) => `${x(index)},${y(day.free)}`).join(' ')
  const gridLines = Array.from({ length: 5 }, (_, index) => {
    const value = Math.round(capacity * index / 4)
    return { value, y: y(value) }
  })

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-7xl flex-col gap-6 p-4 text-black sm:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-gray-500">Warehouse insights</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Audit dashboard</h1>
          <p className="mt-2 text-sm text-gray-600">Read-only view of current stock and seven-day storage capacity.</p>
        </div>
        <button type="button" onClick={() => void refresh()} className="rounded-lg border border-black px-4 py-2 text-sm font-semibold hover:bg-gray-100">Refresh now</button>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">Refresh failed: {error}</p>}

      <section aria-label="Current warehouse statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-2xl border border-black bg-white p-5">
          <p className="text-sm font-medium text-gray-600">Occupied</p>
          <p className="mt-2 text-3xl font-bold">{numberFormat.format(current.occupied)}</p>
          <p className="mt-1 text-xs text-gray-500">{current.occupancy_percent}% of storage</p>
        </article>
        <article className="rounded-2xl border border-black bg-white p-5">
          <p className="text-sm font-medium text-gray-600">Free</p>
          <p className="mt-2 text-3xl font-bold">{numberFormat.format(current.free)}</p>
          <p className="mt-1 text-xs text-gray-500">Available storage locations</p>
        </article>
        <article className="rounded-2xl border border-black bg-white p-5">
          <p className="text-sm font-medium text-gray-600">Locked</p>
          <p className="mt-2 text-3xl font-bold">{numberFormat.format(current.locked)}</p>
          <p className="mt-1 text-xs text-gray-500">Temporarily reserved locations</p>
        </article>
        <article className="rounded-2xl border border-black bg-white p-5">
          <p className="text-sm font-medium text-gray-600">Total storage</p>
          <p className="mt-2 text-3xl font-bold">{numberFormat.format(current.total_locations)}</p>
          <p className="mt-1 text-xs text-gray-500">Locations excluding transfer point A1</p>
        </article>
      </section>

      <section className="rounded-2xl border border-black bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Occupancy and free capacity</h2>
            <p className="mt-1 text-sm text-gray-600">Past seven calendar days</p>
          </div>
          <div className="flex gap-4 text-sm">
            <span className="flex items-center gap-2"><span className="size-3 rounded-full bg-[#e5484d]" />Occupied</span>
            <span className="flex items-center gap-2"><span className="size-3 rounded-full bg-[#4472c4]" />Free</span>
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          <svg className="min-w-[640px] w-full" viewBox={`0 0 ${chartWidth} ${chartHeight}`} role="img" aria-labelledby="occupancy-chart-title occupancy-chart-description">
            <title id="occupancy-chart-title">Seven-day warehouse occupancy</title>
            <desc id="occupancy-chart-description">Daily occupied and free storage location counts out of {current.total_locations} locations.</desc>
            {gridLines.map((line) => (
              <g key={line.value}>
                <line x1={padding.left} y1={line.y} x2={chartWidth - padding.right} y2={line.y} stroke="#e5e7eb" strokeWidth="1" />
                <text x={padding.left - 10} y={line.y + 4} textAnchor="end" fill="#6b7280" fontSize="12">{line.value}</text>
              </g>
            ))}
            <polyline points={occupiedPoints} fill="none" stroke="#e5484d" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
            <polyline points={freePoints} fill="none" stroke="#4472c4" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
            {history.map((day: OccupancyDay, index) => (
              <g key={day.date}>
                <circle cx={x(index)} cy={y(day.occupied)} r="5" fill="#e5484d"><title>{`${day.date}: ${day.occupied} occupied`}</title></circle>
                <circle cx={x(index)} cy={y(day.free)} r="5" fill="#4472c4"><title>{`${day.date}: ${day.free} free`}</title></circle>
                <text x={x(index)} y={chartHeight - 16} textAnchor="middle" fill="#6b7280" fontSize="12">{dateFormat.format(new Date(`${day.date}T00:00:00`))}</text>
              </g>
            ))}
          </svg>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-gray-500">{dashboard.daily_definition}</p>
        {!dashboard.history_available && (
          <p role="status" className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            No history records exist yet. Run <code>python manage.py seed_audit_history</code> once to add repeatable synthetic history for the chart.
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-black bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Pallet inventory</h2>
            <p className="mt-1 text-sm text-gray-600">{dashboard.pallets.length} pallet records across the warehouse</p>
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gray-300 text-xs uppercase tracking-wide text-gray-500">
                <th className="px-3 py-3 font-semibold">Location</th>
                <th className="px-3 py-3 font-semibold">Pallet #</th>
                <th className="px-3 py-3 font-semibold">Barcode</th>
                <th className="px-3 py-3 font-semibold">Item</th>
                <th className="px-3 py-3 text-right font-semibold">Quantity</th>
              </tr>
            </thead>
            <tbody>
              {dashboard.pallets.length ? dashboard.pallets.map((pallet) => (
                <tr key={pallet.pallet_number} className="border-b border-gray-100 last:border-0">
                  <td className="px-3 py-3 font-semibold">{pallet.location}</td>
                  <td className="px-3 py-3">{pallet.pallet_number}</td>
                  <td className="px-3 py-3">{pallet.barcode}</td>
                  <td className="px-3 py-3">{pallet.item_name}</td>
                  <td className="px-3 py-3 text-right">{numberFormat.format(pallet.quantity)}</td>
                </tr>
              )) : (
                <tr><td colSpan={5} className="px-3 py-8 text-center text-gray-500">No pallet records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}

export default AuditDashboard
