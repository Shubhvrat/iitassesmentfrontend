import { useState, type ChangeEvent, type FormEvent } from 'react'
import { createPallet } from '../api'
import type { FormValues, PalletPayload } from '../types'

const INITIAL_VALUES: FormValues = { barcode: '', itemName: '', quantity: '' }
const FIELDS: { name: keyof FormValues; label: string; type: 'text' | 'number' }[] = [
  { name: 'barcode', label: 'Barcode', type: 'text' },
  { name: 'itemName', label: 'Item name', type: 'text' },
  { name: 'quantity', label: 'Quantity', type: 'number' },
]
const INPUT_CLASS = 'w-full rounded-lg border border-black bg-white px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-black/30 read-only:bg-gray-100 read-only:text-gray-600'

interface PalletModalProps {
  location: string
  routeLocations: string[]
  routeSteps: number | null
  routeRequested: boolean
  onSubmitRequested: () => void
  onClose: () => void
  onCreated: (payload: PalletPayload) => void
}

function PalletModal({ location, routeLocations, routeSteps, routeRequested, onSubmitRequested, onClose, onCreated }: PalletModalProps) {
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleClose = () => {
    if (!isSubmitting) onClose()
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSubmitting(true)
    setError(null)
    onSubmitRequested()

    const payload: PalletPayload = {
      barcode: values.barcode.trim(),
      item_name: values.itemName.trim(),
      quantity: Number(values.quantity),
      location: location,
    }

    try {
      await createPallet(payload)
      onCreated(payload)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-10 grid place-items-center bg-black/40 p-4"
      onClick={handleClose}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="pallet-modal-title"
        onClick={(event) => event.stopPropagation()}
        onSubmit={handleSubmit}
        className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-black bg-white p-6 text-black shadow-xl"
      >
        <h2 id="pallet-modal-title" className="text-xl font-semibold tracking-tight">
          Add pallet to {location}
        </h2>

        {routeRequested && (routeSteps !== null ? (
          <div role="status" className="rounded-lg bg-sky-50 p-3 text-xs text-sky-950">
            <p className="font-semibold">Shortest round trip: {routeSteps} steps</p>
            <p className="mt-1 break-words">{routeLocations.join(' -> ')}</p>
          </div>
        ) : (
          <p role="status" className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">No clear round-trip path is available.</p>
        ))}

        {FIELDS.map(({ name, label, type }, index) => (
          <label key={name} className="flex flex-col gap-1.5 text-sm font-medium">
            {label}
            <input
              name={name}
              type={type}
              min={type === 'number' ? 1 : undefined}
              value={values[name]}
              onChange={handleChange}
              disabled={isSubmitting}
              required
              autoFocus={index === 0}
              className={INPUT_CLASS}
            />
          </label>
        ))}

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Location
          <input value={location} readOnly className={INPUT_CLASS} />
        </label>

        {error && (
          <p role="alert" className="text-sm text-[#e5484d]">
            {error}
          </p>
        )}

        <div className="mt-2 flex gap-3">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="flex-1 rounded-lg border border-black px-5 py-3 font-semibold transition hover:bg-gray-100 disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 rounded-lg border border-black bg-black px-5 py-3 font-semibold text-white transition hover:not-disabled:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isSubmitting ? 'Submitting...' : 'Submit'}
          </button>
        </div>
      </form>
    </div>
  )
}


export default PalletModal
