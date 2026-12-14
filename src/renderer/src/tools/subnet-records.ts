import { subnetScanSize, type SubnetEntry } from '../../../shared/subnet-scan'

export type FixedAddresses = Record<string, string>
export type ScanSnapshot = { at: number; statuses: string }
export type AddressChange = 'newlyOccupied' | 'noLongerResponding'

const fixedKey = 'toolkit.subnet.fixed.v1'
const snapshotKey = (network: string) => `toolkit.subnet.last.v1.${network}`
const codes = { occupied: 'O', candidate: 'C', reserved: 'R', unknown: '?' } as const
const host = (ip: string) => Number(ip.slice(ip.lastIndexOf('.') + 1))

export function validFixedIp(ip: string): boolean {
  const parts = ip.split('.')
  return parts.length === 4 && parts.every((part) => /^(0|[1-9]\d{0,2})$/.test(part) && Number(part) < 256)
    && host(ip) > 0 && host(ip) < 255
}

export function readFixedAddresses(): FixedAddresses {
  const raw = localStorage.getItem(fixedKey)
  if (raw === null) return {}
  const parsed: unknown = JSON.parse(raw)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) ||
    !Object.entries(parsed).every(([ip, name]) => validFixedIp(ip) && typeof name === 'string' && name.trim())) {
    throw new Error('Invalid fixed address list')
  }
  return parsed as FixedAddresses
}

export function saveFixedAddresses(addresses: FixedAddresses): void {
  localStorage.setItem(fixedKey, JSON.stringify(addresses))
}

export function readSnapshot(network: string): ScanSnapshot | null {
  const raw = localStorage.getItem(snapshotKey(network))
  if (raw === null) return null
  const snapshot = JSON.parse(raw) as ScanSnapshot | null
  if (!snapshot || !Number.isFinite(new Date(snapshot.at).getTime()) || typeof snapshot.at !== 'number' ||
    typeof snapshot.statuses !== 'string' || snapshot.statuses.length !== subnetScanSize || /[^OCR?]/.test(snapshot.statuses)) return null
  return snapshot
}

export function saveSnapshot(network: string, entries: SubnetEntry[]): void {
  const statuses = Array<string>(subnetScanSize).fill('?')
  for (const entry of entries) statuses[host(entry.ip)] = codes[entry.status]
  localStorage.setItem(snapshotKey(network), JSON.stringify({ at: Date.now(), statuses: statuses.join('') }))
}

export function addressChange(entry: SubnetEntry, previous: ScanSnapshot | null): AddressChange | undefined {
  const before = previous?.statuses[host(entry.ip)]
  if (before === 'C' && entry.status === 'occupied') return 'newlyOccupied'
  if (before === 'O' && entry.status === 'candidate') return 'noLongerResponding'
}
