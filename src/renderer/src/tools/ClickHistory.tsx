import { useEffect, useState } from 'react'
import { clickHistoryLimit, type ClickRecord } from '../../../shared/auto-clicker'

const formatTime = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
})

export function ClickHistory() {
  const [records, setRecords] = useState<ClickRecord[]>([])
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    let active = true
    const unsubscribe = window.autoClicker.onClick((record) => {
      setRecords((current) => {
        const latest = current.at(-1)
        return latest && latest.id >= record.id ? current : [...current, record].slice(-clickHistoryLimit)
      })
    })
    void window.autoClicker.getHistory().then((history) => {
      if (active) {
        const latestId = history.at(-1)?.id ?? 0
        setRecords((current) => history.concat(current.filter((item) => item.id > latestId)).slice(-clickHistoryLimit))
      }
    }).catch(() => {
      if (active) setLoadFailed(true)
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  return (
    <section className="tool-panel click-history" aria-labelledby="click-history-title">
      <header className="click-history-heading">
        <h2 id="click-history-title">点击记录</h2>
        <p>本次运行 · 最近 {records.length} 条</p>
      </header>
      {loadFailed && <p className="error" role="alert">无法读取已有记录。</p>}
      {records.length === 0 ? (
        <p className="click-history-empty">暂无自动点击记录</p>
      ) : (
        <table aria-labelledby="click-history-title">
          <thead>
            <tr><th scope="col">点击时间</th><th scope="col">X</th><th scope="col">Y</th></tr>
          </thead>
          <tbody>
            {records.slice().reverse().map((record) => (
              <tr key={record.id}>
                <td><time dateTime={new Date(record.timestamp).toISOString()}>{formatTime.format(record.timestamp)}</time></td>
                <td>{record.x}</td>
                <td>{record.y}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
