import { join } from 'node:path'
import { app, BrowserWindow, ipcMain, Menu, nativeImage, Tray, type IpcMainInvokeEvent } from 'electron'
import { clickerChannels, type ClickerState, type ClickSettings, type DailyClickState } from '../shared/auto-clicker'
import { subnetScanChannels } from '../shared/subnet-scan'
import { toolkitChannels } from '../shared/toolkit'
import { AutoClicker } from './auto-clicker'
import { DailyClickScheduler } from './daily-click-scheduler'
import { SubnetScanner } from './subnet-scanner'
import toolkitIcon from '../../logo/银灰色工具箱图标.ico?asset&asarUnpack'

let window: BrowserWindow | null = null
let tray: Tray | undefined
let scheduler: DailyClickScheduler
let scheduledStartPending = false
let hiddenForClick = false
let hiddenForTray = false
const subnetScanner = new SubnetScanner()

const clicker = new AutoClicker(onClickerState, () => app.quit(), (record) => {
  if (window && !window.isDestroyed() && !window.webContents.isDestroyed()) {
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
}

function syncTray(): Tray | undefined {
  const running = clicker.state.status === 'running'
  const waiting = scheduler?.state.enabled
  if (!running && !waiting && !hiddenForTray) {
    removeTray()
    return
  }
  try {
    if (!tray) {
      tray = new Tray(nativeImage.createFromPath(toolkitIcon))
      tray.setContextMenu(Menu.buildFromTemplate([
        { label: '打开工具箱', click: showWindow },
        { label: '退出工具箱', click: () => app.quit() }
      ]))
      tray.on('click', showWindow)
      tray.on('balloon-click', showWindow)
    }
    tray.setToolTip(running ? 'ToolKit · 自动点击中' : waiting ? 'ToolKit · 定时点击待命' : 'ToolKit')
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
  if (window && !window.isDestroyed() && !window.webContents.isDestroyed()) {
    window.webContents.send(clickerChannels.schedule, state)
  }
}

function startScheduledClick(settings: ClickSettings): void {
  if (clicker.state.status !== 'idle') {
    notify('自动点击正在运行或尚未就绪。', '定时点击未启动')
    return
  }
  scheduledStartPending = true
  clicker.start(settings)
}

function onClickerState(state: ClickerState): void {
  const activeTray = syncTray()
  if (window && !window.isDestroyed() && !window.webContents.isDestroyed()) {
    window.webContents.send(clickerChannels.state, state)
    if (state.status === 'running' && activeTray) {
      hiddenForClick = true
      window.hide()
    } else if (hiddenForClick && (state.status === 'idle' || state.status === 'error')) {
      hiddenForClick = false
      if (!hiddenForTray && !window.isVisible()) showWindow()
    }
  }
  if (scheduledStartPending && state.status !== 'starting') {
    scheduledStartPending = false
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
  ipcMain.handle(clickerChannels.getState, (event) => {
    checkSender(event)
    return clicker.state
  })
  ipcMain.handle(clickerChannels.getHistory, (event) => {
    checkSender(event)
    return clicker.history
  })
  ipcMain.handle(clickerChannels.start, (event, settings: unknown) => {
    checkSender(event)
    clicker.start(settings)
  })
  ipcMain.handle(clickerChannels.getSchedule, (event) => {
    checkSender(event)
    return scheduler.state
  })
  ipcMain.handle(clickerChannels.saveSchedule, (event, settings: unknown) => {
    checkSender(event)
    return scheduler.enable(settings)
  })
  ipcMain.handle(clickerChannels.disableSchedule, (event) => {
    checkSender(event)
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
    await createWindow()
  }).catch((error) => {
    console.error(error)
    scheduler?.close()
    clicker.close()
    removeTray()
    app.exit(1)
  })
}
