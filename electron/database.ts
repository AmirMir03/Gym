import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'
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

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function locateWasm(_SQL: SqlJsStatic | undefined, file: string) {
  const candidates = [
    path.join(process.cwd(), 'node_modules', 'sql.js', 'dist', file),
    path.join(__dirname, '..', 'node_modules', 'sql.js', 'dist', file),
    path.join(__dirname, 'sql.js', 'dist', file),
    // packaged app: resources/app.asar.unpacked or node_modules outside asar
    path.join(process.resourcesPath ?? '', 'app.asar.unpacked', 'node_modules', 'sql.js', 'dist', file),
    path.join(process.resourcesPath ?? '', 'node_modules', 'sql.js', 'dist', file),
  ]
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c
  }
  return path.join(process.cwd(), 'node_modules', 'sql.js', 'dist', file)
}

export class GymDatabase {
  private db: Database
  private filePath: string
  private persistTimer: NodeJS.Timeout | null = null

  private constructor(db: Database, filePath: string) {
    this.db = db
    this.filePath = filePath
  }

  static async create(filePath: string, wasmPath?: string): Promise<GymDatabase> {
    const resolvedWasm =
      wasmPath && fs.existsSync(wasmPath)
        ? wasmPath
        : locateWasm(undefined, 'sql-wasm.wasm')

    const wasmBinary = fs.existsSync(resolvedWasm)
      ? fs.readFileSync(resolvedWasm)
      : undefined

    if (!wasmBinary) {
      throw new Error(
        `فایل sql-wasm.wasm پیدا نشد. مسیرهای بررسی‌شده شامل: ${resolvedWasm}`,
      )
    }

    const SQL = await initSqlJs({
      wasmBinary,
    })

    let db: Database
    if (fs.existsSync(filePath)) {
      const fileBuffer = fs.readFileSync(filePath)
      db = new SQL.Database(fileBuffer)
    } else {
      db = new SQL.Database()
    }

    const instance = new GymDatabase(db, filePath)
    instance.migrate()
    instance.persist()
    return instance
  }

  private migrate() {
    this.db.run(`
      CREATE TABLE IF NOT EXISTS members (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT,
        notes TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS attendance (
        id TEXT PRIMARY KEY,
        member_id TEXT NOT NULL,
        date TEXT NOT NULL,
        present INTEGER NOT NULL DEFAULT 1,
        note TEXT,
        UNIQUE(member_id, date),
        FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS workouts (
        id TEXT PRIMARY KEY,
        member_id TEXT NOT NULL,
        date TEXT NOT NULL,
        exercise_type TEXT NOT NULL,
        sets INTEGER NOT NULL,
        reps INTEGER NOT NULL,
        weight REAL NOT NULL DEFAULT 0,
        intensity TEXT NOT NULL,
        duration_min INTEGER DEFAULT 0,
        notes TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `)

    const theme = this.db.exec(`SELECT value FROM settings WHERE key = 'theme'`)
    if (!theme.length) {
      this.db.run(`INSERT INTO settings (key, value) VALUES (?, ?)`, ['theme', 'dark'])
    }
  }

  private schedulePersist() {
    if (this.persistTimer) clearTimeout(this.persistTimer)
    this.persistTimer = setTimeout(() => this.persist(), 200)
  }

  persist() {
    const data = this.db.export()
    fs.writeFileSync(this.filePath, Buffer.from(data))
  }

  close() {
    if (this.persistTimer) clearTimeout(this.persistTimer)
    this.persist()
    this.db.close()
  }

  getMembers(): Member[] {
    const stmt = this.db.prepare(
      `SELECT id, name, phone, notes, created_at as createdAt FROM members ORDER BY name COLLATE NOCASE`,
    )
    const rows: Member[] = []
    while (stmt.step()) {
      const r = stmt.getAsObject() as Record<string, unknown>
      rows.push({
        id: String(r.id),
        name: String(r.name),
        phone: r.phone ? String(r.phone) : '',
        notes: r.notes ? String(r.notes) : '',
        createdAt: String(r.createdAt),
      })
    }
    stmt.free()
    return rows
  }

  createMember(input: CreateMemberInput): Member {
    const member: Member = {
      id: randomUUID(),
      name: input.name.trim(),
      phone: input.phone?.trim() ?? '',
      notes: input.notes?.trim() ?? '',
      createdAt: new Date().toISOString(),
    }
    this.db.run(
      `INSERT INTO members (id, name, phone, notes, created_at) VALUES (?, ?, ?, ?, ?)`,
      [member.id, member.name, member.phone, member.notes, member.createdAt],
    )
    this.schedulePersist()
    return member
  }

  updateMember(input: UpdateMemberInput): Member {
    this.db.run(`UPDATE members SET name = ?, phone = ?, notes = ? WHERE id = ?`, [
      input.name.trim(),
      input.phone?.trim() ?? '',
      input.notes?.trim() ?? '',
      input.id,
    ])
    this.schedulePersist()
    const members = this.getMembers()
    const found = members.find((m) => m.id === input.id)
    if (!found) throw new Error('عضو یافت نشد')
    return found
  }

  deleteMember(id: string) {
    this.db.run(`DELETE FROM attendance WHERE member_id = ?`, [id])
    this.db.run(`DELETE FROM workouts WHERE member_id = ?`, [id])
    this.db.run(`DELETE FROM members WHERE id = ?`, [id])
    this.schedulePersist()
  }

  getAttendanceByDate(date: string): AttendanceRecord[] {
    const stmt = this.db.prepare(`
      SELECT a.id, a.member_id as memberId, m.name as memberName, a.date, a.present, a.note
      FROM attendance a
      JOIN members m ON m.id = a.member_id
      WHERE a.date = ?
      ORDER BY m.name COLLATE NOCASE
    `)
    stmt.bind([date])
    const rows: AttendanceRecord[] = []
    while (stmt.step()) {
      const r = stmt.getAsObject() as Record<string, unknown>
      rows.push({
        id: String(r.id),
        memberId: String(r.memberId),
        memberName: String(r.memberName),
        date: String(r.date),
        present: Boolean(r.present),
        note: r.note ? String(r.note) : '',
      })
    }
    stmt.free()
    return rows
  }

  setAttendance(input: SetAttendanceInput): AttendanceRecord {
    const find = this.db.prepare(
      `SELECT id FROM attendance WHERE member_id = ? AND date = ?`,
    )
    find.bind([input.memberId, input.date])
    const existing = find.step() ? find.getAsObject() : null
    find.free()

    let id: string
    if (existing && existing.id) {
      id = String(existing.id)
      this.db.run(`UPDATE attendance SET present = ?, note = ? WHERE id = ?`, [
        input.present ? 1 : 0,
        input.note ?? '',
        id,
      ])
    } else {
      id = randomUUID()
      this.db.run(
        `INSERT INTO attendance (id, member_id, date, present, note) VALUES (?, ?, ?, ?, ?)`,
        [id, input.memberId, input.date, input.present ? 1 : 0, input.note ?? ''],
      )
    }
    this.schedulePersist()
    const members = this.getMembers()
    const member = members.find((m) => m.id === input.memberId)
    return {
      id,
      memberId: input.memberId,
      memberName: member?.name ?? '',
      date: input.date,
      present: input.present,
      note: input.note ?? '',
    }
  }

  getAttendanceRange(from: string, to: string): AttendanceRecord[] {
    const stmt = this.db.prepare(`
      SELECT a.id, a.member_id as memberId, m.name as memberName, a.date, a.present, a.note
      FROM attendance a
      JOIN members m ON m.id = a.member_id
      WHERE a.date >= ? AND a.date <= ?
      ORDER BY a.date, m.name COLLATE NOCASE
    `)
    stmt.bind([from, to])
    const rows: AttendanceRecord[] = []
    while (stmt.step()) {
      const r = stmt.getAsObject() as Record<string, unknown>
      rows.push({
        id: String(r.id),
        memberId: String(r.memberId),
        memberName: String(r.memberName),
        date: String(r.date),
        present: Boolean(r.present),
        note: r.note ? String(r.note) : '',
      })
    }
    stmt.free()
    return rows
  }

  getWorkouts(filters: WorkoutFilters = {}): Workout[] {
    let sql = `
      SELECT w.id, w.member_id as memberId, m.name as memberName, w.date,
             w.exercise_type as exerciseType, w.sets, w.reps, w.weight,
             w.intensity, w.duration_min as durationMin, w.notes, w.created_at as createdAt
      FROM workouts w
      JOIN members m ON m.id = w.member_id
      WHERE 1=1
    `
    const params: (string | number)[] = []
    if (filters.memberId) {
      sql += ` AND w.member_id = ?`
      params.push(filters.memberId)
    }
    if (filters.date) {
      sql += ` AND w.date = ?`
      params.push(filters.date)
    }
    if (filters.from) {
      sql += ` AND w.date >= ?`
      params.push(filters.from)
    }
    if (filters.to) {
      sql += ` AND w.date <= ?`
      params.push(filters.to)
    }
    sql += ` ORDER BY w.date DESC, w.created_at DESC`

    const stmt = this.db.prepare(sql)
    if (params.length) stmt.bind(params)
    const rows: Workout[] = []
    while (stmt.step()) {
      const r = stmt.getAsObject() as Record<string, unknown>
      rows.push({
        id: String(r.id),
        memberId: String(r.memberId),
        memberName: String(r.memberName),
        date: String(r.date),
        exerciseType: String(r.exerciseType),
        sets: Number(r.sets),
        reps: Number(r.reps),
        weight: Number(r.weight),
        intensity: String(r.intensity) as Workout['intensity'],
        durationMin: Number(r.durationMin ?? 0),
        notes: r.notes ? String(r.notes) : '',
        createdAt: String(r.createdAt),
      })
    }
    stmt.free()
    return rows
  }

  createWorkout(input: CreateWorkoutInput): Workout {
    const workout: Workout = {
      id: randomUUID(),
      memberId: input.memberId,
      memberName: '',
      date: input.date,
      exerciseType: input.exerciseType.trim(),
      sets: input.sets,
      reps: input.reps,
      weight: input.weight,
      intensity: input.intensity,
      durationMin: input.durationMin ?? 0,
      notes: input.notes?.trim() ?? '',
      createdAt: new Date().toISOString(),
    }
    this.db.run(
      `INSERT INTO workouts (id, member_id, date, exercise_type, sets, reps, weight, intensity, duration_min, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        workout.id,
        workout.memberId,
        workout.date,
        workout.exerciseType,
        workout.sets,
        workout.reps,
        workout.weight,
        workout.intensity,
        workout.durationMin,
        workout.notes,
        workout.createdAt,
      ],
    )
    this.schedulePersist()
    const member = this.getMembers().find((m) => m.id === workout.memberId)
    workout.memberName = member?.name ?? ''
    return workout
  }

  updateWorkout(input: UpdateWorkoutInput): Workout {
    this.db.run(
      `UPDATE workouts SET member_id = ?, date = ?, exercise_type = ?, sets = ?, reps = ?, weight = ?, intensity = ?, duration_min = ?, notes = ?
       WHERE id = ?`,
      [
        input.memberId,
        input.date,
        input.exerciseType.trim(),
        input.sets,
        input.reps,
        input.weight,
        input.intensity,
        input.durationMin ?? 0,
        input.notes?.trim() ?? '',
        input.id,
      ],
    )
    this.schedulePersist()
    const list = this.getWorkouts({})
    const found = list.find((w) => w.id === input.id)
    if (!found) throw new Error('تمرین یافت نشد')
    return found
  }

  deleteWorkout(id: string) {
    this.db.run(`DELETE FROM workouts WHERE id = ?`, [id])
    this.schedulePersist()
  }

  getDashboardStats(days = 30): DashboardStats {
    const members = this.getMembers()
    const allWorkouts = this.getWorkouts({})
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - days)
    const cutoffIso = cutoff.toISOString().slice(0, 10)

    const recentWorkouts = allWorkouts.filter((w) => w.date >= cutoffIso)
    const attendance = this.getAttendanceRange(cutoffIso, new Date().toISOString().slice(0, 10))

    const volumeByDateMap = new Map<string, number>()
    const attendanceByDateMap = new Map<string, number>()
    const exerciseCounts = new Map<string, number>()
    const intensityCounts = new Map<string, number>()

    for (const w of recentWorkouts) {
      const volume = w.sets * w.reps * w.weight
      volumeByDateMap.set(w.date, (volumeByDateMap.get(w.date) ?? 0) + volume)
      exerciseCounts.set(w.exerciseType, (exerciseCounts.get(w.exerciseType) ?? 0) + 1)
      intensityCounts.set(w.intensity, (intensityCounts.get(w.intensity) ?? 0) + 1)
    }

    for (const a of attendance) {
      if (a.present) {
        attendanceByDateMap.set(a.date, (attendanceByDateMap.get(a.date) ?? 0) + 1)
      }
    }

    const volumeByDate = [...volumeByDateMap.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, volume]) => ({ date, volume: Math.round(volume) }))

    const attendanceByDate = [...attendanceByDateMap.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, count]) => ({ date, count }))

    const topExercises = [...exerciseCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, count]) => ({ name, count }))

    const intensityBreakdown = [...intensityCounts.entries()].map(([name, value]) => ({
      name,
      value,
    }))

    const totalVolume = recentWorkouts.reduce((s, w) => s + w.sets * w.reps * w.weight, 0)
    const presentCount = attendance.filter((a) => a.present).length

    return {
      totalMembers: members.length,
      totalWorkouts: recentWorkouts.length,
      totalVolume: Math.round(totalVolume),
      presentCount,
      volumeByDate,
      attendanceByDate,
      topExercises,
      intensityBreakdown,
    }
  }

  getSettings(): AppSettings {
    const stmt = this.db.prepare(`SELECT key, value FROM settings`)
    const map: Record<string, string> = {}
    while (stmt.step()) {
      const r = stmt.getAsObject() as { key: string; value: string }
      map[r.key] = r.value
    }
    stmt.free()
    return {
      theme: (map.theme === 'light' ? 'light' : 'dark') as 'light' | 'dark',
    }
  }

  setSetting(key: string, value: string) {
    this.db.run(
      `INSERT INTO settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [key, value],
    )
    this.schedulePersist()
  }
}
