import { useEffect, useRef, useState } from 'react'
import { bookGroups, personalBooks } from './dictionary'
import { bookPlan, useStudy } from './study'

const categories = [...bookGroups, personalBooks]

export function Bookshelf({ close, choose }: { close: () => void; choose: (book: string) => void }) {
  const { state, now } = useStudy()
  const [filter, setFilter] = useState('全部')
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return <dialog className="en-card en-shelf" aria-labelledby="shelf-title" ref={ref} onCancel={close}>
    <div className="en-row"><h2 id="shelf-title">选择词书</h2>
      <button onClick={close} aria-label="关闭词书选择">关闭</button>
    </div>
    <p className="en-muted">每本书单独保存学习位置，重复的单词共享记忆记录。</p>
    <div className="en-bar en-book-filters" role="group" aria-label="词书分类">
      {['全部', ...categories.map((group) => group.title)].map((title) =>
        <button key={title} aria-pressed={filter === title} onClick={() => setFilter(title)}>{title}</button>)}
    </div>
    {categories.filter(({ title }) => filter === '全部' || filter === title).map(({ title, names }) => <section key={title}>
      <h3>{title}</h3>
      {title === '变压器' && <p className="en-muted">「变压器与电气」含基础词和全部专题，也可单选专题学习。</p>}
      <div className="en-books">
        {names.map((name) => {
          const { ids, fresh, due } = bookPlan(state, name, now)
          const learned = ids.length - fresh.length
          const lesson = state.lessons[name]
          const current = name === state.book
          return <button key={name} aria-pressed={current} onClick={() => choose(name)}>
            <span className="en-row"><strong>{name}</strong>
              {current ? <small>当前</small> : lesson && lesson.index < lesson.ids.length && <small>可续学</small>}
            </span>
            <progress aria-label={name + '学习进度'} max={ids.length || 1} value={learned} />
            <span className="en-row en-muted">{ids.length ? <>{learned} / {ids.length} 词
              {due.length > 0 && <span>{due.length} 待复习</span>}</> : '暂无词条'}</span>
          </button>
        })}
      </div>
    </section>)}
  </dialog>
}
