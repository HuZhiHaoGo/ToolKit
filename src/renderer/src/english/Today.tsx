import { useState } from 'react'
import { shuffled } from '../practice/practice-utils'
import { Definition, Star } from './Common'
import { Bookshelf } from './Bookshelf'
import { keyOf } from './dictionary'
import { bookPlan, recordAnswer, setLesson, useStudy, type Mode, type Rating } from './study'

function Card({ id, spelling, answer }: { id: string; spelling: boolean; answer: (rating: Rating) => void }) {
  const { dict, state } = useStudy()
  const item = dict.get(id,state.book)
  const [revealed, reveal] = useState(false)
  const [input, setInput] = useState('')
  const [hints, setHints] = useState(0)
  const [mistake, setMistake] = useState('')
  const [correct, setCorrect] = useState(false)

  if (spelling) return <div className="en-stack">
    <h2>{item.meaning}</h2>
    <p className="en-muted">{item.word.length} 个字符　{item.word.slice(0, hints)}{'＿'.repeat(Math.min(20, item.word.length - hints))}</p>
    <form className="en-bar" onSubmit={(e) => {
      e.preventDefault()
      if (correct) answer(mistake || hints ? 'wrong' : 'right')
      else if (keyOf(input) === id) setCorrect(true)
      else { setMistake(input.trim()); setInput('') }
    }}>
      <input aria-label="英文拼写" autoFocus spellCheck={false} autoComplete="off" value={input}
        placeholder={mistake ? '再拼写一次' : '输入英文'} readOnly={correct}
        onChange={(e) => setInput(e.target.value)} />
      <button className="en-primary" disabled={!input.trim()}>{correct ? '下一词' : '检查'}</button>
      {!correct && <button type="button" disabled={hints >= item.word.length} onClick={() => setHints(hints + 1)}>提示字母</button>}
    </form>
    {mistake && !correct && <div role="status">你写的是　{Array.from(mistake).map((c, i) =>
      <span key={i} className={c.toLowerCase() !== id[i] ? 'en-error' : ''}>{c}</span>)}
      <p>正确拼写　<strong>{item.word}</strong>　请重新输入。</p></div>}
    {correct && <p className="en-ok" role="status">{mistake || hints ? '已练习，将安排复习。' : '拼写正确！'}</p>}
    <Star id={id} />
  </div>

  return <div className="en-stack">
    <div className="en-row"><span className="en-muted">先回忆单词的含义</span><Star id={id} /></div>
    <div className="en-headword"><h2 lang="en">{item.word}</h2>
      {item.phonetic && <p className="en-muted">/{item.phonetic}/</p>}
    </div>
    {revealed ? <>
      <Definition item={item} />
      <div className="en-bar">
        <button onClick={() => answer('again')}>不认识 · 再练</button>
        <button onClick={() => answer('unsure')}>模糊 · 10 分钟后</button>
        <button className="en-primary" onClick={() => answer('known')}>认识</button>
      </div>
    </> : <button className="en-primary" onClick={() => reveal(true)}>查看释义</button>}
  </div>
}

export function Today() {
  const { state, update, now } = useStudy()
  const [choosing, setChoosing] = useState(false)
  const plan = bookPlan(state, state.book, now)
  const learned = plan.ids.length - plan.fresh.length
  return <>
    <section className="en-card en-current">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 6C9 4 6 4 2 4v15c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2Zm0 0v15" />
      </svg>
      <div><h2>{state.book}</h2><p className="en-muted">本书已学 {learned} / {plan.ids.length} 词</p></div>
      <button aria-haspopup="dialog" onClick={() => setChoosing(true)}>切换词书</button>
      <progress value={learned} max={plan.ids.length || 1} aria-label="本书进度" />
    </section>
    <Session key={state.book} {...plan} />
    {choosing && <Bookshelf close={() => setChoosing(false)} choose={(book) => {
      if (book !== state.book) update((s) => ({ ...s, book }))
      setChoosing(false)
    }} />}
  </>
}

function Session({ ids, fresh, due, day, remaining, plan, goal }: ReturnType<typeof bookPlan>) {
  const { state, update } = useStudy()
  const lesson = state.lessons[state.book]
  const [active, setActive] = useState(Boolean(lesson))

  function start(mode: Mode) {
    const queue = mode === '拼写' ? shuffled(ids).slice(0, 5) : mode === '复习' ? due.slice(0, 5) : plan
    if (!queue.length) return
    update((s) => setLesson(s, { mode, ids: queue, index: 0, correct: 0 }))
    setActive(true)
  }

  function answer(rating: Rating) {
    update((s) => {
      if (!lesson || s.lessons[s.book] !== lesson) return s
      const { index, ids, mode, correct } = lesson
      const id = ids[index]
      const next = recordAnswer(s, id, rating, mode === '拼写')
      const retry = rating === 'again' && ids.indexOf(id) === index
      return setLesson(next, { mode, index: index + 1, ids: retry ? [...ids, id] : ids,
        correct: correct + Number(rating === 'known' || rating === 'right') })
    })
  }

  function finish() {
    setActive(false)
    update((s) => setLesson(s))
  }

  if (active && lesson) {
    const id = lesson.ids[lesson.index]
    return <section className="en-card en-stack">
      <div className="en-row">
        <h2>{lesson.mode} · {Math.min(lesson.index + 1, lesson.ids.length)} / {lesson.ids.length}</h2>
        {id && <button onClick={() => setActive(false)}>稍后继续</button>}
      </div>
      <progress value={lesson.index} max={lesson.ids.length} aria-label="本组进度" />
      {id ? <Card key={lesson.index + ':' + id} id={id} spelling={lesson.mode === '拼写'} answer={answer} />
        : <><h2>本组完成</h2><p>独立答对或记住 {lesson.correct} 次，共作答 {lesson.index} 次。</p>
          <button className="en-primary" onClick={finish}>返回今日学习</button></>}
    </section>
  }
  return <div className="en-card en-stack en-today">
      <div className="en-row">
        <h2>今日计划</h2>
        <label className="en-picker">本书每日新词
          <select value={goal} onChange={(e) => { const value = Number(e.target.value); update((s) => ({ ...s, goals:{...s.goals,[s.book]:value} })) }}>
            {[5, 10, 15, 20, 30, 50].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
      </div>
      <div className="en-metrics">
        <div>今日新词<strong>{day.fresh} / {goal}</strong></div>
        <div>到期复习<strong>{due.length}</strong></div>
        <div>今日复习<strong>{day.reviews} 次</strong></div>
      </div>
      <progress value={Math.min(day.fresh, goal)} max={goal} aria-label="新词目标" />
      {lesson ? <div className="en-bar">
        <button className="en-primary" onClick={() => setActive(true)}>继续{lesson.mode} · {lesson.index}/{lesson.ids.length}</button>
        <button onClick={finish}>结束本组</button>
      </div> : <>
        <div className="en-bar">
          <button className="en-primary" disabled={!plan.length} onClick={() => start('记忆')}>开始学习{plan.length ? ' · ' + plan.length + ' 词' : ''}</button>
          <button disabled={!due.length} onClick={() => start('复习')}>只复习</button>
          <button disabled={!ids.length} onClick={() => start('拼写')}>拼写练习</button>
        </div>
        <p className="en-muted">{!ids.length ? '这本词书暂无词条，可以切换词书或到「词典与词库」添加。'
          : !remaining ? '本书今日新词目标已完成，可以继续复习或练习拼写。'
          : !fresh.length ? '本书新词已学完，可以切换词书。' : '只学习本书的单词。切换词书后，本组进度会自动保留。'}</p>
      </>}
    </div>
}
