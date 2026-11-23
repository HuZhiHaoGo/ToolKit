import { useEffect, useState, type FormEvent } from 'react'
import { defaultClickSettings, validateSettings, type ClickerState, type DailyClickChange, type DailyClickState } from '../../../shared/auto-clicker'
import { ClickHistory } from './ClickHistory'
import { FeatureGuide } from '../components/FeatureGuide'
import './auto-clicker.css'

const stateLabels = {
  loading: '正在初始化…',
  idle: '开始',
  starting: '正在启动…',
  running: '自动点击中',
  error: '无法启动'
}

const localTime = new Intl.DateTimeFormat('zh-CN', {
  month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
})

type Mode = 'immediate' | 'scheduled'

const timeSelectors = [
  { label: '小时', count: 24 },
  { label: '分钟', count: 60 },
  { label: '秒', count: 60 }
]

export function AutoClicker() {
  const [interval, setInterval] = useState(String(defaultClickSettings.intervalSeconds))
  const [x, setX] = useState(String(defaultClickSettings.x))
  const [y, setY] = useState(String(defaultClickSettings.y))
  const [state, setState] = useState<ClickerState>({ status: 'loading' })
  const [formError, setFormError] = useState<string>()
  const [mode, setMode] = useState<Mode>('immediate')
  const [time, setTime] = useState('::00')
  const [schedule, setSchedule] = useState<DailyClickState>()
  const [changingSchedule, setChangingSchedule] = useState(false)

  useEffect(() => {
    let active = true
    let receivedUpdate = false
    const unsubscribe = window.autoClicker.onState((next) => {
      receivedUpdate = true
      setState(next)
    })
    void window.autoClicker.getState().then((initial) => {
      if (active && !receivedUpdate) setState(initial)
    }).catch(() => {
      if (active && !receivedUpdate) setState({ status: 'error', message: '无法连接自动点击服务，请重新打开工具箱。' })
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  useEffect(() => {
    let active = true
    let receivedUpdate = false
    const unsubscribe = window.autoClicker.onSchedule((next) => {
      receivedUpdate = true
      setSchedule(next)
    })
    void window.autoClicker.getSchedule().then((initial) => {
      if (!active) return
      if (!receivedUpdate) setSchedule(initial)
      if (initial.enabled) setMode('scheduled')
      if (initial.settings) {
        setTime(initial.settings.time)
        setInterval(String(initial.settings.click.intervalSeconds))
        setX(String(initial.settings.click.x))
        setY(String(initial.settings.click.y))
      }
    }).catch(() => {
      if (!active || receivedUpdate) return
      setSchedule({ enabled: false, settings: null, nextRunAt: null, message: '无法读取定时设置。' })
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  function selectMode(next: Mode) {
    setMode(next)
    setFormError(undefined)
  }

  async function changeSchedule(action: () => Promise<DailyClickChange>) {
    setChangingSchedule(true)
    setFormError(undefined)
    try {
      const changed = await action()
      if (changed.ok) {
        setSchedule(changed.state)
        if (changed.state.settings) setTime(changed.state.settings.time)
      } else {
        setFormError(changed.message)
      }
    } catch {
      setFormError('无法更新每日定时，请重试。')
    } finally {
      setChangingSchedule(false)
    }
  }

  async function start(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (state.status !== 'idle' || changingSchedule) return

    const settings = {
      intervalSeconds: Number(interval),
      x: x === '' ? NaN : Number(x),
      y: y === '' ? NaN : Number(y)
    }
    const message = validateSettings(settings)
    setFormError(message)
    if (message) return

    if (mode === 'scheduled') {
      if (time.split(':').some((part) => !part)) {
        setFormError('请选择每日启动时间。')
        return
      }
      await changeSchedule(() => window.autoClicker.saveSchedule({ time, click: settings }))
      return
    }

    try {
      await window.autoClicker.start(settings)
    } catch {
      setFormError('无法启动自动点击，请重试。')
    }
  }

  const busy = state.status === 'starting' || state.status === 'running' || changingSchedule || !schedule
  const error = formError ?? ('message' in state ? state.message : undefined)
  const buttonLabel = state.status !== 'idle' ? stateLabels[state.status]
    : changingSchedule ? '正在保存…' : mode === 'immediate' ? '开始' : schedule?.enabled ? '更新每日定时' : '启用每日定时'
  const timeParts = time.split(':')

  return (
    <section className="tool" aria-labelledby="auto-clicker-title">
      <header className="feature-heading">
        <div>
          <h1 id="auto-clicker-title">自动点击</h1>
          <p>按设定间隔，在指定屏幕坐标执行鼠标左键单击。</p>
        </div>
        <FeatureGuide steps={[
          '立即点击会在按下「开始」后启动；定时点击在指定的本地时间启动，两种模式都等满一个间隔才第一次点击。',
          '启用每日定时后，待命期间可以照常使用键鼠。ToolKit 运行时会在提前 1 分钟、提前 30 秒和到点时发出提醒。当天执行过后，也可以改为更晚的时间再启动。',
          '任务启动后窗口隐藏到通知区域。首次点击后，移动超过 50 像素或手动点击会退出工具箱。运行中按下 Ctrl 以外的键也会退出。',
          '按住 Ctrl 可暂停，期间可以操作鼠标或点托盘图标查看记录；松开后重新计时。'
        ]} />
      </header>
      <form className="tool-panel" onSubmit={start} noValidate>
        <fieldset disabled={busy}>
          <legend>启动模式</legend>
          <div className="schedule-modes">
            <button type="button" aria-pressed={mode === 'immediate'} onClick={() => selectMode('immediate')}>立即点击</button>
            <button type="button" aria-pressed={mode === 'scheduled'} onClick={() => selectMode('scheduled')}>定时点击</button>
          </div>
        </fieldset>
        {mode === 'scheduled' && (
          <fieldset disabled={busy} aria-describedby="schedule-hint">
            <legend>每日启动时间</legend>
            <div className="schedule-time">
              {timeSelectors.map(({ label, count }, index) => (
                <label key={label}>
                  <span>{label}</span>
                  <select value={timeParts[index]} onChange={(event) => {
                    setTime(timeParts.map((part, position) => position === index ? event.target.value : part).join(':'))
                    setFormError(undefined)
                  }}>
                    <option value="" disabled>选择</option>
                    {Array.from({ length: count }, (_, number) => {
                      const value = String(number).padStart(2, '0')
                      return <option key={value} value={value}>{value}</option>
                    })}
                  </select>
                </label>
              ))}
            </div>
            <p id="schedule-hint" className="field-hint">24 小时制，精确到秒。新设置需比当前时间至少晚 1 分钟。</p>
          </fieldset>
        )}
        <fieldset disabled={busy}>
          <label htmlFor="interval">点击间隔</label>
          <div className="interval-input">
            <input id="interval" type="number" min="1" max="2147483" step="1" value={interval}
              onChange={(event) => {
                setInterval(event.target.value)
                setFormError(undefined)
              }} />
            <span>秒</span>
          </div>
        </fieldset>
        <fieldset disabled={busy}>
          <legend>点击位置</legend>
          <div className="coordinate-inputs" aria-describedby="position-hint">
            <label className="coordinate-input" htmlFor="coordinate-x">
              <span>X</span>
              <input id="coordinate-x" type="number" step="1" value={x}
                onChange={(event) => { setX(event.target.value); setFormError(undefined) }} />
            </label>
            <label className="coordinate-input" htmlFor="coordinate-y">
              <span>Y</span>
              <input id="coordinate-y" type="number" step="1" value={y}
                onChange={(event) => { setY(event.target.value); setFormError(undefined) }} />
            </label>
          </div>
          <p id="position-hint" className="field-hint">使用屏幕的实际像素坐标。</p>
        </fieldset>

        <div className="tool-actions">
          <button type="submit" disabled={busy || state.status !== 'idle'} aria-live="polite">
            {buttonLabel}
          </button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {schedule?.message && <p className="error" role="status">{schedule.message}</p>}
        {schedule?.enabled && schedule.settings && schedule.nextRunAt !== null && (
          <div className="schedule-status">
            <div>
              <p role="status"><strong>每日定时已启用</strong> · 下次 {localTime.format(schedule.nextRunAt)}</p>
              <p className="field-hint">每 {schedule.settings.click.intervalSeconds} 秒点击 ({schedule.settings.click.x}, {schedule.settings.click.y})</p>
            </div>
            <button type="button" disabled={changingSchedule} onClick={() => void changeSchedule(() => window.autoClicker.disableSchedule())}>取消每日定时</button>
          </div>
        )}
      </form>
      <ClickHistory />
    </section>
  )
}
