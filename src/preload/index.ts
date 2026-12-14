import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { clickerChannels, type ClickerApi, type ClickerState, type ClickRecord, type DailyClickState } from '../shared/auto-clicker'
import { subnetScanChannels, type SubnetScanApi } from '../shared/subnet-scan'
import { toolkitChannels, type ToolkitApi } from '../shared/toolkit'

const toolkit: ToolkitApi = {
  minimizeToTray: () => ipcRenderer.invoke(toolkitChannels.minimizeToTray)
}
contextBridge.exposeInMainWorld('toolkit', toolkit)

const autoClicker: ClickerApi = {
  unlock: (password) => ipcRenderer.invoke(clickerChannels.unlock, password),
  lock: () => ipcRenderer.invoke(clickerChannels.lock),
  onLocked: (listener) => {
    const onLocked = (_event: IpcRendererEvent, running: boolean) => listener(running)
    ipcRenderer.on(clickerChannels.locked, onLocked)
    return () => ipcRenderer.removeListener(clickerChannels.locked, onLocked)
  },
  getState: () => ipcRenderer.invoke(clickerChannels.getState),
  getHistory: () => ipcRenderer.invoke(clickerChannels.getHistory),
  start: (settings) => ipcRenderer.invoke(clickerChannels.start, settings),
  stop: () => ipcRenderer.invoke(clickerChannels.stop),
  getSchedule: () => ipcRenderer.invoke(clickerChannels.getSchedule),
  saveSchedule: (settings) => ipcRenderer.invoke(clickerChannels.saveSchedule, settings),
  disableSchedule: () => ipcRenderer.invoke(clickerChannels.disableSchedule),
  onState: (listener) => {
    const onState = (_event: IpcRendererEvent, state: ClickerState): void => listener(state)
    ipcRenderer.on(clickerChannels.state, onState)
    return () => ipcRenderer.removeListener(clickerChannels.state, onState)
  },
  onClick: (listener) => {
    const onClick = (_event: IpcRendererEvent, record: ClickRecord): void => listener(record)
    ipcRenderer.on(clickerChannels.clicked, onClick)
    return () => ipcRenderer.removeListener(clickerChannels.clicked, onClick)
  },
  onSchedule: (listener) => {
    const onSchedule = (_event: IpcRendererEvent, state: DailyClickState): void => listener(state)
    ipcRenderer.on(clickerChannels.schedule, onSchedule)
    return () => ipcRenderer.removeListener(clickerChannels.schedule, onSchedule)
  }
}

contextBridge.exposeInMainWorld('autoClicker', autoClicker)

const subnetScan: SubnetScanApi = {
  start: (range) => ipcRenderer.invoke(subnetScanChannels.start, range),
  cancel: () => ipcRenderer.invoke(subnetScanChannels.cancel),
  onProgress: (listener) => {
    const onProgress = (_event: IpcRendererEvent, checked: number): void => listener(checked)
    ipcRenderer.on(subnetScanChannels.progress, onProgress)
    return () => ipcRenderer.removeListener(subnetScanChannels.progress, onProgress)
  }
}
contextBridge.exposeInMainWorld('subnetScan', subnetScan)
