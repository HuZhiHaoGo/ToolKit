import { lazy, type ComponentType } from 'react'

type Page = ComponentType<{ page: string; onStudy: () => void }>
type Tool = { id: string; label: string; detail: string; icon: string; Page: Page }
const english = lazy(() => import('../english/English'))
const work = lazy(() => import('../work/Workbench'))
const tool = (id: string, label: string, icon: string, detail: string, Page: Page): Tool => ({
  id,
  label,
  icon,
  detail,
  Page
})

export const groups = [
  {
    id: 'office',
    label: '日常办公',
    pages: [
      tool('journal', '工作日志', 'note', '待办 · 日志 · 周报', work),
      tool('text', '文本处理', 'lines', '去重、排序与两列对比', work),
      tool(
        'auto-clicker',
        '滴答',
        'clock',
        '密码保护',
        lazy(() => import('../tools/ClickerPage').then((m) => ({ default: m.ClickerPage })))
      )
    ]
  },
  {
    id: 'engineering',
    label: '工程设计',
    pages: [
      tool('bom', 'BOM 对比', 'compare', '核对物料增删、数量和规格', work),
      tool('weight', '材料重量', 'box', '板材、铜排、圆棒与管材', work),
      tool('units', '单位换算', 'ruler', '长度、面积、体积、质量和压力', work),
      tool('checklist', '设计检查', 'check', '按项目保存设计复核清单', work)
    ]
  },
  {
    id: 'dev',
    label: '开发工具',
    pages: [
      tool('json', 'JSON 工具', 'code', '格式化、压缩与语法校验', work),
      tool('sql', 'SQL 辅助', 'data', 'SQL Server · IN 列表与 INSERT', work),
      tool(
        'subnet-scan',
        '网段 IP 检查',
        'network',
        '本地地址记录与比较',
        lazy(() => import('../tools/SubnetScanPage').then((m) => ({ default: m.SubnetScanPage })))
      )
    ]
  },
  {
    id: 'english',
    label: '英语学习',
    pages: [
      tool('study', '今日学习', 'book', '选择词书 · 记忆与复习', english),
      tool('challenges', '趣味练习', 'tiles', '短语还原、填空与配对', english),
      tool('reading', '阅读与打字', 'lines', '离线阅读和划词查询', english),
      tool('dictionary', '词典与词库', 'search', '按专业查词与导入词表', english),
      tool('statistics', '学习统计', 'chart', '学习热力图与错词回顾', english)
    ]
  },
  {
    id: 'practice',
    label: '思维练习',
    pages: [
      tool(
        'schulte',
        '舒尔特方格',
        'tiles',
        '按顺序寻找数字',
        lazy(() => import('../practice/Schulte'))
      ),
      tool(
        'rule-switch',
        '规则切换',
        'compare',
        '切换颜色与形状规则',
        lazy(() => import('../practice/RuleSwitch').then((m) => ({ default: m.RuleSwitch })))
      ),
      tool(
        'response-control',
        '绿灯按、红灯忍',
        'clock',
        '练习反应与抑制',
        lazy(() => import('../practice/ResponseControl').then((m) => ({ default: m.ResponseControl })))
      ),
      tool(
        'reverse-memory',
        '倒序记忆',
        'tiles',
        '反向回忆格子顺序',
        lazy(() => import('../practice/ReverseMemory').then((m) => ({ default: m.ReverseMemory })))
      ),
      tool(
        'step-planning',
        '三步规划',
        'box',
        '推箱与路线规划',
        lazy(() => import('../practice/StepPlanning').then((m) => ({ default: m.StepPlanning })))
      ),
      tool(
        'sudoku',
        '数独',
        'grid',
        '逻辑推理与分步提示',
        lazy(() => import('../practice/Sudoku').then((m) => ({ default: m.Sudoku })))
      )
    ]
  }
]
export const tools = groups.flatMap((g) => g.pages.map((t) => ({ ...t, group: g.id, category: g.label })))
export const findTool = (id: string) => tools.find((t) => t.id === id)

const paths: Record<string, string> = {
  home: 'M3 10 12 3l9 7v10H15v-6H9v6H3Z',
  book: 'M12 6C9 4 6 4 2 4v15c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2Zm0 0v15',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l4 2',
  grid: 'M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18',
  tiles: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  code: 'm7 6-5 6 5 6m10-12 5 6-5 6M14 3l-4 18',
  data: 'M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',
  network: 'M9 3h6v6H9zM3 16h6v5H3zM15 16h6v5h-6zM6 16v-4h12v4M12 9v3',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  chart: 'M4 20V10h3v10zm7 0V4h3v16zm7 0V8h3v12z',
  note: 'M5 3h14v13l-5 5H5zM14 21v-5h5M8 8h8M8 12h5',
  lines: 'M4 5h16M4 10h11M4 15h16M4 20h9',
  box: 'm12 2 9 5v10l-9 5-9-5V7zm0 20V12M3 7l9 5 9-5M8 5l9 4.5',
  check: 'M20 12v8H4V4h11M8 11l4 4 9-10',
  compare: 'M3 7h17l-4-4m5 14H4l4 4',
  ruler: 'm3 16 13-13 5 5L8 21zm10-9 2 2m-6 2 2 2m-6 2 2 2',
  star: 'm12 2 3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1z',
  settings: 'M4 7h4m4 0h8M4 17h8m4 0h4M8 5h4v4H8zm4 10h4v4h-4z'
}
export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}
