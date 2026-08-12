import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { EmptyState, PageHeader } from '../components/ui'
import { JalaliCalendar } from '../components/JalaliCalendar'
import { useGymApi } from '../lib/api'
import { formatJalali, todayJalaliParts } from '../lib/jalali'
import {
  EXERCISE_TYPES,
  INTENSITY_OPTIONS,
  type Intensity,
  type Member,
  type Workout,
} from '../types'
import { Pencil, Plus, Trash2 } from 'lucide-react'

const emptyForm = {
  memberId: '',
  exerciseType: EXERCISE_TYPES[0] as string,
  sets: 3,
  reps: 10,
  weight: 20,
  intensity: 'متوسط' as Intensity,
  durationMin: 45,
  notes: '',
}

export function WorkoutsPage() {
  const api = useGymApi()
  const today = todayJalaliParts()
  const [jy, setJy] = useState(today.jy)
  const [jm, setJm] = useState(today.jm)
  const [selectedIso, setSelectedIso] = useState(today.iso)
  const [members, setMembers] = useState<Member[]>([])
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)

  const load = useCallback(async () => {
    const [m, w] = await Promise.all([
      api.getMembers(),
      api.getWorkouts({ date: selectedIso }),
    ])
    setMembers(m)
    setWorkouts(w)
    setForm((prev) => ({
      ...prev,
      memberId: prev.memberId || m[0]?.id || '',
    }))
  }, [api, selectedIso])

  useEffect(() => {
    void load()
  }, [load])

  function startCreate() {
    setEditingId(null)
    setForm({
      ...emptyForm,
      memberId: members[0]?.id || '',
    })
    setShowForm(true)
  }

  function startEdit(w: Workout) {
    setEditingId(w.id)
    setForm({
      memberId: w.memberId,
      exerciseType: w.exerciseType,
      sets: w.sets,
      reps: w.reps,
      weight: w.weight,
      intensity: w.intensity,
      durationMin: w.durationMin,
      notes: w.notes,
    })
    setShowForm(true)
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.memberId) return
    const payload = {
      memberId: form.memberId,
      date: selectedIso,
      exerciseType: form.exerciseType,
      sets: Number(form.sets),
      reps: Number(form.reps),
      weight: Number(form.weight),
      intensity: form.intensity,
      durationMin: Number(form.durationMin),
      notes: form.notes,
    }
    if (editingId) {
      await api.updateWorkout({ id: editingId, ...payload })
    } else {
      await api.createWorkout(payload)
    }
    setShowForm(false)
    setEditingId(null)
    await load()
  }

  async function remove(id: string) {
    if (!confirm('این تمرین حذف شود؟')) return
    await api.deleteWorkout(id)
    await load()
  }

  return (
    <div>
      <PageHeader
        title="ثبت تمرینات روزانه"
        subtitle={`تاریخ: ${formatJalali(selectedIso, true)}`}
        actions={
          <button type="button" className="btn-primary" onClick={startCreate} disabled={!members.length}>
            <Plus size={16} />
            ثبت تمرین
          </button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[300px_1fr]">
        <JalaliCalendar
          jy={jy}
          jm={jm}
          selectedIso={selectedIso}
          onMonthChange={(y, m) => {
            setJy(y)
            setJm(m)
          }}
          onSelect={setSelectedIso}
        />

        <div className="space-y-4">
          {showForm && (
            <form
              onSubmit={onSubmit}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/50 p-4 animate-fade-up"
            >
              <h2 className="mb-4 text-sm font-bold">
                {editingId ? 'ویرایش تمرین' : 'تمرین جدید'}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="label">فرد</label>
                  <select
                    className="input"
                    value={form.memberId}
                    onChange={(e) => setForm({ ...form, memberId: e.target.value })}
                    required
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">نوع تمرین</label>
                  <select
                    className="input"
                    value={form.exerciseType}
                    onChange={(e) => setForm({ ...form, exerciseType: e.target.value })}
                  >
                    {EXERCISE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">شدت</label>
                  <select
                    className="input"
                    value={form.intensity}
                    onChange={(e) =>
                      setForm({ ...form, intensity: e.target.value as Intensity })
                    }
                  >
                    {INTENSITY_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">ست</label>
                  <input
                    className="input"
                    type="number"
                    min={1}
                    value={form.sets}
                    onChange={(e) => setForm({ ...form, sets: Number(e.target.value) })}
                    required
                  />
                </div>
                <div>
                  <label className="label">تکرار</label>
                  <input
                    className="input"
                    type="number"
                    min={1}
                    value={form.reps}
                    onChange={(e) => setForm({ ...form, reps: Number(e.target.value) })}
                    required
                  />
                </div>
                <div>
                  <label className="label">وزنه (کیلوگرم)</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    step={0.5}
                    value={form.weight}
                    onChange={(e) => setForm({ ...form, weight: Number(e.target.value) })}
                    required
                  />
                </div>
                <div>
                  <label className="label">مدت (دقیقه)</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    value={form.durationMin}
                    onChange={(e) => setForm({ ...form, durationMin: Number(e.target.value) })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">یادداشت</label>
                  <input
                    className="input"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="اختیاری"
                  />
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <button type="submit" className="btn-primary">
                  ذخیره
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    setShowForm(false)
                    setEditingId(null)
                  }}
                >
                  انصراف
                </button>
              </div>
            </form>
          )}

          {!members.length ? (
            <EmptyState
              title="ابتدا عضو اضافه کنید"
              description="برای ثبت تمرین باید حداقل یک عضو در سیستم باشد."
            />
          ) : !workouts.length ? (
            <EmptyState
              title="تمرینی برای این روز نیست"
              description="با دکمه «ثبت تمرین» اولین جلسه را اضافه کنید."
            />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[var(--border)]">
              <table className="w-full text-sm">
                <thead className="bg-[var(--surface-muted)] text-[var(--text-muted)]">
                  <tr>
                    <th className="px-3 py-3 text-right font-medium">فرد</th>
                    <th className="px-3 py-3 text-right font-medium">تمرین</th>
                    <th className="px-3 py-3 text-right font-medium">ست×تکرار</th>
                    <th className="px-3 py-3 text-right font-medium">وزنه</th>
                    <th className="px-3 py-3 text-right font-medium">شدت</th>
                    <th className="px-3 py-3 text-left font-medium">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {workouts.map((w) => (
                    <tr key={w.id} className="border-t border-[var(--border)]">
                      <td className="px-3 py-3 font-medium">{w.memberName}</td>
                      <td className="px-3 py-3">{w.exerciseType}</td>
                      <td className="px-3 py-3">
                        {w.sets}×{w.reps}
                      </td>
                      <td className="px-3 py-3">{w.weight} kg</td>
                      <td className="px-3 py-3">{w.intensity}</td>
                      <td className="px-3 py-3">
                        <div className="flex justify-end gap-1">
                          <button type="button" className="btn-ghost !px-2 !py-1.5" onClick={() => startEdit(w)}>
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn-ghost !px-2 !py-1.5 text-red-600"
                            onClick={() => void remove(w.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
