import type { ClickerApi } from '../../shared/auto-clicker'
import type { SubnetScanApi } from '../../shared/subnet-scan'
import type { ToolkitApi } from '../../shared/toolkit'

declare global {
  interface Window {
    toolkit: ToolkitApi
    autoClicker: ClickerApi
    subnetScan: SubnetScanApi
  }
}
