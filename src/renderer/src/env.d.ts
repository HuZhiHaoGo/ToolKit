import type { ClickerApi } from '../../shared/auto-clicker'

declare global {
  interface Window {
    autoClicker: ClickerApi
  }
}
