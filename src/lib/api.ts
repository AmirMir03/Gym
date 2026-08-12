import { createContext, useContext } from 'react'
import type { GymApi } from '../../electron/preload'

const ApiContext = createContext<GymApi | null>(null)

export function useGymApi(): GymApi {
  const api = useContext(ApiContext) ?? window.gymApi
  if (!api) {
    throw new Error('Gym API در دسترس نیست. برنامه را از طریق Electron اجرا کنید.')
  }
  return api
}

export { ApiContext }
