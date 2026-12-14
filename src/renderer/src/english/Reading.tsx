import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { WordDetail } from './Common'
import { keyOf, wordPattern } from './dictionary'
import { emptyDay, today, useStudy } from './study'

const articles = [
  ['日常 · 改约时间', 'I need to change my appointment because the train is running late. Would tomorrow morning be convenient for you? If you are available after ten, we could meet at the cafe near the station.', '火车晚点了，我需要改约。你明天上午方便吗？如果十点以后有空，我们可以在车站附近的咖啡馆见面。'],
  ['工程 · 绕组温升', 'The team compared two transformer designs under the same load. The second design showed a lower temperature rise. Before choosing a design, the engineers also checked the insulation and the cost of the copper winding.', '团队在相同负载下比较了两种变压器设计。第二种设计的温升更低。在做出选择前，工程师还核对了绝缘和铜绕组成本。'],
  ['结构 · 图纸评审', 'The bracket fits the prototype, but the drawing is missing a dimension. Please check the thickness of the plate and confirm the tolerance. We can release the drawing after the review.', '支架与样机匹配，但图纸缺少一个尺寸。请检查板材厚度并确认公差。评审后就可以发布图纸。'],
  ['SQL · 查询变慢', 'The query used to finish in a few seconds. After the last deployment, it started to time out. We compared the execution plan with an earlier version and found that an index was missing.', '这条查询过去几秒就能完成。上次部署后，它开始超时。我们把执行计划与之前的版本进行了比较，发现缺少一个索引。'],
  ['开发 · 合并请求', 'Create a new branch before you edit the configuration file. Run the tests and commit your changes. When you open a pull request, explain what failed and how you fixed it.', '编辑配置文件前先创建新分支，运行测试并提交修改。发起合并请求时，说明出现了什么问题以及修复方式。'],
  ['邮件 · 确认交期', 'Dear Alex,\n\nThank you for the revised quotation. Could you confirm whether the samples will arrive by Friday? Please let me know if you need any additional information.\n\nBest regards,\nLin', 'Alex，你好！感谢提供修改后的报价单。能否确认样品是否会在周五之前送到？如果还需要其他资料，请告诉我。祝好，Lin']
]

function Typing({ target }: { target: string }) {
  const { update } = useStudy()
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const started = useRef(0)
  const strokes = useRef({ total: 0, errors: 0 })
  const caret = useRef<HTMLSpanElement>(null)
  const text = target.trim().replace(/\s+/g, ' ')
  useLayoutEffect(() => {
    const marker = caret.current
    const box = marker?.parentElement
    if (box && marker) box.scrollTop = Math.max(0, marker.offsetTop - box.clientHeight / 2)
  }, [input])
  function reset() {
    setInput('')
    setResult('')
    started.current = 0
    strokes.current = { total: 0, errors: 0 }
  }
  function type(value: string) {
    if (result || value === input) return
    const now = performance.now()
    if (!started.current) started.current = now
    let pos = 0
    while (pos < input.length && input[pos] === value[pos]) pos++
    let tail = 0
    while (tail < Math.min(input.length, value.length) - pos && input.at(-tail - 1) === value.at(-tail - 1)) tail++
    for (let i = pos; i < value.length - tail; i++) {
      strokes.current.total++
      if (text[i] !== value[i]) strokes.current.errors++
    }
    setInput(value)
    if (value !== text) return
    const minutes = Math.max(1000, now - started.current) / 60000
    const speed = Math.round(text.length / 5 / minutes)
    const accuracy = Math.round(100 * (1 - strokes.current.errors / Math.max(1, strokes.current.total)))
    setResult('完成 · ' + speed + ' WPM　准确率 ' + accuracy + '%')
    const date = today()
    update((s) => {
      const day = s.days[date] ?? emptyDay()
      return { ...s, days: { ...s.days, [date]: { ...day, typed: day.typed + 1 } },
        best: { ...s.best, WPM: Math.max(speed, s.best.WPM ?? 0) } }
    })
  }
  return <div className="en-stack">
    <div className="en-typing" lang="en">
      {text.slice(0, input.length).split('').map((c, i) =>
        <span key={i} className={c === input[i] ? 'en-ok' : 'en-wrong'}>{c}</span>)}
      <span ref={caret} className="en-caret" />{text.slice(input.length)}
    </div>
    <textarea rows={4} aria-label="英文打字" placeholder="对照上文输入，换行已转为空格" value={input}
      autoComplete="off" spellCheck={false} readOnly={Boolean(result)} maxLength={text.length}
      onPaste={(e) => e.preventDefault()} onDrop={(e) => e.preventDefault()}
      onChange={(event) => type(event.target.value)} />
    <div className="en-row"><span role="status">{result || input.length + ' / ' + text.length + ' 字符　错键 ' + strokes.current.errors}</span>
      <button onClick={reset}>重新练习</button></div>
  </div>
}

export function Reading() {
  const { dict, state, update } = useStudy()
  const [source, setSource] = useState(0)
  const [custom, setCustom] = useState(state.article ?? '')
  const [typing, setTyping] = useState(false)
  const [selection, setSelection] = useState('')
  const text = articles[source]?.[1] ?? custom
  const id = dict.find(selection)
  const tokens = useMemo(() => text.split(/([a-z]+(?:['’-][a-z]+)*)/gi), [text])
  const frequent = useMemo(() => {
    const counts = new Map<string, number>()
    for (const term of text.match(wordPattern) ?? []) {
      const key = dict.find(term)
      if (key && key.length > 3 && !state.words[key]?.level && !state.stars.includes(key)) counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 10)
  }, [text, state, dict])

  return <div className="en-card en-stack">
    <div className="en-row">
      <select aria-label="阅读材料" value={source} onChange={(e) => { setSource(Number(e.target.value)); setSelection(''); setTyping(false) }}>
        {articles.map(([name], i) => <option key={name} value={i}>{name}</option>)}
        <option value={articles.length}>粘贴英文材料</option>
      </select>
      <div className="en-bar">
        <button aria-pressed={!typing} onClick={() => setTyping(false)}>阅读</button>
        <button aria-pressed={typing} disabled={!text.trim()} onClick={() => setTyping(true)}>打字练习</button>
      </div>
    </div>
    {!articles[source] && !typing && <>
      <textarea rows={4} value={custom} maxLength={10000} placeholder="粘贴英文文章或邮件，最多 10,000 字符"
        onChange={(e) => { setCustom(e.target.value); setSelection('') }} />
      <button disabled={custom === (state.article ?? '')} onClick={() => update((s) => ({ ...s, article: custom }))}>
        {custom === (state.article ?? '') && custom ? '已保存到本机' : custom ? '保存此材料到本机' : '清除本机材料'}
      </button>
    </>}
    {typing ? <Typing key={source} target={text} /> : text.trim() && <>
      <div lang="en" className="en-passage" onMouseUp={() => {
        const chosen = window.getSelection()?.toString().trim()
        if (chosen) setSelection(chosen.replace(/^[^a-z]+|[^a-z]+$/gi, '').slice(0, 100))
      }}>
        {tokens.map((part, i) => {
          if (i % 2 === 0) return part
          const key = dict.find(part) ?? keyOf(part)
          return <span key={i} className={state.stars.includes(key) ? 'en-starred' : state.words[key]?.level ? 'en-seen' : ''}
            onClick={() => { if (window.getSelection()?.isCollapsed !== false) setSelection(part) }}>{part}</span>
        })}
      </div>
      {selection && (id ? <WordDetail id={id}/> : <p role="status">未找到「{selection}」，可以在自定义词库中补充释义。</p>)}
      {articles[source] && <details><summary>查看译文</summary><p>{articles[source][2]}</p></details>}
      {!!frequent.length && <>
        <div className="en-row"><h2>待学习词</h2>
          <button onClick={() => update((s) => ({ ...s, stars: [...new Set([...frequent.map(([key]) => key), ...s.stars])] }))}>本组加入生词本</button>
        </div>
        <div className="en-bar">{frequent.map(([key, count]) => <button key={key} onClick={() => setSelection(key)}>
          {key}{count > 1 && ' × ' + count}</button>)}</div>
      </>}
    </>}
  </div>
}
