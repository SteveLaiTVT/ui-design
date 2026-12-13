import type { Config } from './model'
declare global {
  interface Window {
    __ART__: Record<string, string>
    __CONFIG__: Config
    __LUMA_URL__: string
    __TOOL__: boolean
  }
}
export {}
