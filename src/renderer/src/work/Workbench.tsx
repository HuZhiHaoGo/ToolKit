import { useState } from 'react'
import { findTool } from '../app/catalog'
import { FeatureGuide } from '../components/FeatureGuide'
import { compareBom, dateKey, dimensions, formatJson, lines, monday, sqlPreview, weight } from './logic'

function Output({ value }: { value: string }) {
  const [message, show] = useState('')
  return (
    <>
      <textarea aria-label="处理结果" rows={7} readOnly value={value || '没有差异'} />
      <div className="row">
        <button
          disabled={!value}
          onClick={() =>
            void navigator.clipboard
              .writeText(value)
              .then(() => show('已复制'))
              .catch(() => show('复制失败，请选中文本手动复制。'))
          }
        >
          复制结果
        </button>
        <span role="status">{message}</span>
      </div>
    </>
  )
}

function Editor({ page }: { page: string }) {
  const [left, setLeft] = useState(''),
    [right, setRight] = useState('')
  const [result, setResult] = useState<string | string[][]>()
  const [error, setError] = useState('')
  const [insert, setInsert] = useState(false),
    [numeric, setNumeric] = useState(false)
  const [field, setField] = useState('MaterialCode'),
    [table, setTable] = useState('dbo.Materials')
  const bom = page === 'bom',
    text = page === 'text',
    sql = page === 'sql'
  function run(action: string) {
    try {
      setError('')
      if (bom) setResult(compareBom(left, right))
      else if (sql) setResult(sqlPreview(left, insert, table, field, numeric))
      else if (text) {
        const a = [...new Set(lines(left))],
          b = [...new Set(lines(right))]
        const aSet = new Set(a),
          bSet = new Set(b)
        if (action === '两列对比')
          setResult([
            ...a.filter((v) => !bSet.has(v)).map((v) => ['仅左侧', v]),
            ...b.filter((v) => !aSet.has(v)).map((v) => ['仅右侧', v])
          ])
        else
          setResult(
            (action === '排序'
              ? lines(left).sort((x, y) => x.localeCompare(y, 'zh-CN', { numeric: true }))
              : a
            ).join('\n')
          )
      } else {
        if (action === '校验') {
          JSON.parse(left)
          setResult('JSON 语法正确')
        } else setResult(formatJson(left, action === '格式化'))
      }
    } catch (e) {
      setResult(undefined)
      setError((e as Error).message)
    }
  }
  const actions = bom
    ? ['对比 BOM']
    : text
      ? ['去重', '排序', '两列对比']
      : sql
        ? ['生成 SQL']
        : ['格式化', '压缩', '校验']
  const headings = bom ? ['物料编码', '旧数量', '新数量', '旧规格', '新规格', '变化'] : ['位置', '内容']
  const hint = bom
    ? '按「物料编码、数量、规格」顺序粘贴 Excel 列，规格可省略。编码区分大小写。'
    : sql
      ? insert
        ? '首行填列名，后续为数据。用制表符分列，生成 SQL Server 语句，仅供复制。'
        : '每行一个值，自动去重并转义单引号。保留前导零请选择文本。'
      : text
        ? '逐行去除首尾空白并忽略空行。去重、排序处理左列，两列对比列出各自独有项。'
        : '仅在本机处理。格式化和压缩保留长编号、数字精度与原有字段顺序。'
  return (
    <div
      className="pane"
      onChangeCapture={() => {
        setResult(undefined)
        setError('')
      }}
    >
      {sql && (
        <div className="row">
          <select
            aria-label="SQL 类型"
            value={insert ? 'insert' : 'in'}
            onChange={(e) => setInsert(e.target.value === 'insert')}
          >
            <option value="in">IN 条件</option>
            <option value="insert">INSERT 语句</option>
          </select>
          {insert ? (
            <label>
              表名
              <input value={table} onChange={(e) => setTable(e.target.value)} />
            </label>
          ) : (
            <label>
              列名
              <input value={field} onChange={(e) => setField(e.target.value)} />
            </label>
          )}
          <label>
            <input type="checkbox" checked={numeric} onChange={(e) => setNumeric(e.target.checked)} />
            全部为数值
          </label>
        </div>
      )}
      <p className="muted">{hint}</p>
      <div className="columns">
        <label>
          {bom ? '旧版' : text ? '左列' : '输入'}
          <textarea
            value={left}
            rows={8}
            spellCheck={false}
            onChange={(e) => setLeft(e.target.value)}
            placeholder={
              bom
                ? 'A001\t2\tQ235'
                : sql
                  ? insert
                    ? 'Code\tName\nA001\t支架'
                    : 'A001\nA002'
                  : text
                    ? '逐行粘贴文本'
                    : '{"id": 1}'
            }
          />
        </label>
        {(text || bom) && (
          <label>
            {bom ? '新版' : '右列'}
            <textarea
              rows={8}
              value={right}
              onChange={(e) => setRight(e.target.value)}
              placeholder={bom ? 'A001\t3\tQ235' : '逐行粘贴文本'}
            />
          </label>
        )}
      </div>
      <div className="row">
        {actions.map((action, i) => (
          <button className={i === 0 ? 'primary' : ''} key={action} onClick={() => run(action)}>
            {action}
          </button>
        ))}
        <button
          className="right"
          onClick={() => {
            setLeft('')
            setRight('')
            setResult(undefined)
            setError('')
          }}
        >
          清空
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {typeof result === 'string' ? (
        <Output value={result} key={result} />
      ) : (
        result && (
          <>
            <strong role="status">{result.length ? '发现 ' + result.length + ' 条差异' : '没有差异'}</strong>
            {result.length > 0 && (
              <>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        {headings.map((h) => (
                          <th key={h}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {result.slice(0, 500).map((row, i) => (
                        <tr key={i}>
                          {row.map((v, j) => (
                            <td key={j}>{v}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {result.length > 500 && <small>预览前 500 条，复制包含全部差异。</small>}
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        [headings, ...result]
                          .map((row) => row.map((cell) => (/^[=+@-]/.test(cell) ? "'" + cell : cell)).join('\t'))
                          .join('\n')
                      )
                      setError('已复制全部差异。')
                    } catch {
                      setError('无法复制，请手动选择表格。')
                    }
                  }}
                >
                  复制差异表
                </button>
              </>
            )}
          </>
        )
      )}
    </div>
  )
}

function Units() {
  const [category, setCategory] = useState('长度'),
    [value, setValue] = useState('1'),
    [unit, setUnit] = useState('mm')
  const group = dimensions[category]
  return (
    <div className="pane">
      <div className="row">
        {Object.keys(dimensions).map((key) => (
          <button
            key={key}
            aria-pressed={key === category}
            onClick={() => {
              setCategory(key)
              setUnit(Object.keys(dimensions[key])[0])
            }}
          >
            {key}
          </button>
        ))}
      </div>
      <div className="row">
        <input type="number" aria-label="待换算数值" value={value} onChange={(e) => setValue(e.target.value)} />
        <select value={unit} aria-label="原单位" onChange={(e) => setUnit(e.target.value)}>
          {Object.keys(group).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      {value !== '' &&
        Object.entries(group).map(([name, factor]) => (
          <div className="row" key={name}>
            {name}
            <strong className="right">{Number(((Number(value) * group[unit]) / factor).toPrecision(10))}</strong>
          </div>
        ))}
    </div>
  )
}

function Weight() {
  const [shape, setShape] = useState('板材 / 扁排')
  const [values, setValues] = useState(['1000', '100', '5', '7.85', '1'])
  const set = (index: number, v: string) => setValues(values.map((old, i) => (i === index ? v : old)))
  const [l, w, t, d, n] = values.map(Number)
  const mass = weight(shape, l, w, t, d, n)
  return (
    <div className="pane">
      <div className="row">
        {['板材 / 扁排', '圆棒', '圆管'].map((x) => (
          <button key={x} aria-pressed={x === shape} onClick={() => setShape(x)}>
            {x}
          </button>
        ))}
      </div>
      <div className="row">
        参考密度
        {Object.entries({ 碳钢: '7.85', 铜: '8.96', 铝: '2.70', 不锈钢: '7.93' }).map(([k, v]) => (
          <button key={k} onClick={() => set(3, v)}>
            {k}
          </button>
        ))}
      </div>
      <div className="columns">
        {[
          '长度 mm',
          shape.startsWith('板') ? '宽度 mm' : '外径 mm',
          shape === '圆管' ? '壁厚 mm' : '厚度 mm',
          '密度 g/cm³',
          '件数'
        ].map((label, i) =>
          i === 2 && shape === '圆棒' ? null : (
            <label key={i}>
              {label}
              <input type="number" min="0" value={values[i]} onChange={(e) => set(i, e.target.value)} />
            </label>
          )
        )}
      </div>
      {mass === null ? (
        <p role="alert">请填写正数和整数件数，管壁厚度须小于外径的一半。</p>
      ) : (
        <p className="result">总质量 {Number(mass.toPrecision(8))} kg</p>
      )}
      <small>截面积 × 长度 × 密度 × 件数 ÷ 10⁶。按理想几何形状估算，不扣孔槽。请按实际牌号核对密度。</small>
    </div>
  )
}

type Task = { id: string; title: string; project: string; date: string; done: boolean }
const template = [
  '核对外形尺寸',
  '核对安装孔位置',
  '检查运输尺寸',
  '复核吊装结构',
  '确认材料规格',
  '核对图纸与 BOM',
  '确认零部件版本',
  '关闭审核意见'
]
function Tasks({ check }: { check: boolean }) {
  const key = check ? 'toolkit.checklist.v1' : 'toolkit.journal.v1'
  const [tasks, setTasks] = useState<Task[]>(() => JSON.parse(localStorage.getItem(key) ?? '[]'))
  const [project, setProject] = useState(check ? (tasks[0]?.project ?? '默认项目') : '')
  const [date, setDate] = useState(dateKey())
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const [report, setReport] = useState(false)
  const name = project.trim()
  const visible = tasks.filter((t) => (check ? t.project === name : t.date === date))
  const create = (text: string): Task => ({
    id: crypto.randomUUID(),
    title: text,
    project: name,
    date,
    done: false
  })
  function save(next: Task[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setTasks(next)
      if (next.length > tasks.length) setTitle('')
      setError('')
    } catch {
      setError('保存失败，请检查本机存储空间。')
    }
  }
  function week() {
    const start = monday(date)
    const entries = tasks.filter((t) => monday(t.date) === start).sort((a, b) => a.date.localeCompare(b.date))
    return [
      '工作周报 · ' + start + ' 起',
      ...['已完成', '待处理'].map(
        (heading, i) =>
          heading +
          '\n' +
          (entries
            .filter((t) => t.done === (i === 0))
            .map((t) => '- ' + t.date.slice(5) + '  ' + (t.project ? '【' + t.project + '】' : '') + t.title)
            .join('\n') || '无')
      )
    ].join('\n\n')
  }
  return (
    <div className="pane">
      <div className="row">
        {!check && (
          <label>
            日期
            <input
              type="date"
              value={date}
              onChange={(e) => {
                if (e.target.value) setDate(e.target.value)
              }}
            />
          </label>
        )}
        <label>
          项目
          <input
            list="projects"
            placeholder={check ? '项目名称' : '选填'}
            value={project}
            maxLength={80}
            onChange={(e) => setProject(e.target.value)}
          />
        </label>
        <datalist id="projects">
          {[...new Set(tasks.map((x) => x.project))].map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
        {check ? (
          <button disabled={!name || !!visible.length} onClick={() => save([...template.map(create), ...tasks])}>
            使用设计模板
          </button>
        ) : (
          <button aria-pressed={report} onClick={() => setReport(!report)}>
            本周周报
          </button>
        )}
      </div>
      {check && (
        <div className="row">
          {[...new Set(tasks.map((t) => t.project))].map((p) => (
            <button key={p} aria-pressed={p === name} onClick={() => setProject(p)}>
              {p}
            </button>
          ))}
        </div>
      )}
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          if (title.trim() && (!check || name)) save([create(title.trim()), ...tasks])
        }}
      >
        <input
          className="stretch"
          aria-label="事项"
          maxLength={500}
          placeholder={check ? '输入检查项' : '记录工作或待办事项'}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button className="primary" disabled={!title.trim() || (check && !name)}>
          添加
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      <small>
        {visible.length
          ? '已完成 ' + visible.filter((t) => t.done).length + ' / ' + visible.length
          : check
            ? '输入项目名后，可套用检查模板或自行添加。'
            : '当天暂无事项，切换日期可查看历史记录。'}
      </small>
      {visible.map((t) => (
        <div className="row" key={t.id}>
          <label className={'stretch ' + (t.done ? 'done' : '')}>
            <input
              type="checkbox"
              checked={t.done}
              onChange={() => save(tasks.map((item) => (item.id === t.id ? { ...t, done: !t.done } : item)))}
            />
            {!check && t.project ? '【' + t.project + '】' : ''}
            {t.title}
          </label>
          <button
            onClick={() => {
              if (window.confirm('删除这条记录？')) save(tasks.filter((item) => item.id !== t.id))
            }}
          >
            删除
          </button>
        </div>
      ))}
      {check && !!visible.length && (
        <Output value={[name, ...visible.map((t) => (t.done ? '[已核对] ' : '[待核对] ') + t.title)].join('\n')} />
      )}
      {!check && report && <Output value={week()} />}
    </div>
  )
}
const instructions: Record<string, string> = {
  journal: '选择工作日期、填写事项，勾选后记为已完成。周报汇总所选日期所在周的全部项目，从周一开始。',
  checklist: '项目名用于区分清单，选择已有项目可继续复核。模板可补充，记录自动保存在本机。',
  weight: '选择截面形状和参考材料，按图纸输入毫米尺寸。可直接修改密度。',
  units: '输入原数值和单位，下方同步显示换算结果，最多显示十位有效数字。',
  bom: '从 Excel 粘贴新旧清单，每行一个物料。自动检查重复编码，仅列出差异。可复制回 Excel。',
  text: '从 Excel 粘贴两列到左右两个框，比较时忽略重复项，保留大小写差别。',
  json: '粘贴 JSON 后选择校验、格式化或压缩。处理结果可复制，输入内容不保存。',
  sql: '选择 IN 或 INSERT。INSERT 可直接粘贴含列名的 Excel 数据。只生成文本，不连接数据库。'
}
export default function Workbench({ page }: { page: string }) {
  const t = findTool(page)!
  return (
    <section className="desk">
      <header className="feature-heading">
        <div>
          <h1>{t.label}</h1>
          <p>{t.detail}</p>
        </div>
        <FeatureGuide steps={[instructions[page]]} />
      </header>
      {page === 'units' ? (
        <Units />
      ) : page === 'weight' ? (
        <Weight />
      ) : page === 'journal' || page === 'checklist' ? (
        <Tasks check={page === 'checklist'} />
      ) : (
        <Editor page={page} />
      )}
    </section>
  )
}
