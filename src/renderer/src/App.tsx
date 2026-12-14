import { lazy, Suspense, useEffect, useState } from 'react'
import { findTool, groups, Icon } from './app/catalog'
import { Home } from './app/Home'
import { Boundary } from './app/Boundary'
import { preferences, prefsKey, toggle, type Preferences } from './app/preferences'
import toolkitIcon from '../../../logo/银灰色工具箱图标.ico'
import './practice/practice.css'
import './app/fluent.css'

const Settings = lazy(() => import('./app/Settings'))

export function App() {
  const [prefs, setPrefs] = useState(preferences)
  const [active, setActive] = useState(prefs.start)
  const [trayError, setTrayError] = useState(false)
  const [warning, setWarning] = useState('')
  const tool = findTool(active)
  const Page = tool?.Page
  const sidebarOpen = prefs.sidebar
  const change = (patch: Partial<Preferences>) => setPrefs((p) => ({ ...p, ...patch }))
  const onRestored = () => {
    const next = preferences()
    setPrefs(next)
    setActive(next.start)
    setWarning('')
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    const nav = document.querySelector('.sidebar')
    const item = nav?.querySelector('[aria-current]')
    if (!sidebarOpen || !nav || !item) return
    const box = item.getBoundingClientRect(),
      frame = nav.getBoundingClientRect()
    if (box.top < frame.top) nav.scrollTop += box.top - frame.top
    if (box.bottom > frame.bottom) nav.scrollTop += box.bottom - frame.bottom
  }, [active, sidebarOpen])
  useEffect(() => {
    try {
      localStorage.setItem(prefsKey, JSON.stringify(prefs))
    } catch {
      setWarning('设置未能保存，请检查本机存储。')
    }
  }, [prefs])
  useEffect(() => {
    if (!prefs.autoBackup) return
    const backup = () =>
      void import('./app/backup')
        .then((m) => m.dailyBackup())
        .catch(() => setWarning('自动备份失败，请在设置中手动导出。'))
    const timer = window.setTimeout(backup, 3000)
    return () => clearTimeout(timer)
  }, [prefs.autoBackup])
  function open(id: string) {
    setActive(id)
    const next = findTool(id)
    if (next)
      change({
        recent: [id, ...prefs.recent.filter((x) => x !== id)].slice(0, 6),
        collapsed: prefs.collapsed.filter((x) => x !== next.group)
      })
    window.scrollTo(0, 0)
  }
  function link(id: string, label: string, icon: string) {
    return (
      <button
        type="button"
        className="tool-link"
        aria-current={active === id ? 'page' : undefined}
        onClick={() => open(id)}
      >
        <Icon name={icon} />
        {label}
      </button>
    )
  }

  function minimizeToTray() {
    setTrayError(false)
    void window.toolkit
      .minimizeToTray()
      .then((hidden) => setTrayError(!hidden))
      .catch(() => setTrayError(true))
  }

  return (
    <div className="toolkit" data-sidebar-open={sidebarOpen} data-compact={prefs.compact}>
      <header className="toolkit-header">
        <div className="toolkit-titlebar">
          <div className="titlebar-content">
            <img className="titlebar-icon" src={toolkitIcon} alt="" draggable={false} />
            <span className="titlebar-title">ToolKit 工具箱</span>
            <button
              type="button"
              className="tray-minimize"
              aria-label="最小化到托盘"
              title="最小化到托盘"
              onClick={minimizeToTray}
            >
              <span className="tray-icon" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="toolkit-toolbar">
          <button
            type="button"
            className="sidebar-toggle"
            aria-controls="toolkit-sidebar"
            aria-expanded={sidebarOpen}
            aria-label={sidebarOpen ? '隐藏侧边栏' : '显示侧边栏'}
            title={sidebarOpen ? '隐藏侧边栏' : '显示侧边栏'}
            onClick={() => change({ sidebar: !sidebarOpen })}
          >
            <span className="sidebar-icon" aria-hidden="true" />
          </button>
          <button className="toolkit-brand" onClick={() => open('home')}>
            ToolKit
          </button>
          <span className="crumb">{tool?.category ?? (active === 'settings' ? '偏好设置' : '个人工作台')}</span>
          <button className="app-settings" onClick={() => open('settings')}>
            <Icon name="settings" />
            设置
          </button>
          {trayError && (
            <span className="tray-error" role="alert">
              无法最小化到托盘，请重试。
            </span>
          )}
        </div>
      </header>
      <aside className="sidebar" id="toolkit-sidebar" hidden={!sidebarOpen}>
        <nav aria-label="功能导航">
          {link('home', '首页', 'home')}
          {groups.map((group) => {
            const expanded = !prefs.collapsed.includes(group.id)
            return (
              <section className="tool-group" key={group.id}>
                <button
                  className="tool-group-toggle"
                  aria-expanded={expanded}
                  aria-controls={'group-' + group.id}
                  onClick={() => change({ collapsed: toggle(prefs.collapsed, group.id) })}
                >
                  <span className="group-chevron" aria-hidden="true" />
                  {group.label}
                </button>
                <ul id={'group-' + group.id} className="tool-group-pages" hidden={!expanded}>
                  {group.pages.map((t) => (
                    <li key={t.id}>{link(t.id, t.label, t.icon)}</li>
                  ))}
                </ul>
              </section>
            )
          })}
        </nav>
      </aside>
      <main className="workspace">
        {warning && (
          <p role="alert" className="notice">
            {warning}
          </p>
        )}
        <Boundary key={tool?.group === 'english' ? 'english' : active} home={() => open('home')}>
          <Suspense fallback={<p>正在加载…</p>}>
            {active === 'settings' ? (
              <Settings prefs={prefs} change={change} onRestored={onRestored} />
            ) : Page ? (
              <Page page={active} onStudy={() => open('study')} />
            ) : (
              <Home
                prefs={prefs}
                open={open}
                favorite={(id) => change({ favorites: toggle(prefs.favorites, id) })}
              />
            )}
          </Suspense>
        </Boundary>
      </main>
    </div>
  )
}
