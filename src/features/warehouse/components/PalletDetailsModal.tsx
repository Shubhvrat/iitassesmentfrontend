import { useState } from 'react'
import type { PalletPayload } from '../types'

const INPUT_CLASS = 'w-full rounded-lg border border-black bg-white px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-black/30 read-only:bg-gray-100 read-only:text-gray-600'

interface PalletDetailsModalProps {
  location: string
  pallet?: PalletPayload
  onClose: () => void
  canRemove: boolean
  onRemove?: () => Promise<void>
}

function PalletDetailsModal({ location, pallet, onClose, canRemove, onRemove }: PalletDetailsModalProps) {
  const [isRemoving, setIsRemoving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleRemove = async () => {
    setIsRemoving(true)
    setError(null)
    try {
      if (!onRemove) return
      await onRemove()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove pallet')
    } finally {
      setIsRemoving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-20 grid place-items-center bg-black/40 p-4"
      onClick={() => { if (!isRemoving) onClose() }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="pallet-details-title"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => { event.preventDefault(); handleRemove() }}
        className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-black bg-white p-6 text-black shadow-xl"
      >
        <h2 id="pallet-details-title" className="text-xl font-semibold tracking-tight">
          Pallet details at {location}
        </h2>

        {[
          { label: 'Barcode', value: pallet?.barcode },
          { label: 'Item name', value: pallet?.item_name },
          { label: 'Quantity', value: pallet?.quantity },
          { label: 'Location', value: pallet?.location ?? location },
        ].map(({ label, value }) => (
          <label key={label} className="flex flex-col gap-1.5 text-sm font-medium">
            {label}
            <input value={value ?? 'Loading or unavailable'} readOnly className={INPUT_CLASS} />
          </label>
        ))}

        {error && <p role="alert" className="text-sm text-[#e5484d]">{error}</p>}

        <div className="mt-2 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isRemoving}
            className="flex-1 rounded-lg border border-black px-5 py-3 font-semibold transition hover:bg-gray-100 disabled:opacity-40"
          >
            {canRemove ? 'Cancel' : 'Close'}
          </button>
          {canRemove && (
            <button
              type="submit"
              disabled={isRemoving}
              className="flex-1 rounded-lg border border-black bg-black px-5 py-3 font-semibold text-white transition hover:not-disabled:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isRemoving ? 'Removing...' : 'Remove pallet'}
            </button>
          )}
        </div>
      </form>
    </div>
  )
}


export default PalletDetailsModal
