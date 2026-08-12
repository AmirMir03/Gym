export type Intensity = 'سبک' | 'متوسط' | 'سنگین' | 'حداکثری'

export interface Member {
  id: string
  name: string
  phone: string
  notes: string
  createdAt: string
}

export interface CreateMemberInput {
  name: string
  phone?: string
  notes?: string
}

export interface UpdateMemberInput extends CreateMemberInput {
  id: string
}

export interface AttendanceRecord {
  id: string
  memberId: string
  memberName: string
  date: string
  present: boolean
  note: string
}

export interface SetAttendanceInput {
  memberId: string
  date: string
  present: boolean
  note?: string
}

export interface Workout {
  id: string
  memberId: string
  memberName: string
  date: string
  exerciseType: string
  sets: number
  reps: number
  weight: number
  intensity: Intensity
  durationMin: number
  notes: string
  createdAt: string
}

export interface CreateWorkoutInput {
  memberId: string
  date: string
  exerciseType: string
  sets: number
  reps: number
  weight: number
  intensity: Intensity
  durationMin?: number
  notes?: string
}

export interface UpdateWorkoutInput extends CreateWorkoutInput {
  id: string
}

export interface WorkoutFilters {
  memberId?: string
  date?: string
  from?: string
  to?: string
}

export interface DashboardStats {
  totalMembers: number
  totalWorkouts: number
  totalVolume: number
  presentCount: number
  volumeByDate: { date: string; volume: number }[]
  attendanceByDate: { date: string; count: number }[]
  topExercises: { name: string; count: number }[]
  intensityBreakdown: { name: string; value: number }[]
}

export interface AppSettings {
  theme: 'light' | 'dark'
}

export const EXERCISE_TYPES = [
  'اسکوات',
  'ددلیفت',
  'پرس سینه',
  'پرس سرشانه',
  'بارفیکس',
  'زیربغل هالتر',
  'جلوبازو',
  'پشت‌بازو',
  'لانگز',
  'پلانک',
  'کاردیو',
  'سایر',
] as const

export const INTENSITY_OPTIONS: Intensity[] = ['سبک', 'متوسط', 'سنگین', 'حداکثری']
