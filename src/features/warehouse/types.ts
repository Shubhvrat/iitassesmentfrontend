export interface PalletPayload {
  barcode: string
  item_name: string
  quantity: number
  location: string
}

export interface FormValues {
  barcode: string
  itemName: string
  quantity: string
}

export interface WarehouseLocationSnapshot {
  location: string
  status: number
  pallet: PalletPayload | null
}
