import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AutoClicker } from './AutoClicker'
import './clicker-login.css'

export function ClickerPage() {
  const [unlocked, setUnlocked] = useState(false)
  const [running, setRunning] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const revision = useRef(0)

  useEffect(() => {
    const unsubscribe = window.autoClicker.onLocked((active) => {
      revision.current++
      setUnlocked(false)
      setRunning(active)
      setPassword('')
      setError('')
      setPending(false)
    })
    void window.autoClicker.lock().catch(() => setError('无法连接滴答，请重新打开工具箱。'))
    return () => {
      unsubscribe()
      void window.autoClicker.lock()
    }
  }, [])

  function enter(value: string) {
    setError('')
    setPassword(value)
  }

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !password) return
    const attempt = revision.current
    setPending(true)
    try {
      const valid = await window.autoClicker.unlock(password)
      if (attempt !== revision.current) return
      if (valid) setUnlocked(true)
      else {
        setError('密码错误，请重新输入。')
        input.current?.focus()
      }
    } catch {
      if (attempt === revision.current) setError('暂时无法验证密码，请重试。')
    } finally {
      if (attempt === revision.current) {
        setPassword('')
        setPending(false)
      }
    }
  }

  if (unlocked) return <AutoClicker />

  return <section className="clicker-login" aria-labelledby="login-title">
    <form className="tool-panel" onSubmit={login} autoComplete="off">
      <div className="login-symbol" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <rect x="4" y="10" width="16" height="12" rx="3" />
          <path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v2" />
        </svg>
      </div>
      <h1 id="login-title">滴答</h1>
      <p id="login-hint">{running ? '任务运行中，请按住 Ctrl，用鼠标点击下方数字和登录按钮。' : '请输入密码以访问滴答。'}</p>
      <label htmlFor="clicker-password">访问密码</label>
      <input id="clicker-password" type="password" maxLength={64} placeholder="请输入密码" autoFocus
        autoComplete="off" readOnly={running || pending} value={password} onChange={(event) => enter(event.target.value)}
        aria-invalid={!!error} aria-describedby={error ? 'login-hint login-error' : 'login-hint'} />
      {error && <p className="error" id="login-error" role="alert">{error}</p>}
      {running && <div className="login-keypad" role="group" aria-label="屏幕数字键盘">
        {['1','2','3','4','5','6','7','8','9','清空','0','退格'].map((key) =>
          <button key={key} type="button" disabled={pending} onClick={() => enter(
            key === '清空' ? '' : key === '退格' ? password.slice(0, -1) : (password + key).slice(0, 64)
          )}>{key}</button>)}
      </div>}
      <button className="login-submit" type="submit" disabled={pending || !password}>
        {pending ? '正在验证…' : '登录'}
      </button>
    </form>
  </section>
}
