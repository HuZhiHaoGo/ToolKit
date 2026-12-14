import { useState } from 'react'
import { emptyDay, today, useStudy, type Day } from './study'

const activity = (day: Day) => day.answers + day.typed
const ratio = (n: number, total: number) => total ? Math.round(100 * n / total) + '%' : '—'

export function Statistics() {
  const { state, due, dict } = useStudy()
  const [selected, select] = useState(today())
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  const start = new Date(date)
  start.setDate(start.getDate() - (start.getDay() + 6) % 7 - 77)
  const dates = Array.from({ length: 84 }, (_, i) => {
    const value = new Date(start)
    value.setDate(value.getDate() + i)
    return today(value)
  })
  const all = Object.values(state.words)
  const spell = all.reduce((n, w) => n + w.spell, 0)
  const spelled = all.reduce((n, w) => n + w.spelled, 0)
  const day = state.days[selected] ?? emptyDay()
  const mistakes = Object.keys(state.words).filter((id) => state.words[id].errors)
    .sort((a, b) => state.words[b].errors - state.words[a].errors).slice(0, 8)
  const current = today(date)
  let streak = 0
  if (!state.days[current]) date.setDate(date.getDate() - 1)
  while (state.days[today(date)]) {
    streak++
    date.setDate(date.getDate() - 1)
  }
  return <>
    <div className="en-card en-stack">
      <div className="en-metrics">
        <div>连续学习<strong>{streak} 天</strong></div>
        <div>练过的词<strong>{all.length}</strong></div>
        <div>已掌握<strong>{all.filter((w) => w.level >= 5).length}</strong></div>
        <div>待复习<strong>{due.length}</strong></div>
        <div>拼写准确率<strong>{ratio(spelled, spell)}</strong></div>
        <div>打字最佳<strong>{state.best.WPM ?? '—'} WPM</strong></div>
      </div>
    </div>
    <div className="en-card en-stack">
      <div className="en-row"><h2>学习热力图</h2><span className="en-muted">最近 12 周 · 共学习 {Object.keys(state.days).length} 天</span></div>
      <div className="en-calendar">
        <div className="en-week">{['一', '二', '三', '四', '五', '六', '日'].map((d) => <span key={d}>{d}</span>)}</div>
        <div className="en-heat">
          {dates.map((d) => {
            const count = activity(state.days[d] ?? emptyDay())
            const label = d + ' · ' + count + ' 次'
            return <button key={d} title={label} aria-label={label} disabled={d > current}
              aria-pressed={selected === d} onClick={() => select(d)}
              data-level={count >= 30 ? 4 : count >= 15 ? 3 : count >= 5 ? 2 : Number(count > 0)} />
          })}
        </div>
      </div>
      <div className="en-row en-muted"><span>{dates[0]}</span><span>浅到深　0 / 1 / 5 / 15 / 30+ 次</span><span>{current}</span></div>
      <p role="status">{selected}　新词 {day.fresh}　复习 {day.reviews}　作答 {day.answers}　正确率 {ratio(day.correct, day.answers)}　打字 {day.typed} 篇</p>
    </div>
    <div className="en-card en-stack">
      <h2>易错词</h2>
      {!mistakes.length && <p className="en-muted">还没有错词。</p>}
      {mistakes.map((id) => <p key={id}><b>{dict.get(id).word}</b>　{state.words[id].errors} 次　{dict.get(id).meaning}</p>)}
    </div>
  </>
}
