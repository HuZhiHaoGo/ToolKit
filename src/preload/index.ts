import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { clickerChannels, type ClickerApi, type ClickerState, type ClickRecord } from '../shared/auto-clicker'

const autoClicker: ClickerApi = {
  getState: () => ipcRenderer.invoke(clickerChannels.getState),
  getHistory: () => ipcRenderer.invoke(clickerChannels.getHistory),
  start: (settings) => ipcRenderer.invoke(clickerChannels.start, settings),
  onState: (listener) => {
    const onState = (_event: IpcRendererEvent, state: ClickerState): void => listener(state)
    ipcRenderer.on(clickerChannels.state, onState)
    return () => ipcRenderer.removeListener(clickerChannels.state, onState)
  },
  onClick: (listener) => {
    const onClick = (_event: IpcRendererEvent, record: ClickRecord): void => listener(record)
    ipcRenderer.on(clickerChannels.clicked, onClick)
    return () => ipcRenderer.removeListener(clickerChannels.clicked, onClick)
  }
}

contextBridge.exposeInMainWorld('autoClicker', autoClicker)
