import type { GymApi } from '../../electron/preload'

declare global {
  interface Window {
    gymApi: GymApi
  }
}

export {}
