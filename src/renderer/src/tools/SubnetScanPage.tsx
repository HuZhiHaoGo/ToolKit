import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FeatureGuide } from '../components/FeatureGuide'
import { parseSubnet, subnetScanSize, type SubnetEntry, type SubnetScanResult } from '../../../shared/subnet-scan'
import { addressChange, readFixedAddresses, readSnapshot, saveFixedAddresses, saveSnapshot, validFixedIp, type FixedAddresses, type ScanSnapshot } from './subnet-records'
import './subnet-scan.css'

type Filter = 'all' | 'fixed' | 'changes' | SubnetEntry['status']
type ScanState = SubnetScanResult | { status: 'idle' } | { status: 'scanning'; checked: number }

const labels = {
  all: '全部', candidate: '候选地址', occupied: '发现占用', reserved: '保留地址', unknown: '未确认', fixed: '固定地址', changes: '与上次结果比较'
}
const filters: Filter[] = ['candidate', 'occupied', 'fixed', 'reserved', 'unknown', 'all', 'changes']
const changeLabels = { newlyOccupied: '新发现占用', noLongerResponding: '此前有响应，本次无响应' }
const details: Record<string, string> = {
  network: '网段地址', broadcast: '广播地址', local: '本机 IP', gateway: '网关',
  'no-reply': '未发现 ARP 响应', 'probe-error': '查询失败，请复核'
}

export function SubnetScanPage() {
  const [range, setRange] = useState('')
  const [state, setState] = useState<ScanState>({ status: 'idle' })
  const [filter, setFilter] = useState<Filter>('candidate')
  const [copyStatus, setCopyStatus] = useState('')
  const [previous, setPrevious] = useState<ScanSnapshot | null>(null)
  const [snapshotError, setSnapshotError] = useState('')
  const [fixed, setFixed] = useState<FixedAddresses | null>(() => {
    try { return readFixedAddresses() } catch { return null }
  })
  const [editIp, setEditIp] = useState('')
  const [editName, setEditName] = useState('')
  const [editMessage, setEditMessage] = useState('')
  const editor = useRef<HTMLDetailsElement>(null)
  const nameField = useRef<HTMLInputElement>(null)
  const running = useRef(false)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    const unsubscribe = window.subnetScan.onProgress((checked) => {
      setState((previous) => previous.status === 'scanning' ? { status: 'scanning', checked } : previous)
    })
    return () => {
      mounted.current = false
      unsubscribe()
      if (running.current) void window.subnetScan.cancel().catch(() => {})
    }
  }, [])

  async function scan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (running.current) return
    setCopyStatus('')
    if (!parseSubnet(range)) {
      setState({ status: 'error', message: '请输入类似 192.168.10.* 或 192.168.10.0/24 的 IPv4 网段。' })
      return
    }

    running.current = true
    setState({ status: 'scanning', checked: 0 })
    setFilter('candidate')
    try {
      const result = await window.subnetScan.start(range)
      if (!mounted.current) return
      if (result.status === 'done') {
        setSnapshotError('')
        try { setPrevious(readSnapshot(result.network)) } catch {
          setPrevious(null)
          setSnapshotError('无法读取上次检查结果。')
        }
        try { saveSnapshot(result.network, result.entries) } catch {
          setSnapshotError('本次检查结果无法保存，下次比较时将使用此前保存的结果。')
        }
      }
      setState(result)
    } catch {
      if (mounted.current) setState({ status: 'error', message: '无法完成网段检查，请重试。' })
    } finally {
      running.current = false
    }
  }

  async function copy(entries: SubnetEntry[]) {
    try {
      await navigator.clipboard.writeText(entries.map((entry) => entry.ip).join('\n'))
      setCopyStatus(`已复制 ${entries.length} 个候选地址。`)
    } catch {
      setCopyStatus('无法访问剪贴板，请手动选择地址复制。')
    }
  }

  const busy = state.status === 'scanning'
  const entries = state.status === 'done' ? state.entries : []
  function matches(entry: SubnetEntry, tab: Filter) {
    if (tab === 'candidate') return fixed !== null && entry.status === 'candidate' && !fixed[entry.ip]
    if (tab === 'fixed') return Boolean(fixed?.[entry.ip])
    if (tab === 'changes') return Boolean(addressChange(entry, previous))
    return tab === 'all' || entry.status === tab
  }
  const candidates = entries.filter((entry) => matches(entry, 'candidate'))
  const visible = entries.filter((entry) => matches(entry, filter))

  function editAddress(ip: string) {
    setEditIp(ip)
    setEditName(fixed?.[ip] ?? '')
    setEditMessage('')
    if (editor.current) editor.current.open = true
    nameField.current?.focus()
  }

  function updateFixed(ip: string, name: string | null) {
    if (!fixed) return
    if (!validFixedIp(ip) || name === '') {
      setEditMessage('请填写有效的 /24 主机地址和设备名称。')
      return
    }
    const next = { ...fixed }
    if (name === null) delete next[ip]
    else next[ip] = name
    try {
      saveFixedAddresses(next)
      setFixed(next)
      setEditIp('')
      setEditName('')
      setEditMessage(name === null ? `已移除 ${ip} 的标记。` : `已保存 ${ip} · ${name}。`)
      setCopyStatus('')
    } catch { setEditMessage('未能保存固定地址，请重试。') }
  }

  return (
    <section className="tool subnet-tool" aria-labelledby="subnet-title">
      <header className="feature-heading">
        <div>
          <h1 id="subnet-title">网段 IP 检查</h1>
          <p>检查本地 IPv4 网段，找出暂未发现占用的候选地址。</p>
        </div>
        <FeatureGuide steps={[
          '输入本机网卡能直接连通的 /24 网段，例如 192.168.10.*。只检查有权限的网络。',
          '点击「开始检查」，自动排除网络地址、广播地址、本机 IP 和网关。',
          '在「固定地址」中填写 IP 和设备名称，也可以点结果表中的 IP 编辑。固定地址保存在本机，会自动排除在候选和复制清单之外。',
          '同一网段完成两次检查后，可比较有响应与无响应之间的变化。查询失败或保留地址不参与变化统计。',
          '候选地址仅代表暂未发现占用。分配前请核对 DHCP 租约、保留地址和已有静态 IP。'
        ]} />
      </header>
      <section className="tool-panel subnet-input">
      <form onSubmit={scan} noValidate>
        <label htmlFor="subnet-range">IPv4 网段</label>
        <div className="subnet-controls">
          <input id="subnet-range" type="text" value={range} placeholder="192.168.10.*" maxLength={20}
            autoComplete="off" spellCheck={false} onChange={(event) => setRange(event.target.value)} disabled={busy} />
          {busy ? (
            <button type="button" onClick={() => void window.subnetScan.cancel().catch(() => {})}>取消检查</button>
          ) : <button type="submit" className="subnet-primary">开始检查</button>}
        </div>
        {state.status === 'scanning' && (
          <div className="subnet-progress">
            <p>正在检查　{state.checked} / {subnetScanSize}</p>
            <progress value={state.checked} max={subnetScanSize} aria-label="IP 检查进度" />
          </div>
        )}
        {state.status === 'cancelled' && <p className="subnet-status" role="status">检查已取消。</p>}
        {state.status === 'error' && <p className="error" role="alert">{state.message}</p>}
      </form>
      {fixed === null ? <p role="alert" className="error">无法读取固定地址清单，候选地址和复制功能暂不可用。</p> : (
        <details ref={editor} className="fixed-editor">
          <summary>管理固定地址（{Object.keys(fixed).length}）</summary>
          <form className="subnet-controls" onSubmit={(event) => { event.preventDefault(); updateFixed(editIp.trim(), editName.trim()) }}>
            <label>IP 地址<input value={editIp} maxLength={15} placeholder="192.168.10.25"
              onChange={(event) => { setEditIp(event.target.value); setEditMessage('') }} /></label>
            <label>设备名称<input ref={nameField} value={editName} maxLength={64} placeholder="例如：车间 PLC"
              onChange={(event) => { setEditName(event.target.value); setEditMessage('') }} /></label>
            <button type="submit">保存标记</button>
          </form>
          {Object.entries(fixed).length > 0 && <ul>{Object.entries(fixed).map(([ip, name]) => <li key={ip}>
            <span>{ip} · {name}</span>
            <button type="button" aria-label={`编辑 ${ip}`} onClick={() => editAddress(ip)}>编辑</button>
            <button type="button" aria-label={`移除 ${ip} 的标记`} onClick={() => updateFixed(ip, null)}>移除</button>
          </li>)}</ul>}
          {editMessage && <p className="subnet-status" role="status">{editMessage}</p>}
        </details>
      )}
      </section>

      {state.status === 'done' && (
        <section className="tool-panel subnet-results" aria-labelledby="subnet-result-title">
          <div className="subnet-result-heading">
            <h2 id="subnet-result-title">{state.network} 检查结果</h2>
            {candidates.length > 0 && <button type="button" onClick={() => void copy(candidates)}>复制候选 IP</button>}
          </div>
          <div className="subnet-filters" role="group" aria-label="筛选结果">
            {filters.map((item) => (
              <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}
                disabled={item === 'changes' && !previous}>
                {labels[item]} {(item !== 'changes' || previous) && entries.filter((entry) => matches(entry, item)).length}
              </button>
            ))}
          </div>
          {previous ? <p className="subnet-baseline">对比 {new Date(previous.at).toLocaleString('zh-CN', { hour12: false })} 的检查结果</p>
            : <p className="subnet-baseline">此网段暂无可比较的上次结果。</p>}
          {snapshotError && <p role="alert" className="error">{snapshotError}</p>}
          {copyStatus && <p className="subnet-status" role="status">{copyStatus}</p>}
          {visible.length > 0 ? (
            <div className="subnet-table-wrap" tabIndex={0} aria-label="地址结果表格">
              <table className="subnet-table">
                <thead><tr><th scope="col">IP 地址</th><th scope="col">状态</th><th scope="col">依据</th></tr></thead>
                <tbody>
                  {visible.map((entry) => {
                    const change = addressChange(entry, previous)
                    const name = fixed?.[entry.ip]
                    const statusLabel = entry.status === 'candidate' && (name || !fixed)
                      ? (name ? '固定地址' : '无响应') : labels[entry.status]
                    return <tr key={entry.ip}>
                      <td>{fixed && validFixedIp(entry.ip) ? <button type="button" className="subnet-ip" title="编辑固定地址标记"
                        onClick={() => editAddress(entry.ip)}>{entry.ip}</button> : entry.ip}
                        {name && <small>{name}</small>}</td>
                      <td>{statusLabel}{change && <small className={`subnet-change ${change}`}>{changeLabels[change]}</small>}</td>
                      <td>{details[entry.detail] ?? entry.detail}</td>
                    </tr>
                  })}
                </tbody>
              </table>
            </div>
          ) : <p className="subnet-status">{filter === 'changes' ? '两次检查之间没有发现响应状态变化。' : '此类别暂无地址。'}</p>}
        </section>
      )}
    </section>
  )
}
