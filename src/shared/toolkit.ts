export interface ToolkitApi {
  minimizeToTray(): Promise<boolean>
}

export const toolkitChannels = {
  minimizeToTray: 'toolkit:minimize-to-tray'
} as const
