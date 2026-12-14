import { useEffect, useState } from 'react'
import { groups } from './catalog'
import { exportBackup, history, restore } from './backup'
import type { Preferences } from './preferences'

export default function Settings({
  prefs,
  change,
  onRestored
}: {
  prefs: Preferences
  change: (patch: Partial<Preferences>) => void
  onRestored: () => void
}) {
  const [copies, setCopies] = useState<string[]>([])
  const [message, show] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const refresh = () =>
      void history()
        .then(setCopies)
        .catch(() => show('无法读取本机备份。'))
    refresh()
    window.addEventListener('toolkit-backup', refresh)
    return () => window.removeEventListener('toolkit-backup', refresh)
  }, [])
  async function act(job: () => Promise<void>) {
    setBusy(true)
    show('')
    try {
      await job()
      setCopies(await history())
    } catch (e) {
      show(e instanceof SyntaxError ? '文件内容有误，请选择 ToolKit 备份。' : (e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="desk">
      <h1>设置</h1>
      <section className="pane">
        <h2>启动与外观</h2>
        <label>
          启动页面
          <select value={prefs.start} onChange={(e) => change({ start: e.target.value })}>
            <option value="home">首页</option>
            {groups.map((g) => (
              <optgroup key={g.id} label={g.label}>
                {g.pages.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label>
          <input type="checkbox" checked={prefs.compact} onChange={(e) => change({ compact: e.target.checked })} />
          紧凑布局
        </label>
        <button onClick={() => change({ recent: [] })} disabled={!prefs.recent.length}>
          清空最近使用
        </button>
      </section>
      <section className="pane">
        <h2>数据备份与恢复</h2>
        <p>
          备份包含偏好设置、工作日志、设计清单、学习记录与保存的阅读材料、练习进度和本机地址记录。滴答密码、定时设置和点击记录不参与备份。
        </p>
        <label>
          <input
            type="checkbox"
            checked={prefs.autoBackup}
            onChange={(e) => change({ autoBackup: e.target.checked })}
          />
          每日启动后自动备份，保留最近 7 天的副本
        </label>
        <small>本机副本与程序数据在同一用户目录。换机前请另行导出。导出的 JSON 未加密，请妥善保管。</small>
        <div className="row">
          <button disabled={busy} className="primary" onClick={() => void act(exportBackup)}>
            导出备份
          </button>
          <label>
            从文件恢复
            <input
              type="file"
              accept=".json"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) void act(() => restore(file, onRestored))
              }}
            />
          </label>
        </div>
        {message && <p role="alert">{message}</p>}
        {copies.map((id) => (
          <div key={id} className="row">
            {id === 'before' ? '上次恢复前的副本' : id}
            <button className="right" disabled={busy} onClick={() => void act(() => restore(id, onRestored))}>
              恢复
            </button>
          </div>
        ))}
      </section>
    </section>
  )
}
