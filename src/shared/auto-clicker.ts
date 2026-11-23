export interface ClickSettings {
  intervalSeconds: number
  x: number
  y: number
}

export const defaultClickSettings: ClickSettings = { intervalSeconds: 30, x: 1275, y: 740 }

export type ClickerState =
  | { status: 'loading' | 'starting' | 'running' }
  | { status: 'idle'; message?: string }
  | { status: 'error'; message: string }

export interface ClickerApi {
  getState(): Promise<ClickerState>
  start(settings: ClickSettings): Promise<void>
  onState(listener: (state: ClickerState) => void): () => void
}

export const clickerChannels = {
  getState: 'auto-clicker:get-state',
  start: 'auto-clicker:start',
  state: 'auto-clicker:state'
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
