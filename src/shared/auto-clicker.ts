export interface ClickSettings {
  intervalSeconds: number
  x: number
  y: number
}

export const defaultClickSettings: ClickSettings = { intervalSeconds: 30, x: 1275, y: 740 }
export const maxClickIntervalSeconds = 2_147_483
export const clickHistoryLimit = 10

export interface ClickRecord {
  id: number
  timestamp: number
  x: number
  y: number
}

export type ClickerState =
  | { status: 'loading' | 'starting' | 'stopping' }
  | { status: 'running'; phase: 'paused' }
  | { status: 'running'; phase: 'first' | 'repeat'; nextClickAt: number; resumed: boolean }
  | { status: 'idle'; message?: string }
  | { status: 'error'; message: string }

export const clockTime = new Intl.DateTimeFormat('zh-CN', {
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
})

export function runningDescription(state: Extract<ClickerState, { status: 'running' }>): string {
  if (state.phase === 'paused') return 'Ctrl 暂停中'
  if (state.resumed) return `已恢复，下一次点击在 ${clockTime.format(state.nextClickAt)} · 鼠标宽限期内`
  const phase = state.phase === 'first' ? '等待首次点击' : '点击运行中'
  return `${phase} · 下一次点击在 ${clockTime.format(state.nextClickAt)}`
}

export const firstReminderLead = 60_000
export const secondReminderLead = 30_000
export const dailyTimeFormat = /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/

export function dailyStartOn(day: Date, time: string): Date | null {
  if (!dailyTimeFormat.test(time)) return null
  const [h, m, s] = time.split(':').map(Number)
  const date = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m, s)
  return date.getHours() === h && date.getMinutes() === m && date.getSeconds() === s ? date : null
}

export function scheduleTimingError(runAt: number, now: number): string | undefined {
  if (runAt <= now) return '这个时间今天已经过去，请选一个更晚的时间。'
  if (runAt - now < firstReminderLead) return '请至少预留 1 分钟，以便发出两次提前提醒。'
}

export interface DailyClickSettings {
  time: string
  click: ClickSettings
}

export interface DailyClickState {
  lastResult?: string
  enabled: boolean
  settings: DailyClickSettings | null
  nextRunAt: number | null
  message?: string
}

export type DailyClickChange = { ok: true; state: DailyClickState } | { ok: false; message: string }

export interface ClickerApi {
  unlock(password: string): Promise<boolean>
  lock(): Promise<void>
  onLocked(listener: (running: boolean) => void): () => void
  getState(): Promise<ClickerState>
  getHistory(): Promise<ClickRecord[]>
  start(settings: ClickSettings): Promise<void>
  stop(): Promise<void>
  getSchedule(): Promise<DailyClickState>
  saveSchedule(settings: DailyClickSettings): Promise<DailyClickChange>
  disableSchedule(): Promise<DailyClickChange>
  onState(listener: (state: ClickerState) => void): () => void
  onClick(listener: (record: ClickRecord) => void): () => void
  onSchedule(listener: (state: DailyClickState) => void): () => void
}

export const clickerChannels = {
  unlock: 'auto-clicker:unlock',
  lock: 'auto-clicker:lock',
  locked: 'auto-clicker:locked',
  getState: 'auto-clicker:get-state',
  getHistory: 'auto-clicker:get-history',
  start: 'auto-clicker:start',
  stop: 'auto-clicker:stop',
  state: 'auto-clicker:state',
  clicked: 'auto-clicker:clicked',
  getSchedule: 'auto-clicker:get-schedule',
  saveSchedule: 'auto-clicker:save-schedule',
  disableSchedule: 'auto-clicker:disable-schedule',
  schedule: 'auto-clicker:schedule'
} as const

export function validateSettings(settings: ClickSettings): string | undefined {
  const { intervalSeconds, x, y } = settings
  if (!Number.isInteger(intervalSeconds) || intervalSeconds < 1 || intervalSeconds > maxClickIntervalSeconds) {
    return '点击间隔须为 1 至 2,147,483 秒之间的整数。'
  }

  if ([x, y].some((coordinate) => !Number.isInteger(coordinate) || coordinate < -2147483648 || coordinate > 2147483647)) {
    return '请填写整数格式的 X 和 Y 坐标。'
  }
}
