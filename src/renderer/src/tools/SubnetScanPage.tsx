import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FeatureGuide } from '../components/FeatureGuide'
import { parseSubnet, subnetScanSize, type SubnetEntry, type SubnetScanResult } from '../../../shared/subnet-scan'
import './subnet-scan.css'

type Filter = 'all' | SubnetEntry['status']
type ScanState = SubnetScanResult | { status: 'idle' } | { status: 'scanning'; checked: number }

const labels = {
  all: '全部', candidate: '候选地址', occupied: '发现占用', reserved: '保留地址', unknown: '未确认'
}
const filters: Filter[] = ['candidate', 'occupied', 'reserved', 'unknown', 'all']
const details: Record<string, string> = {
  network: '网段地址', broadcast: '广播地址', local: '本机 IP', gateway: '网关',
  'no-reply': '未发现 ARP 响应', 'probe-error': '查询失败，请复核'
}

export function SubnetScanPage() {
  const [range, setRange] = useState('')
  const [state, setState] = useState<ScanState>({ status: 'idle' })
  const [filter, setFilter] = useState<Filter>('candidate')
  const [copyStatus, setCopyStatus] = useState('')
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
      if (mounted.current) setState(result)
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
  const candidates = entries.filter((entry) => entry.status === 'candidate')
  const visible = entries.filter((entry) => filter === 'all' || entry.status === filter)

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
          '候选地址仅代表暂未发现占用。分配前请核对 DHCP 租约、保留地址和已有静态 IP。'
        ]} />
      </header>
      <form className="tool-panel" onSubmit={scan} noValidate>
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

      {state.status === 'done' && (
        <section className="tool-panel subnet-results" aria-labelledby="subnet-result-title">
          <div className="subnet-result-heading">
            <h2 id="subnet-result-title">{state.network} 检查结果</h2>
            {candidates.length > 0 && <button type="button" onClick={() => void copy(candidates)}>复制候选 IP</button>}
          </div>
          <div className="subnet-filters" role="group" aria-label="筛选结果">
            {filters.map((item) => (
              <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}>
                {labels[item]} {item === 'all' ? entries.length : entries.filter((entry) => entry.status === item).length}
              </button>
            ))}
          </div>
          {copyStatus && <p className="subnet-status" role="status">{copyStatus}</p>}
          {visible.length > 0 ? (
            <div className="subnet-table-wrap" tabIndex={0} aria-label="地址结果表格">
              <table className="subnet-table">
                <thead><tr><th scope="col">IP 地址</th><th scope="col">状态</th><th scope="col">依据</th></tr></thead>
                <tbody>
                  {visible.map((entry) => (
                    <tr key={entry.ip}>
                      <td>{entry.ip}</td><td>{labels[entry.status]}</td><td>{details[entry.detail] ?? entry.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="subnet-status">此类别暂无地址。</p>}
        </section>
      )}
    </section>
  )
}
