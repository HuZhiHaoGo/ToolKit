import { useState } from 'react'
import { groups, Icon, tools } from './catalog'
import type { Preferences } from './preferences'

export function Home({
  prefs,
  open,
  favorite
}: {
  prefs: Preferences
  open: (id: string) => void
  favorite: (id: string) => void
}) {
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const found = tools.filter(
    (t) =>
      (!filter || filter === t.group) &&
      [t.label, t.detail, t.category, t.id].join(' ').toLowerCase().includes(query)
  )
  function cards(ids: string[]) {
    return (
      <div className="hub-grid">
        {ids.map((id) => {
          const t = tools.find((item) => item.id === id)!
          const saved = prefs.favorites.includes(id)
          return (
            <div className="hub-item" key={id} data-tone={t.group}>
              <button className="hub-open" onClick={() => open(id)}>
                <span className="hub-icon">
                  <Icon name={t.icon} size={22} />
                </span>
                <span>
                  <b>{t.label}</b>
                  <small>{t.detail}</small>
                </span>
              </button>
              <button
                className="hub-star"
                aria-label={(saved ? '取消收藏' : '收藏') + t.label}
                title={saved ? '取消收藏' : '收藏'}
                aria-pressed={saved}
                onClick={() => favorite(id)}
              >
                <Icon name="star" size={16} />
              </button>
            </div>
          )
        })}
      </div>
    )
  }
  return (
    <section className="hub">
      <div className="hub-top">
        <h1>工具箱</h1>
        <label>
          <Icon name="search" />
          <input
            type="search"
            aria-label="搜索工具"
            placeholder="搜索工具或关键词"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setFilter('')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && found.length) open(found[0].id)
            }}
          />
        </label>
      </div>
      {!query && (
        <>
          <h2>我的收藏</h2>
          {prefs.favorites.length ? cards(prefs.favorites) : <p>点击工具右上角的星标即可收藏。</p>}
          {prefs.recent.length > 0 && (
            <>
              <h2>最近使用</h2>
              <div className="hub-recent">
                {prefs.recent.map((id) => (
                  <button key={id} onClick={() => open(id)}>
                    {tools.find((t) => t.id === id)?.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
      <h2>
        {query ? '搜索结果' : '全部工具'} <small>{found.length}</small>
      </h2>
      <div className="hub-tabs">
        {[{ id: '', label: '全部' }, ...groups].map((g) => (
          <button key={g.id} aria-pressed={filter === g.id} onClick={() => setFilter(g.id)}>
            {g.label}
          </button>
        ))}
      </div>
      {found.length ? cards(found.map((t) => t.id)) : <p>没有匹配的工具，请换一个关键词。</p>}
    </section>
  )
}
