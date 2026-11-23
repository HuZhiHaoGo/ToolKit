import { join } from 'node:path'
import { app, BrowserWindow, ipcMain, Menu, nativeImage, Tray, type IpcMainInvokeEvent } from 'electron'
import { clickerChannels, type ClickerState } from '../shared/auto-clicker'
import { AutoClicker } from './auto-clicker'
import toolkitIcon from '../../logo/银灰色工具箱图标.ico?asset&asarUnpack'

let window: BrowserWindow | null = null
let tray: Tray | undefined

const clicker = new AutoClicker(onClickerState, () => app.quit(), (record) => {
  if (window && !window.isDestroyed() && !window.webContents.isDestroyed()) {
    window.webContents.send(clickerChannels.clicked, record)
  }
})

function showWindow(): void {
  if (window && !window.isDestroyed()) window.show()
}

function removeTray(): void {
  tray?.destroy()
  tray = undefined
}

function onClickerState(state: ClickerState): void {
  if (!window || window.isDestroyed() || window.webContents.isDestroyed()) return
  window.webContents.send(clickerChannels.state, state)

  if (state.status === 'running' && !tray) {
    try {
      tray = new Tray(nativeImage.createFromPath(toolkitIcon))
      tray.setToolTip('ToolKit · 自动点击中')
      tray.setContextMenu(Menu.buildFromTemplate([
        { label: '打开工具箱', click: showWindow },
        { label: '退出工具箱', click: () => app.quit() }
      ]))
      tray.on('click', showWindow)
      window.hide()
    } catch (error) {
      removeTray()
      console.error('Unable to hide ToolKit in the Windows notification area:', error)
    }
  } else if (state.status !== 'running' && tray) {
    removeTray()
    if (!window.isVisible()) showWindow()
  }
}

function checkSender(event: IpcMainInvokeEvent): void {
  if (!window || event.sender !== window.webContents || event.senderFrame !== window.webContents.mainFrame) {
    throw new Error('Unexpected auto-clicker IPC sender')
  }
}

async function createWindow(): Promise<void> {
  const mainWindow = new BrowserWindow({
    title: 'ToolKit 工具箱',
    width: 850,
    height: 710,
    minWidth: 555,
    minHeight: 510,
    icon: nativeImage.createFromPath(toolkitIcon),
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
  mainWindow.once('ready-to-show', () => mainWindow.show())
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
    clicker.close()
    removeTray()
  })
  app.on('window-all-closed', () => app.quit())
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

  void app.whenReady().then(async () => {
    const helper = app.isPackaged
      ? join(process.resourcesPath, 'AutoClicker.exe')
      : join(__dirname, '../native/AutoClicker.exe')
    clicker.open(helper)
    await createWindow()
  }).catch((error) => {
    console.error(error)
    clicker.close()
    app.exit(1)
  })
}
