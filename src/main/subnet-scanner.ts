import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { createInterface } from 'node:readline'
import { parseSubnet, subnetScanSize, type SubnetEntry, type SubnetScanResult } from '../shared/subnet-scan'

type StopReason = 'cancelled' | 'timeout'
type ActiveScan = { child: ChildProcessWithoutNullStreams; reason?: StopReason }

const scanErrors: Partial<Record<number, string>> = {
  2: '网段格式无效，请输入类似 192.168.10.* 的网段。',
  3: '该 /24 网段未完整落在本机已连接的 IPv4 网卡范围内。请确认连接和子网掩码。',
  4: '检查期间本机网络发生变化。请确认连接后重试。'
}

function parseRow(line: string, prefix: string): [number, SubnetEntry] | undefined {
  const columns = line.split('\t')
  if (columns.length !== 3) return
  const [ip, status, detail] = columns
  if (!ip.startsWith(prefix)) return
  const suffix = ip.slice(prefix.length)
  if (!/^(?:0|[1-9]\d{0,2})$/.test(suffix) || Number(suffix) >= subnetScanSize) return
  if (status === 'occupied' && /^(?:[\dA-F]{2}-){5}[\dA-F]{2}$/.test(detail) ||
    status === 'reserved' && /^(network|broadcast|local|gateway)$/.test(detail) ||
    status === 'candidate' && detail === 'no-reply' || status === 'unknown' && detail === 'probe-error') {
    return [Number(suffix), { ip, status, detail }]
  }
}

export class SubnetScanner {
  private active?: ActiveScan

  async start(executable: string, input: unknown, onProgress: (checked: number) => void): Promise<SubnetScanResult> {
    const subnet = parseSubnet(input)
    if (!subnet) return { status: 'error', message: scanErrors[2]! }
    if (this.active) return { status: 'error', message: '已有检查正在进行，请等待或取消后重试。' }

    const child = spawn(executable, [subnet.network], { windowsHide: true })
    const scan: ActiveScan = { child }
    this.active = scan
    return new Promise((resolve) => {
      const rows = new Map<number, SubnetEntry>()
      let launchFailed = false
      const deadline = setTimeout(() => this.stop('timeout'), 120_000)
      const lines = createInterface({ input: child.stdout })
      child.stderr.resume()
      lines.on('error', () => { launchFailed = true })
      lines.on('line', (line) => {
        const row = parseRow(line, subnet.prefix)
        if (!row || rows.has(row[0]) || scan.reason) return
        rows.set(...row)
        if (rows.size % 8 === 0) onProgress(rows.size)
      })
      child.once('error', () => { launchFailed = true })
      child.once('close', (code) => {
        clearTimeout(deadline)
        this.active = undefined
        if (scan.reason === 'cancelled') resolve({ status: 'cancelled' })
        else if (scan.reason === 'timeout') resolve({ status: 'error', message: '检查超时，请确认网卡连接后重试。' })
        else if (launchFailed) resolve({ status: 'error', message: '无法启动 Windows 网段检查组件。' })
        else if (code !== 0 || rows.size !== subnetScanSize) {
          resolve({ status: 'error', message: scanErrors[code ?? -1] ?? '检查未完成，没有生成候选地址列表。' })
        } else {
          const entries = [...rows].sort(([left], [right]) => left - right).map(([, entry]) => entry)
          resolve({ status: 'done', network: `${subnet.network}/24`, entries })
        }
      })
    })
  }

  cancel(): void {
    this.stop('cancelled')
  }

  private stop(reason: StopReason): void {
    if (!this.active || this.active.reason) return
    this.active.reason = reason
    this.active.child.kill()
  }
}
