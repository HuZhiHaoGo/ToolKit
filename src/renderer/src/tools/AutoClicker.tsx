import { useEffect, useState, type FormEvent } from 'react'
import { defaultClickSettings, validateSettings, type ClickerState } from '../../../shared/auto-clicker'
import { ClickHistory } from './ClickHistory'
import './auto-clicker.css'

const stateLabels = {
  loading: '正在初始化…',
  idle: '开始',
  starting: '正在启动…',
  running: '自动点击中',
  error: '无法启动'
}

export function AutoClicker() {
  const [interval, setInterval] = useState(String(defaultClickSettings.intervalSeconds))
  const [x, setX] = useState(String(defaultClickSettings.x))
  const [y, setY] = useState(String(defaultClickSettings.y))
  const [state, setState] = useState<ClickerState>({ status: 'loading' })
  const [formError, setFormError] = useState<string>()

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

  async function start(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (state.status !== 'idle') return

    const settings = {
      intervalSeconds: Number(interval),
      x: x === '' ? NaN : Number(x),
      y: y === '' ? NaN : Number(y)
    }
    const message = validateSettings(settings)
    setFormError(message)
    if (message) return

    try {
      await window.autoClicker.start(settings)
    } catch {
      setFormError('无法启动自动点击，请重试。')
    }
  }

  const busy = state.status === 'starting' || state.status === 'running'
  const error = formError ?? ('message' in state ? state.message : undefined)

  return (
    <section className="tool" aria-labelledby="auto-clicker-title">
      <header className="tool-heading">
        <h1 id="auto-clicker-title">自动点击</h1>
        <p>按设定间隔，在指定屏幕坐标执行鼠标左键单击。</p>
      </header>
      <form className="tool-panel" onSubmit={start} noValidate>
        <fieldset disabled={busy}>
          <label htmlFor="interval">点击间隔</label>
          <div className="interval-input">
            <input id="interval" type="number" min="1" max="2147483" step="1" value={interval}
              aria-describedby="interval-hint" onChange={(event) => {
                setInterval(event.target.value)
                setFormError(undefined)
              }} />
            <span>秒</span>
          </div>
          <p id="interval-hint" className="field-hint">首次点击前可以移动和点击鼠标。</p>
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
          <button type="submit" disabled={state.status !== 'idle'} aria-live="polite">
            {stateLabels[state.status]}
          </button>
          <p>开始后隐藏到通知区域。按住 Ctrl 暂停，可点托盘图标查看记录。松开后重新计时。</p>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </form>
      <ClickHistory />
    </section>
  )
}
