import { useState } from 'react'
import { AutoClicker } from './tools/AutoClicker'

const tools = [
  { id: 'auto-clicker', label: '自动点击', Page: AutoClicker }
]

export function App() {
  const [activeTool, setActiveTool] = useState(tools[0])
  const Page = activeTool.Page

  return (
    <div className="toolkit">
      <aside className="sidebar">
        <div className="toolkit-brand">ToolKit <span>工具箱</span></div>
        <nav aria-label="工具">
          {tools.map((tool) => (
            <button type="button" className="tool-link" key={tool.id}
              aria-current={activeTool.id === tool.id ? 'page' : undefined}
              onClick={() => setActiveTool(tool)}>
              {tool.label}
            </button>
          ))}
        </nav>
      </aside>
      <main className="workspace">
        <Page key={activeTool.id} />
      </main>
    </div>
  )
}
