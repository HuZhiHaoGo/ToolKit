export const subnetScanSize = 256

export type SubnetEntry = {
  ip: string
  status: 'occupied' | 'candidate' | 'reserved' | 'unknown'
  detail: string
}

export type SubnetScanResult =
  | { status: 'done'; network: string; entries: SubnetEntry[] }
  | { status: 'cancelled' }
  | { status: 'error'; message: string }

export interface SubnetScanApi {
  start(range: string): Promise<SubnetScanResult>
  cancel(): Promise<void>
  onProgress(listener: (checked: number) => void): () => void
}

export const subnetScanChannels = {
  start: 'subnet-scan:start',
  cancel: 'subnet-scan:cancel',
  progress: 'subnet-scan:progress'
} as const

export function parseSubnet(input: unknown): { network: string; prefix: string } | null {
  if (typeof input !== 'string') return null
  const match = /^((?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2}))(?:\.\*|\.0\/24)$/.exec(input.trim())
  if (!match || match[1].split('.').some((part) => Number(part) > 255)) return null
  return { network: `${match[1]}.0`, prefix: `${match[1]}.` }
}
