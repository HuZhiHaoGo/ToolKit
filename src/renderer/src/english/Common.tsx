import { bookGroups, personalBooks, type Word } from './dictionary'
import { useStudy } from './study'

export function BookOptions({ personal = false }: { personal?: boolean }) {
  const groups = personal ? [...bookGroups, personalBooks] : bookGroups
  return groups.map(({ title, names }) => <optgroup key={title} label={title}>
    {names.map((name) => <option key={name}>{name}</option>)}
  </optgroup>)
}

export function BookPicker({ book, count, onChange }: { book: string; count: number; onChange: (book: string) => void }) {
  return <label className="en-picker">词书
    <select value={book} onChange={(e) => onChange(e.target.value)}>
      <BookOptions personal />
    </select>
    <span>{count.toLocaleString()} 词</span>
  </label>
}

export function Star({ id }: { id: string }) {
  const { state, update } = useStudy()
  const saved = state.stars.includes(id)
  return <button type="button" aria-pressed={saved} onClick={() => update((s) => ({
    ...s, stars: saved ? s.stars.filter((key) => key !== id) : [id, ...s.stars]
  }))}>{saved ? '★ 已加入生词本' : '☆ 加入生词本'}</button>
}

export function Definition({ item }: { item: Word }) {
  return <div className="en-meaning">
    <strong>{item.meaning}</strong>
    {item.alternatives?.map(v=><p className="en-muted" key={v.domain}>{v.domain} · {v.meaning}</p>)}
    {item.forms && <p className="en-muted">变形　{item.forms.split(',').join(' · ')}</p>}
    {item.example && <blockquote><p lang="en">{item.example}</p><p>{item.translation}</p></blockquote>}
  </div>
}

export function WordDetail({ id, book }: { id: string; book?:string }) {
  const { dict } = useStudy()
  const item = dict.get(id,book)
  return <div className="en-detail">
    <div className="en-row"><h2 lang="en">{item.word}</h2><Star id={id} /></div>
    {item.phonetic && <p className="en-muted">/{item.phonetic}/</p>}
    <Definition item={item} />
  </div>
}
