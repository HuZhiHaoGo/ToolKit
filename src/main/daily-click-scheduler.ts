import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { validateSettings, type ClickSettings, type DailyClickChange, type DailyClickSettings, type DailyClickState } from '../shared/auto-clicker'

type SavedSchedule = {
  enabled: boolean
  settings: DailyClickSettings | null
  lastTriggeredDay: string | null
  triggeredTimes: string[]
}
type Plan = { runAt: number; day: string; next: number }

const format = /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/
const advanceNoticeMs = 60_000
const eventGraceMs = 2_000
const events = [
  { lead: advanceNoticeMs, message: '还有 1 分钟，准备去吃饭啦！' },
  { lead: 30_000, message: '还剩 30 秒，可以收个尾咯。' },
  { lead: 0, message: null }
] as const

function localDay(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function onLocalDay(day: Date, time: string): Date {
  const [hour, minute, second] = time.split(':').map(Number)
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute, second)
}

function matchesTime(date: Date, time: string): boolean {
  return [date.getHours(), date.getMinutes(), date.getSeconds()].map((part) => String(part).padStart(2, '0')).join(':') === time
}

function readSettings(value: unknown): DailyClickSettings | undefined {
  if (!value || typeof value !== 'object') return
  const input = value as Partial<DailyClickSettings>
  const time = typeof input.time === 'string' ? input.time.trim().replaceAll('：', ':') : ''
  if (!format.test(time) || !input.click || typeof input.click !== 'object' || validateSettings(input.click)) return
  const { intervalSeconds, x, y } = input.click
  return { time, click: { intervalSeconds, x, y } }
}

function planNext(now: number, time: string, lastDay: string | null): Plan {
  const day = new Date(now)
  day.setHours(12, 0, 0, 0)
  for (;;) {
    const candidate = onLocalDay(day, time)
    const runAt = candidate.getTime()
    const key = localDay(candidate)
    if (matchesTime(candidate, time) && runAt > now && key !== lastDay) {
      const next = events.findIndex((event) => runAt - event.lead >= now)
      return { runAt, day: key, next }
    }
    day.setDate(day.getDate() + 1)
  }
}

export class DailyClickScheduler {
  private saved: SavedSchedule = { enabled: false, settings: null, lastTriggeredDay: null, triggeredTimes: [] }
  private plan?: Plan
  private timer?: NodeJS.Timeout
  private message?: string

  constructor(
    private readonly file: string,
    private readonly onState: (state: DailyClickState) => void,
    private readonly onReminder: (message: string) => void,
    private readonly onStart: (settings: ClickSettings) => void,
    private readonly onStartFailure: (message: string) => void
  ) {}

  get state(): DailyClickState {
    return { enabled: this.saved.enabled, settings: this.saved.settings, nextRunAt: this.plan?.runAt ?? null, message: this.message }
  }

  open(): void {
    const now = Date.now()
    try {
      const data = JSON.parse(readFileSync(this.file, 'utf8')) as Partial<SavedSchedule> | null
      const settings = readSettings(data?.settings) ?? null
      const day = data?.lastTriggeredDay
      const lastTriggeredDay = typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null
      const today = new Date(now)
      let triggeredTimes: string[] = []
      if (Array.isArray(data?.triggeredTimes)) {
        triggeredTimes = data.triggeredTimes.filter((time) => typeof time === 'string' && format.test(time))
      } else if (settings && lastTriggeredDay === localDay(today) && onLocalDay(today, settings.time).getTime() <= now) {
        // Older settings recorded only the date. A future time may have been saved after the old run.
        triggeredTimes = [settings.time]
      }
      this.saved = {
        enabled: data?.enabled === true && settings !== null,
        settings,
        lastTriggeredDay,
        triggeredTimes
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') this.message = '无法读取已保存的定时设置，请重新设置。'
    }
    this.refresh(now)
  }

  enable(value: unknown): DailyClickChange {
    const settings = readSettings(value)
    if (!settings) return { ok: false, message: '请选择有效的启动时间，并检查点击参数。' }

    const now = Date.now()
    const today = onLocalDay(new Date(now), settings.time)
    if (!matchesTime(today, settings.time)) return { ok: false, message: '今天的本地时钟没有这个时刻，请选择其他时间。' }
    const until = today.getTime() - now
    if (until <= 0) return { ok: false, message: '这个时间今天已经过去，请选一个更晚的时间。' }
    if (until < advanceNoticeMs) return { ok: false, message: '请至少预留 1 分钟，以便发出两次提前提醒。' }
    return this.change({ ...this.saved, enabled: true, settings }, now)
  }

  disable(): DailyClickChange {
    return this.change({ ...this.saved, enabled: false }, Date.now())
  }

  close(): void {
    clearTimeout(this.timer)
    this.timer = undefined
    this.plan = undefined
  }

  private change(next: SavedSchedule, now: number): DailyClickChange {
    if (!this.write(next)) return { ok: false, message: '无法保存定时设置，请检查本地数据目录后重试。' }
    this.saved = next
    this.message = undefined
    this.refresh(now)
    return { ok: true, state: this.state }
  }

  private write(next: SavedSchedule): boolean {
    try {
      mkdirSync(dirname(this.file), { recursive: true })
      const temporary = `${this.file}.tmp`
      writeFileSync(temporary, JSON.stringify(next), 'utf8')
      renameSync(temporary, this.file)
      return true
    } catch (error) {
      console.error('Unable to save daily auto-click schedule:', error)
      return false
    }
  }

  private refresh(now: number): void {
    clearTimeout(this.timer)
    const settings = this.saved.enabled ? this.saved.settings : null
    const lastDayForTime = settings && this.saved.triggeredTimes.includes(settings.time) ? this.saved.lastTriggeredDay : null
    this.plan = settings ? planNext(now, settings.time, lastDayForTime) : undefined
    this.onState(this.state)
    this.wait(now)
  }

  private wait(now: number): void {
    if (!this.plan) return
    const deadline = this.plan.runAt - events[this.plan.next].lead
    this.timer = setTimeout(() => this.tick(), Math.max(1, Math.min(1000, deadline - now)))
  }

  private tick(): void {
    const plan = this.plan
    const settings = this.saved.settings
    if (!plan || !settings) return
    const now = Date.now()
    while (plan.next < events.length) {
      const event = events[plan.next]
      const deadline = plan.runAt - event.lead
      if (now < deadline) break
      plan.next++
      if (now - deadline > eventGraceMs) continue

      if (event.message !== null) {
        this.onReminder(event.message)
      } else {
        const previousTimes = this.saved.lastTriggeredDay === plan.day ? this.saved.triggeredTimes : []
        const committed = { ...this.saved, lastTriggeredDay: plan.day, triggeredTimes: [...previousTimes, settings.time] }
        if (this.write(committed)) {
          this.saved = committed
          this.onStart(settings.click)
        } else {
          this.message = '无法保存今日的触发记录，本次定时未启动。'
          this.onStartFailure(this.message)
        }
      }
    }

    if (plan.next === events.length) this.refresh(now)
    else this.wait(now)
  }
}
