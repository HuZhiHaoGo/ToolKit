import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { clickerChannels, type ClickerApi, type ClickerState } from '../shared/auto-clicker'

const autoClicker: ClickerApi = {
  getState: () => ipcRenderer.invoke(clickerChannels.getState),
  start: (settings) => ipcRenderer.invoke(clickerChannels.start, settings),
  onState: (listener) => {
    const onState = (_event: IpcRendererEvent, state: ClickerState): void => listener(state)
    ipcRenderer.on(clickerChannels.state, onState)
    return () => ipcRenderer.removeListener(clickerChannels.state, onState)
  }
}

contextBridge.exposeInMainWorld('autoClicker', autoClicker)
