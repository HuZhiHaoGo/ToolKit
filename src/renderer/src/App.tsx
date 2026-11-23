import { useState } from 'react'
import { AutoClicker } from './tools/AutoClicker'
import { SubnetScanPage } from './tools/SubnetScanPage'
import { RuleSwitch } from './practice/RuleSwitch'
import { ResponseControl } from './practice/ResponseControl'
import { ReverseMemory } from './practice/ReverseMemory'
import { StepPlanning } from './practice/StepPlanning'
import toolkitIcon from '../../../logo/银灰色工具箱图标.ico'
import './practice/practice.css'

const groups = [
  {
    id: 'tools', label: '工具', pages: [
      { id: 'auto-clicker', label: '自动点击', Page: AutoClicker },
      { id: 'subnet-scan', label: '网段 IP 检查', Page: SubnetScanPage }
    ]
  },
  {
    id: 'practice', label: '思维练习', pages: [
      { id: 'rule-switch', label: '规则切换', Page: RuleSwitch },
      { id: 'response-control', label: '绿灯按、红灯忍', Page: ResponseControl },
      { id: 'reverse-memory', label: '倒序记忆', Page: ReverseMemory },
      { id: 'step-planning', label: '三步规划', Page: StepPlanning }
    ]
  }
]

export function App() {
  const [activeTool, setActiveTool] = useState(groups[0].pages[0])
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>([])
  const [trayError, setTrayError] = useState(false)
  const Page = activeTool.Page

  function toggleGroup(id: string) {
    setCollapsedGroups((current) => current.includes(id)
      ? current.filter((group) => group !== id)
      : [...current, id])
  }

  function minimizeToTray() {
    setTrayError(false)
    void window.toolkit.minimizeToTray()
      .then((hidden) => setTrayError(!hidden))
      .catch(() => setTrayError(true))
  }

  return (
    <div className="toolkit" data-sidebar-open={sidebarOpen}>
      <header className="toolkit-header">
        <div className="toolkit-titlebar">
          <div className="titlebar-content">
            <img className="titlebar-icon" src={toolkitIcon} alt="" draggable={false} />
            <span className="titlebar-title">ToolKit 工具箱</span>
            <button type="button" className="tray-minimize" aria-label="最小化到托盘" title="最小化到托盘"
              onClick={minimizeToTray}>
              <span className="tray-icon" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="toolkit-toolbar">
          <button type="button" className="sidebar-toggle" aria-controls="toolkit-sidebar" aria-expanded={sidebarOpen}
            aria-label={sidebarOpen ? '隐藏侧边栏' : '显示侧边栏'} title={sidebarOpen ? '隐藏侧边栏' : '显示侧边栏'}
            onClick={() => setSidebarOpen((open) => !open)}>
            <span className="sidebar-icon" aria-hidden="true" />
          </button>
          <div className="toolkit-brand">ToolKit</div>
          {trayError && <span className="tray-error" role="alert">无法最小化到托盘，请重试。</span>}
        </div>
      </header>
      <aside className="sidebar" id="toolkit-sidebar" hidden={!sidebarOpen}>
        <nav aria-label="功能导航">
          {groups.map((group) => {
            const expanded = !collapsedGroups.includes(group.id)
            return (
              <section className="tool-group" key={group.id}>
                <button type="button" className="tool-group-toggle" aria-expanded={expanded}
                  aria-controls={`group-${group.id}`} onClick={() => toggleGroup(group.id)}>
                  <span className="group-chevron" aria-hidden="true" />
                  {group.label}
                </button>
                <ul id={`group-${group.id}`} className="tool-group-pages" hidden={!expanded}>
                  {group.pages.map((tool) => (
                    <li key={tool.id}>
                      <button type="button" className="tool-link"
                        aria-current={activeTool.id === tool.id ? 'page' : undefined}
                        onClick={() => setActiveTool(tool)}>
                        {tool.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </nav>
      </aside>
      <main className="workspace">
        <Page key={activeTool.id} />
      </main>
    </div>
  )
}
