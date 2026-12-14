import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { app, BrowserWindow, ipcMain, Menu, nativeImage, powerMonitor, Tray, type IpcMainInvokeEvent } from 'electron'
import { clickerChannels, clockTime, runningDescription, type ClickerState, type ClickSettings, type DailyClickState } from '../shared/auto-clicker'
import { subnetScanChannels } from '../shared/subnet-scan'
import { toolkitChannels } from '../shared/toolkit'
import { AutoClicker } from './auto-clicker'
import { DailyClickScheduler } from './daily-click-scheduler'
import { SubnetScanner } from './subnet-scanner'
import toolkitIcon from '../../logo/银灰色工具箱图标.ico?asset&asarUnpack'

let window: BrowserWindow | null = null
let tray: Tray | undefined
let trayCanStop: boolean | undefined
let scheduler: DailyClickScheduler
let scheduledStartPending = false
let hiddenForClick = false
let hiddenForTray = false
let clickerUnlocked = false
const clickerPasswordHash = '5d754c69c6f2047200350a5ada5526e4d0023a3ae1aef2e655b971fa03dec767'
const subnetScanner = new SubnetScanner()

const clicker = new AutoClicker(onClickerState, () => app.quit(), (record) => {
  if (clickerUnlocked && window && !window.isDestroyed() && !window.webContents.isDestroyed()) {
    window.webContents.send(clickerChannels.clicked, record)
  }
})

function showWindow(): void {
  if (!window || window.isDestroyed()) return
  if (window.isMinimized()) window.restore()
  window.show()
  hiddenForTray = false
  syncTray()
}

function removeTray(): void {
  tray?.destroy()
  tray = undefined
  trayCanStop = undefined
}

function syncTray(): Tray | undefined {
  const running = clicker.state.status === 'running'
  const waiting = scheduler?.state.enabled
  if (!running && clicker.state.status !== 'stopping' && !waiting && !hiddenForTray) {
    removeTray()
    return
  }
  try {
    if (!tray) {
      tray = new Tray(nativeImage.createFromPath(toolkitIcon))
      tray.on('click', showWindow)
      tray.on('balloon-click', showWindow)
    }
    if (trayCanStop !== running) {
      tray.setContextMenu(Menu.buildFromTemplate([
        { label: '打开工具箱', click: showWindow },
        { label: '停止本次点击', visible: running, click: () => clicker.stop() },
        { label: '退出工具箱', click: () => app.quit() }
      ]))
      trayCanStop = running
    }
    const nextRun = scheduler?.state.nextRunAt
    const state = clicker.state
    const description = state.status === 'running' ? runningDescription(state)
      : state.status === 'stopping' ? '正在停止点击'
      : state.status === 'starting' ? '正在启动点击'
      : waiting && nextRun ? `等待定时启动 · ${new Date(nextRun).toLocaleDateString('zh-CN')} ${clockTime.format(nextRun)}` : ''
    tray.setToolTip(description ? `ToolKit · 滴答 · ${description}` : 'ToolKit')
    return tray
  } catch (error) {
    removeTray()
    console.error('Unable to create the ToolKit tray:', error)
  }
}

function notify(message: string, title = 'ToolKit'): void {
  try {
    syncTray()?.displayBalloon({ title, content: message, iconType: 'info', respectQuietTime: true })
  } catch (error) {
    console.error('Unable to show the ToolKit notification:', error)
  }
}

function onScheduleState(state: DailyClickState): void {
  syncTray()
  if (clickerUnlocked && window && !window.isDestroyed() && !window.webContents.isDestroyed()) {
    window.webContents.send(clickerChannels.schedule, state)
  }
}

function startScheduledClick(settings: ClickSettings): void {
  if (clicker.state.status !== 'idle') {
    scheduler.reportResult('未启动，滴答正在运行或尚未就绪。')
    notify('滴答正在运行或尚未就绪。', '定时点击未启动')
    return
  }
  scheduledStartPending = true
  clicker.start(settings)
}

function onClickerState(state: ClickerState): void {
  const activeTray = syncTray()
  if (window && !window.isDestroyed() && !window.webContents.isDestroyed()) {
    if (clickerUnlocked) window.webContents.send(clickerChannels.state, state)
    else if (state.status === 'starting' || state.status === 'idle' || state.status === 'error') lockClicker()
    if (state.status === 'running' && activeTray && !hiddenForClick) {
      hiddenForClick = true
      window.hide()
    } else if (hiddenForClick && (state.status === 'idle' || state.status === 'error')) {
      hiddenForClick = false
      if (!hiddenForTray && !window.isVisible()) showWindow()
    }
  }
  if (scheduledStartPending && state.status !== 'starting') {
    scheduledStartPending = false
    scheduler.reportResult(state.status === 'running' ? '已启动' : ('message' in state && state.message) || '启动失败')
    if (state.status === 'running') notify('要去吃饭咯！')
    else notify(('message' in state && state.message) || 'Windows 输入组件未能启动。', '定时点击未启动')
  }
}

function checkSender(event: IpcMainInvokeEvent): BrowserWindow {
  if (!window || event.sender !== window.webContents || event.senderFrame !== window.webContents.mainFrame) {
    throw new Error('Unexpected ToolKit IPC sender')
  }
  return window
}

function lockClicker(): void {
  clickerUnlocked = false
  if (!window || window.isDestroyed() || window.webContents.isDestroyed()) return
  // Only disclose whether keyboard input would stop the running task.
  const { status } = clicker.state
  window.webContents.send(clickerChannels.locked, status === 'running' || status === 'starting')
}

function requireClickerAccess(event: IpcMainInvokeEvent): void {
  checkSender(event)
  if (!clickerUnlocked) throw new Error('滴答已锁定，请先登录。')
}

function nativeExecutable(name: string): string {
  return app.isPackaged ? join(process.resourcesPath, name) : join(__dirname, '../native', name)
}

async function createWindow(): Promise<void> {
  const mainWindow = new BrowserWindow({
    title: 'ToolKit 工具箱',
    width: 850,
    height: 710,
    minWidth: 555,
    minHeight: 510,
    icon: nativeImage.createFromPath(toolkitIcon),
    titleBarStyle: 'hidden',
    titleBarOverlay: { height: 30, color: '#edf1f7', symbolColor: '#172641' },
    backgroundColor: '#f3f5f8',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false
    }
  })
  window = mainWindow
  mainWindow.removeMenu()
  mainWindow.once('ready-to-show', () => {
    if (hiddenForTray) return
    if (clicker.state.status === 'running' && tray) hiddenForClick = true
    else mainWindow.show()
  })
  mainWindow.on('closed', () => { window = null })
  mainWindow.on('hide', lockClicker)
  mainWindow.webContents.on('did-start-loading', () => { clickerUnlocked = false })
  mainWindow.webContents.on('render-process-gone', () => app.quit())
  mainWindow.webContents.on('will-navigate', (event) => event.preventDefault())
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

  if (!app.isPackaged && process.env.ELECTRON_RENDERER_URL) {
    await mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    await mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', showWindow)
  app.on('before-quit', () => {
    scheduler?.close()
    clicker.close()
    subnetScanner.cancel()
    removeTray()
  })
  app.on('window-all-closed', () => app.quit())
  ipcMain.handle(toolkitChannels.minimizeToTray, (event) => {
    const mainWindow = checkSender(event)
    hiddenForTray = true
    if (!syncTray()) {
      hiddenForTray = false
      return false
    }
    mainWindow.hide()
    return true
  })
  ipcMain.handle(clickerChannels.unlock, (event, password: unknown) => {
    const mainWindow = checkSender(event)
    if (!mainWindow.isVisible() || typeof password !== 'string' || password.length > 64) return false
    const hash = createHash('sha256').update('ToolKit:clicker:' + password).digest('hex')
    if (hash !== clickerPasswordHash) return false
    clickerUnlocked = true
    return true
  })
  ipcMain.handle(clickerChannels.lock, (event) => {
    checkSender(event)
    lockClicker()
  })
  ipcMain.handle(clickerChannels.getState, (event) => {
    requireClickerAccess(event)
    return clicker.state
  })
  ipcMain.handle(clickerChannels.getHistory, (event) => {
    requireClickerAccess(event)
    return clicker.history
  })
  ipcMain.handle(clickerChannels.start, (event, settings: unknown) => {
    requireClickerAccess(event)
    clicker.start(settings)
  })
  ipcMain.handle(clickerChannels.stop, (event) => {
    requireClickerAccess(event)
    clicker.stop()
  })
  ipcMain.handle(clickerChannels.getSchedule, (event) => {
    requireClickerAccess(event)
    return scheduler.state
  })
  ipcMain.handle(clickerChannels.saveSchedule, (event, settings: unknown) => {
    requireClickerAccess(event)
    return scheduler.enable(settings)
  })
  ipcMain.handle(clickerChannels.disableSchedule, (event) => {
    requireClickerAccess(event)
    return scheduler.disable()
  })
  ipcMain.handle(subnetScanChannels.start, (event, input: unknown) => {
    checkSender(event)
    return subnetScanner.start(nativeExecutable('SubnetScan.exe'), input, (checked) => {
      if (!event.sender.isDestroyed()) event.sender.send(subnetScanChannels.progress, checked)
    })
  })
  ipcMain.handle(subnetScanChannels.cancel, (event) => {
    checkSender(event)
    subnetScanner.cancel()
  })

  void app.whenReady().then(async () => {
    clicker.open(nativeExecutable('AutoClicker.exe'))
    scheduler = new DailyClickScheduler(join(app.getPath('userData'), 'daily-click.json'),
      onScheduleState, notify, startScheduledClick, (message) => notify(message, '定时点击未启动'))
    scheduler.open()
    let locked = powerMonitor.getSystemIdleState(1) === 'locked'
    let suspended = false
    function syncAvailability() {
      scheduler.setUnavailable(locked || suspended)
      if (locked || suspended) {
        lockClicker()
        clicker.stop()
      }
    }
    syncAvailability()
    powerMonitor.on('lock-screen', () => { locked = true; syncAvailability() })
    powerMonitor.on('unlock-screen', () => { locked = false; syncAvailability() })
    powerMonitor.on('suspend', () => { suspended = true; syncAvailability() })
    powerMonitor.on('resume', () => { suspended = false; syncAvailability() })
    await createWindow()
  }).catch((error) => {
    console.error(error)
    scheduler?.close()
    clicker.close()
    removeTray()
    app.exit(1)
  })
}
