import { contextBridge, ipcRenderer } from 'electron'
import type {
  Member,
  AttendanceRecord,
  Workout,
  DashboardStats,
  CreateMemberInput,
  UpdateMemberInput,
  SetAttendanceInput,
  CreateWorkoutInput,
  UpdateWorkoutInput,
  WorkoutFilters,
  AppSettings,
} from '../src/types'

const api = {
  getMembers: (): Promise<Member[]> => ipcRenderer.invoke('db:getMembers'),
  createMember: (payload: CreateMemberInput): Promise<Member> =>
    ipcRenderer.invoke('db:createMember', payload),
  updateMember: (payload: UpdateMemberInput): Promise<Member> =>
    ipcRenderer.invoke('db:updateMember', payload),
  deleteMember: (id: string): Promise<void> => ipcRenderer.invoke('db:deleteMember', id),

  getAttendance: (date: string): Promise<AttendanceRecord[]> =>
    ipcRenderer.invoke('db:getAttendance', date),
  setAttendance: (payload: SetAttendanceInput): Promise<AttendanceRecord> =>
    ipcRenderer.invoke('db:setAttendance', payload),
  getAttendanceRange: (from: string, to: string): Promise<AttendanceRecord[]> =>
    ipcRenderer.invoke('db:getAttendanceRange', from, to),

  getWorkouts: (filters?: WorkoutFilters): Promise<Workout[]> =>
    ipcRenderer.invoke('db:getWorkouts', filters ?? {}),
  createWorkout: (payload: CreateWorkoutInput): Promise<Workout> =>
    ipcRenderer.invoke('db:createWorkout', payload),
  updateWorkout: (payload: UpdateWorkoutInput): Promise<Workout> =>
    ipcRenderer.invoke('db:updateWorkout', payload),
  deleteWorkout: (id: string): Promise<void> => ipcRenderer.invoke('db:deleteWorkout', id),

  getDashboardStats: (days?: number): Promise<DashboardStats> =>
    ipcRenderer.invoke('db:getDashboardStats', days),
  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke('db:getSettings'),
  setSetting: (key: string, value: string): Promise<void> =>
    ipcRenderer.invoke('db:setSetting', key, value),

  savePdf: (
    buffer: ArrayBuffer,
    defaultName: string,
  ): Promise<{ ok: boolean; path?: string }> =>
    ipcRenderer.invoke('app:savePdf', buffer, defaultName),
  exportHtmlPdf: (
    html: string,
    defaultName: string,
  ): Promise<{ ok: boolean; path?: string }> =>
    ipcRenderer.invoke('app:exportHtmlPdf', html, defaultName),
  openPath: (target: string): Promise<string> => ipcRenderer.invoke('app:openPath', target),
  getUserDataPath: (): Promise<string> => ipcRenderer.invoke('app:getUserDataPath'),
}

contextBridge.exposeInMainWorld('gymApi', api)

export type GymApi = typeof api
