export interface ClickSettings {
  intervalSeconds: number
  x: number
  y: number
}

export const defaultClickSettings: ClickSettings = { intervalSeconds: 30, x: 1275, y: 740 }
export const clickHistoryLimit = 10

export interface ClickRecord {
  id: number
  timestamp: number
  x: number
  y: number
}

export type ClickerState =
  | { status: 'loading' | 'starting' | 'running' }
  | { status: 'idle'; message?: string }
  | { status: 'error'; message: string }

export interface DailyClickSettings {
  time: string
  click: ClickSettings
}

export interface DailyClickState {
  enabled: boolean
  settings: DailyClickSettings | null
  nextRunAt: number | null
  message?: string
}

export type DailyClickChange = { ok: true; state: DailyClickState } | { ok: false; message: string }

export interface ClickerApi {
  getState(): Promise<ClickerState>
  getHistory(): Promise<ClickRecord[]>
  start(settings: ClickSettings): Promise<void>
  getSchedule(): Promise<DailyClickState>
  saveSchedule(settings: DailyClickSettings): Promise<DailyClickChange>
  disableSchedule(): Promise<DailyClickChange>
  onState(listener: (state: ClickerState) => void): () => void
  onClick(listener: (record: ClickRecord) => void): () => void
  onSchedule(listener: (state: DailyClickState) => void): () => void
}

export const clickerChannels = {
  getState: 'auto-clicker:get-state',
  getHistory: 'auto-clicker:get-history',
  start: 'auto-clicker:start',
  state: 'auto-clicker:state',
  clicked: 'auto-clicker:clicked',
  getSchedule: 'auto-clicker:get-schedule',
  saveSchedule: 'auto-clicker:save-schedule',
  disableSchedule: 'auto-clicker:disable-schedule',
  schedule: 'auto-clicker:schedule'
} as const

export function validateSettings(settings: ClickSettings): string | undefined {
  const { intervalSeconds, x, y } = settings
  if (!Number.isInteger(intervalSeconds) || intervalSeconds < 1 || intervalSeconds > 2_147_483) {
    return '点击间隔须为 1 至 2,147,483 秒之间的整数。'
  }

  if ([x, y].some((coordinate) => !Number.isInteger(coordinate) || coordinate < -2147483648 || coordinate > 2147483647)) {
    return '请填写整数格式的 X 和 Y 坐标。'
  }
}
