import { useMemo, useState } from 'react'
import { books, dictionaryKeys, keyOf, library, parseImport, type Word } from './dictionary'
import { useStudy, wordList } from './study'
import { BookOptions, WordDetail } from './Common'
import license from './ECDICT-LICENSE.txt?raw'

function exportWords(words: Word[], name: string) {
  const file = new Blob([JSON.stringify(words, null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = name + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

export function DictionaryPage({ onStudy }: { onStudy: () => void }) {
  const { state, update, dict } = useStudy()
  const [tab, setTab] = useState('离线词典')
  const [query, setQuery] = useState('')
  const [selected, select] = useState('')
  const [limit, setLimit] = useState(30)
  const [raw, setRaw] = useState('')
  const [notice, setNotice] = useState('')
  const [preview, setPreview] = useState<Word[]>([])
  const [book, setBook] = useState(books[state.book] ? state.book : '综合进阶')
  const [edit, setEdit] = useState<Word>()
  const [error, setError] = useState('')
  const custom = tab === '自定义'
  const domain = tab === '内置词书' ? book : undefined
  const source = useMemo(() => {
    if (tab !== '离线词典') return wordList(state, tab === '内置词书' ? book : tab)
    return [...dict.own.keys()].filter((id) => !library.has(id)).concat(dictionaryKeys)
  }, [dict, tab, book, state])

  const found = useMemo(() => {
    const q = keyOf(query)
    if (!q) return source
    const exact = dict.find(q)
    const first: string[] = [], rest: string[] = []
    const chinese = /[一-龥]/.test(q)
    for (const id of source) {
      if (id === exact) first.unshift(id)
      else if (id.startsWith(q)) first.push(id)
      else if (chinese) {
        const item=dict.get(id,domain)
        if(item.meaning.includes(q)||item.alternatives?.some(v=>v.meaning.includes(q)))rest.push(id)
      } else if (id.includes(q)) rest.push(id)
    }
    return first.concat(rest)
  }, [source, query, dict, domain])
  const focus = selected && found.includes(selected) ? selected : query ? found[0] : ''
  function reset() { setQuery(''); select(''); setLimit(30); setEdit(undefined); setNotice(''); setError('') }

  function validate(value: string) {
    setError('')
    setNotice('')
    setPreview([])
    try { setPreview(parseImport(value)) }
    catch (e) { setError(e instanceof SyntaxError ? 'JSON 格式有误，请检查文件。' : (e as Error).message) }
  }
  function merge(items: Word[]) {
    update((s) => {
      const result = new Map(s.custom.map((w) => [keyOf(w.word), w]))
      for (const item of items) result.set(keyOf(item.word), item)
      return { ...s, custom: [...result.values()] }
    })
    reset()
    setNotice('已保存 ' + items.length + ' 个词。')
    setRaw('')
    setPreview([])
  }
  function remove(id: string) {
    if (!window.confirm('移除「' + id + '」的自定义词条？有内置释义时将恢复原释义，独有词条将同时清除该词的进度。')) return
    update((s) => {
      const custom = s.custom.filter((w) => keyOf(w.word) !== id)
      if (library.has(id)) return { ...s, custom }
      const words = { ...s.words }
      delete words[id]
      return { ...s, custom, words, stars: s.stars.filter((v) => v !== id) }
    })
    reset()
  }
  return <>
    <div className="en-bar en-tabs">
      {['离线词典', '内置词书', '生词本', '错词本', '自定义'].map((t) =>
        <button key={t} aria-pressed={tab === t} onClick={() => { reset(); setTab(t) }}>{t}</button>)}
    </div>
    {custom && <section className="en-card en-stack">
      <h2>添加或导入词条</h2>
      <p className="en-muted">每行填英文、释义、英文例句、例句译文，后两列可省略。用制表符、逗号或 | 分隔，也可粘贴 Excel 两列。只填英文时尝试匹配内置释义。</p>
      <textarea rows={4} value={raw} onChange={(e) => { setRaw(e.target.value); setPreview([]); setNotice(''); setError('') }}
        aria-label="词表内容" placeholder="lead time | 交付周期 | What is the lead time? | 交付周期是多久？" />
      <div className="en-bar">
        <button className="en-primary" onClick={() => validate(raw)}>预览导入</button>
        <label className="en-file">选择 CSV / TXT / JSON
          <input type="file" accept=".txt,.csv,.tsv,.json" onChange={async (event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (!file) return
            setPreview([])
            if (file.size > 2_000_000) { setError('请选择 2 MB 以内的文件。'); return }
            try { const text = await file.text(); setRaw(text); validate(text) }
            catch { setError('文件读取失败，请选择 UTF-8 文件。') }
          }}/>
        </label>
      </div>
      {preview.length > 0 && <div className="en-stack">
        <p>去重后 {preview.length} 条，其中 {preview.filter((w) => dict.own.has(keyOf(w.word))).length} 条会更新已有自定义释义。</p>
        {preview.slice(0, 3).map((w) => <p key={w.word}>{w.word}　{w.meaning}</p>)}
        <button className="en-primary" onClick={() => merge(preview)}>确认导入</button>
      </div>}
      {error && <p role="alert" className="en-error">{error}</p>}
      {notice && <p role="status" className="en-ok">{notice}</p>}
    </section>}
    <div className="en-card en-stack">
      <div className="en-bar">
        {tab === '内置词书' && <select aria-label="浏览词书" value={book} onChange={(e) => { reset(); setBook(e.target.value) }}>
          <BookOptions />
        </select>}
        <input type="search" aria-label="搜索词库" placeholder="输入单词、词组或中文" value={query}
          onChange={(e) => { setQuery(e.target.value); select(''); setEdit(undefined); setLimit(30) }}/>
        <span className="en-muted">{found.length.toLocaleString()} 条</span>
        {tab !== '离线词典' && <button className="en-primary" disabled={!source.length} onClick={() => {
          update((s) => ({ ...s, book: tab === '内置词书' ? book : tab }))
          onStudy()
        }}>学习这本书</button>}
        {(custom || tab === '生词本') && <button disabled={!source.length} onClick={() =>
          exportWords(custom ? state.custom : source.map(id=>dict.get(id)), tab)}>导出 JSON</button>}
      </div>
      {focus && <><WordDetail id={focus} book={domain} />
        {custom && (edit ? <form className="en-stack" onSubmit={(e) => { e.preventDefault(); if (edit.meaning.trim()) merge([{ ...edit, meaning: edit.meaning.trim() }]) }}>
          <label>中文释义<input value={edit.meaning} onChange={(e) => setEdit({ ...edit, meaning: e.target.value })} required /></label>
          <label>英文例句<input value={edit.example ?? ''} onChange={(e) => setEdit({ ...edit, example: e.target.value })} /></label>
          <label>例句译文<input value={edit.translation ?? ''} onChange={(e) => setEdit({ ...edit, translation: e.target.value })} /></label>
          <div className="en-bar"><button className="en-primary">保存修改</button><button type="button" onClick={() => setEdit(undefined)}>取消</button></div>
        </form> : <div className="en-bar"><button onClick={() => setEdit(dict.own.get(focus))}>编辑释义</button>
          <button onClick={() => remove(focus)}>移除词条</button></div>)}
      </>}
      {!found.length && <p className="en-muted">{query ? '没有匹配结果，可以在「自定义」添加词条。' : '这里还没有词条。'}</p>}
      <div className="en-results">
        {found.slice(0, limit).map((id) => {
          const w = dict.get(id,domain)
          return <button key={id} aria-pressed={focus === id} onClick={() => { select(id); setEdit(undefined) }}>
            <b>{w.word}</b><span>{w.meaning}</span>{tab === '错词本' && <small>错 {state.words[id].errors} 次</small>}
          </button>
        })}
        {limit < found.length && <button onClick={() => setLimit(limit + 50)}>显示更多</button>}
      </div>
      <details className="en-muted"><summary>词典来源与许可 · ECDICT</summary><pre>{license}</pre></details>
    </div>
  </>
}
