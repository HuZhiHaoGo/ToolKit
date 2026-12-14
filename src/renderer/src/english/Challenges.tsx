import { useEffect, useRef, useState } from 'react'
import { shuffled } from '../practice/practice-utils'
import { books, compact, contextualWord, keyOf, type Word } from './dictionary'
import { BookPicker, Star } from './Common'
import { recordAnswer, useStudy, wordList } from './study'

const modes = {
  单词消消乐: '配对英文和释义，清空所有卡片。',
  单词还原: '把打乱的字母拼回正确的单词。',
  短语还原: '根据释义拼回专业术语和多词短语。',
  快速判断: '在 5 秒内判断中英文是否匹配。',
  记忆翻牌: '翻开两张卡片，记住它们的位置。',
  语境填空: '读懂句意，选出缺少的词。',
  句子重组: '按照中文提示还原完整英文句子。',
  易混词训练: '对照近形词，辨别它们的用法。'
}
type Game = keyof typeof modes
type Round = { game: Game; words: Word[]; pool: Word[]; started: number }
type Finish = (correct: number, elapsed: number) => void

function blank(item: Word) {
  const escaped = item.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return item.example?.replace(new RegExp('\\b' + escaped + '\\b', 'gi'), '_____')
}

function PairBoard({ round, finish }: { round: Round; finish: Finish }) {
  const { update } = useStudy()
  const flip = round.game === '记忆翻牌'
  const [cards] = useState(() => shuffled(round.words.flatMap((word) => [
    { word, label: word.word }, { word, label: compact(word.meaning) }
  ])))
  const [open, setOpen] = useState<number[]>([])
  const [done, setDone] = useState<Word[]>([])
  const [errors, setErrors] = useState<Word[]>([])
  const [turns, setTurns] = useState(0)
  useEffect(() => {
    if (open.length < 2) return
    const timer = window.setTimeout(() => setOpen([]), 850)
    return () => window.clearTimeout(timer)
  }, [open])

  function pick(i: number) {
    if (open.length === 2 || done.includes(cards[i].word)) return
    if (open[0] === i) { setOpen([]); return }
    if (!open.length) { setOpen([i]); return }
    const a = cards[open[0]].word, b = cards[i].word
    setTurns(turns + 1)
    if (a !== b) {
      setOpen([open[0], i])
      setErrors([...new Set([...errors, a, b])])
      return
    }
    setOpen([])
    setDone([...done, a])
    const correct = !errors.includes(a)
    update((s) => recordAnswer(s, keyOf(a.word), correct ? 'right' : 'wrong'))
    if (done.length + 1 === round.words.length) {
      finish(round.words.length - errors.length, performance.now() - round.started)
    }
  }
  return <>
    <div className="en-row"><span>配对 {done.length} / {round.words.length}</span><span>尝试 {turns} 次</span></div>
    <div className="en-pairs">
      {cards.map((card, i) => <button key={i} onClick={() => pick(i)} disabled={done.includes(card.word)}
        aria-pressed={open.includes(i)} className={open.length === 2 && open.includes(i) ? 'en-miss' : ''}>
        {flip && !open.includes(i) && !done.includes(card.word) ? '？' : card.label}
      </button>)}
    </div>
    <p role="status">{open.length === 2 ? '这两张不匹配，再试一次。' : modes[round.game]}</p>
  </>
}

function piecesFor(word: Word, game: Game) {
  if (game === '短语还原') return word.word.split(/\s+/)
  if (game === '单词还原') return [...word.word.toLowerCase()]
  if (game === '句子重组') return word.example!.trim().split(/\s+/)
  return []
}

function Question({ item, round, next }: { item: Word; round: Round; next: (correct: boolean) => void }) {
  const { update } = useStudy()
  const [answer, setAnswer] = useState<boolean>()
  const [timedOut, setTimedOut] = useState(false)
  const [order, setOrder] = useState<number[]>([])
  const { game, pool } = round
  const id = keyOf(item.word)
  const quick = game === '快速判断'
  const sentence = game === '句子重组'
  const confusion = game === '易混词训练'
  const [pieces] = useState(() => {
    const original = piecesFor(item, game)
    const parts = shuffled(original)
    if (parts.length > 1 && parts.join(' ') === original.join(' ')) parts.push(parts.shift()!)
    return parts
  })
  const [options] = useState(() => {
    if (confusion) {
      const position = books.易混词.indexOf(id)
      return shuffled([item, contextualWord(books.易混词[position ^ 1],'易混词')!])
    }
    const others = shuffled(pool.filter((w) => w.word !== item.word && compact(w.meaning) !== compact(item.meaning)))
    if (quick) return [others.length && Math.random() < .5 ? others[0] : item]
    return shuffled([item, ...others.slice(0, 3)])
  })
  const [seconds, setSeconds] = useState(5)
  const [deadline] = useState(() => Date.now() + 5000)
  const locked = useRef(false)

  function grade(correct: boolean) {
    if (locked.current) return
    locked.current = true
    setAnswer(correct)
    update((s) => recordAnswer(s, id, correct ? 'right' : 'wrong', game === '单词还原'))
  }

  useEffect(() => {
    if (!quick || answer !== undefined) return
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setSeconds(left)
      if (!left) { setTimedOut(true); grade(false) }
    }, 100)
    return () => window.clearInterval(timer)
  }, [quick, answer, deadline])

  const result = order.map((i) => pieces[i]).join(sentence || game==='短语还原' ? ' ' : '')
  return <>
    {quick ? <>
      <div className="en-headword"><span>{seconds} 秒</span><h2>{item.word}</h2><p>{compact(options[0].meaning)}</p></div>
      {answer === undefined && <div className="en-bar">
        <button onClick={() => grade(options[0] === item)}>正确</button>
        <button onClick={() => grade(options[0] !== item)}>错误</button>
      </div>}
    </> : pieces.length ? <>
      <h2>{sentence ? item.translation : item.meaning}</h2>
      <div className="en-composed" lang="en">{result || (sentence || game==='短语还原' ? '依次选择单词' : '依次选择字母')}</div>
      {answer === undefined && <>
        <div className="en-bar">{pieces.map((part, i) =>
          <button key={i} disabled={order.includes(i)} onClick={() => setOrder([...order, i])}>{part}</button>)}</div>
        <div className="en-bar">
          <button onClick={() => setOrder(order.slice(0, -1))} disabled={!order.length}>撤回</button>
          <button onClick={() => setOrder([])} disabled={!order.length}>重排</button>
          <button className="en-primary" disabled={order.length !== pieces.length}
            onClick={() => grade(keyOf(result) === keyOf(sentence ? item.example! : item.word))}>检查答案</button>
        </div>
      </>}
    </> : <>
      <h2 lang="en">{blank(item)}</h2><p>{item.translation}</p>
      {answer === undefined && <div className="en-bar">
        {options.map((w) => <button key={w.word} onClick={() => grade(w === item)}>{w.word}</button>)}
      </div>}
    </>}
    {answer !== undefined && <div className="en-stack" role="status">
      <strong className={answer ? 'en-ok' : 'en-error'}>{answer ? '回答正确' : timedOut ? '时间到，已安排复习' : '已安排复习'}</strong>
      <p><b>{item.word}</b>　{item.meaning}</p>
      {confusion && options.filter((w) => w !== item).map((w) => <p key={w.word}>{w.word}　{w.meaning}</p>)}
      {item.example && <blockquote>{item.example}<p>{item.translation}</p></blockquote>}
      <div className="en-row"><Star id={id} /><button className="en-primary" onClick={() => next(answer)}>继续</button></div>
    </div>}
  </>
}

export function Challenges() {
  const { dict, state, update } = useStudy()
  const [book, setBook] = useState(state.book)
  const ids = wordList(state, book)
  const [round, setRound] = useState<Round>()
  const [index, setIndex] = useState(0)
  const [points, setPoints] = useState(0)
  const [size, setSize] = useState(5)
  const [summary, setSummary] = useState('')
  const [issue, setIssue] = useState('')
  function begin(game: Game) {
    const pairs = game === '记忆翻牌' || game === '单词消消乐'
    const source = game === '易混词训练' ? books.易混词 : ids
    let pool = shuffled(source.map((id) => game === '易混词训练' ? contextualWord(id,'易混词')! : dict.get(id,book)))
    if (game === '短语还原') pool = pool.filter(w=>w.word.includes(' '))
    if (game === '单词还原') pool = pool.filter((w) => /^[a-z]{3,16}$/i.test(w.word))
    if (game === '句子重组') pool = pool.filter((w) => w.translation && w.example && w.example.split(/\s+/).length >= 3)
    if (game === '语境填空') pool = pool.filter((w) => blank(w)?.includes('_____'))
    if (game === '易混词训练') pool.sort((a, b) =>
      (state.words[keyOf(b.word)]?.errors ?? 0) - (state.words[keyOf(a.word)]?.errors ?? 0))
    if (pairs || game === '快速判断') pool = [...new Map(pool.map((w) => [compact(w.meaning), w])).values()]
    if (pool.length < (pairs || game === '快速判断' || game === '语境填空' ? 2 : 1)) {
      setIssue('当前词书没有足够的适用题目。请切换到「综合进阶」或添加带双语例句的词条。')
      return
    }
    setIssue('')
    setSummary('')
    setPoints(0)
    setIndex(0)
    setRound({ game, words: pool.slice(0, pairs ? Math.min(8, size) : size), pool, started: performance.now() })
  }

  function finish(score: number, elapsed: number) {
    if (!round) return
    const key = round.game + ' · ' + round.words.length + ' 题'
    const best = Math.max(score, state.best[key] ?? 0)
    update((s) => ({ ...s, best: { ...s.best, [key]: best } }))
    setSummary(round.game + '　首次答对 ' + score + ' / ' + round.words.length + '　用时 ' + Math.ceil(elapsed / 1000) + ' 秒　最佳 ' + best)
    setRound(undefined)
  }

  if (!round) return <div className="en-card en-stack">
    <div className="en-row"><BookPicker book={book} count={ids.length} onChange={(value) => {
      setBook(value)
      setIssue('')
    }} /><label className="en-picker">每组
      <select value={size} onChange={(e) => setSize(Number(e.target.value))}>
        {[5, 8, 10].map((n) => <option key={n}>{n}</option>)}
      </select>题</label></div>
    {summary && <p className="en-ok" role="status">{summary}</p>}
    {issue && <p className="en-error" role="alert">{issue}</p>}
    <div className="en-choices">{(Object.keys(modes) as Game[]).map((game) =>
      <button key={game} onClick={() => begin(game)}><b>{game}</b><span>{modes[game]}</span></button>)}</div>
  </div>

  return <div className="en-card en-stack">
    <div className="en-row"><h2>{round.game}</h2><button onClick={() => setRound(undefined)}>结束练习</button></div>
    {round.game === '单词消消乐' || round.game === '记忆翻牌' ? <PairBoard round={round} finish={finish} /> : <>
      <span className="en-muted">第 {index + 1} / {round.words.length} 题　已答对 {points} 题</span>
      <Question key={index} item={round.words[index]} round={round} next={(ok) => {
        const total = points + Number(ok)
        if (index + 1 === round.words.length) finish(total, performance.now() - round.started)
        else { setPoints(total); setIndex(index + 1) }
      }} />
    </>}
  </div>
}
