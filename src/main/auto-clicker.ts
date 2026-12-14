import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { createInterface } from 'node:readline'
import { clickHistoryLimit, validateSettings, type ClickerState, type ClickRecord, type ClickSettings } from '../shared/auto-clicker'

export class AutoClicker {
  private child?: ChildProcessWithoutNullStreams
  private deadline?: NodeJS.Timeout
  private readonly records: ClickRecord[] = []
  private nextRecordId = 1
  state: ClickerState = { status: 'loading' }

  constructor(
    private readonly onState: (state: ClickerState) => void,
    private readonly onManualInput: () => void,
    private readonly onClick: (record: ClickRecord) => void
  ) {}

  get history(): readonly ClickRecord[] {
    return this.records
  }

  open(executable: string): void {
    if (process.platform !== 'win32') {
      this.setState({ status: 'error', message: '滴答目前仅支持 Windows。' })
      return
    }

    const child = spawn(executable, [], { windowsHide: true })
    this.child = child
    const lines = createInterface({ input: child.stdout })
    lines.on('line', (line) => {
      if (this.child === child) this.onMessage(line)
    })
    child.stderr.on('data', (data: Buffer) => console.error(data.toString().trim()))
    child.stdin.on('error', (error) => this.onFailure(child, error))
    child.on('error', (error) => this.onFailure(child, error))
    child.on('close', (code) => this.onFailure(child, new Error(`AutoClicker exited with code ${code}`)))
    this.expectReply('无法启动 Windows 输入组件，请重新打开工具箱。')
  }

  start(value: unknown): void {
    if (!this.child || this.state.status !== 'idle') return
    if (!value || typeof value !== 'object') {
      this.setState({ status: 'idle', message: '请填写点击间隔和坐标。' })
      return
    }

    const settings = value as ClickSettings
    const message = validateSettings(settings)
    if (message) {
      this.setState({ status: 'idle', message })
      return
    }

    this.setState({ status: 'starting' })
    this.expectReply('Windows 输入组件未响应，请重新打开工具箱。')
    this.child.stdin.write(`${settings.intervalSeconds} ${settings.x} ${settings.y}\n`)
  }

  stop(): void {
    if (!this.child || (this.state.status !== 'running' && this.state.status !== 'starting')) return
    this.setState({ status: 'stopping' })
    this.expectReply('停止点击超时，已关闭输入组件。请重新打开工具箱。')
    this.child.stdin.write('stop\n')
  }

  close(): void {
    clearTimeout(this.deadline)
    const child = this.child
    this.child = undefined
    if (child) {
      child.stdin.end()
      child.kill()
    }
  }

  private onMessage(line: string): void {
    switch (line) {
      case 'ready':
        this.setState({ status: 'idle' })
        break
      case 'stopped':
        if (this.state.status === 'stopping') this.setState({ status: 'idle' })
        break
      case 'invalid-settings':
        this.setState({ status: 'idle', message: '请检查点击间隔和坐标。' })
        break
      case 'invalid-position':
        this.setState({ status: 'idle', message: '目标坐标不在当前可点击的屏幕范围内。' })
        break
      case 'click-failed':
        this.setState({ status: 'idle', message: 'Windows 未能发送点击，请检查目标窗口后重试。' })
        break
      case 'timer-failed':
        this.setState({ status: 'idle', message: 'Windows 未能启动点击计时器，请重试。' })
        break
      case 'monitor-failed':
        this.setState({ status: 'idle', message: '无法启用键鼠退出检测，滴答已停止本次任务，请重试。' })
        break
      case 'manual-input':
        this.onManualInput()
        break
      default:
        if (line.startsWith('clicked ')) this.recordClick(line)
        else if (this.state.status === 'starting' || this.state.status === 'running') {
          if (line === 'active paused') {
            this.setState({ status: 'running', phase: 'paused' })
            break
          }
          const match = /^active (first|repeat) (\d+)( resumed)?$/.exec(line)
          if (match && Number.isFinite(new Date(Number(match[2])).getTime())) {
            this.setState({ status: 'running', phase: match[1] === 'first' ? 'first' : 'repeat',
              nextClickAt: Number(match[2]), resumed: Boolean(match[3]) })
          }
        }
    }
  }

  private recordClick(line: string): void {
    const match = /^clicked (\d+) (-?\d+) (-?\d+)$/.exec(line)
    if (!match || (this.state.status !== 'running' && this.state.status !== 'stopping')) return

    const [, timestampText, xText, yText] = match
    const timestamp = Number(timestampText)
    const x = Number(xText)
    const y = Number(yText)
    if (!Number.isFinite(new Date(timestamp).getTime()) || !Number.isSafeInteger(x) || !Number.isSafeInteger(y)) return

    const record = { id: this.nextRecordId++, timestamp, x, y }
    this.records.push(record)
    if (this.records.length > clickHistoryLimit) this.records.shift()
    this.onClick(record)
  }

  private setState(state: ClickerState): void {
    clearTimeout(this.deadline)
    this.state = state
    this.onState(state)
  }

  private expectReply(message: string): void {
    this.deadline = setTimeout(() => {
      this.close()
      this.setState({ status: 'error', message })
    }, 5000)
  }

  private onFailure(child: ChildProcessWithoutNullStreams, error: Error): void {
    if (this.child !== child) return
    console.error(error)
    this.close()
    this.setState({ status: 'error', message: 'Windows 输入组件已停止，请重新打开工具箱。' })
  }
}
