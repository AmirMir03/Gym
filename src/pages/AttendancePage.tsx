import { useCallback, useEffect, useMemo, useState } from 'react'
import { JalaliCalendar } from '../components/JalaliCalendar'
import { EmptyState, PageHeader } from '../components/ui'
import { useGymApi } from '../lib/api'
import { formatJalali, todayJalaliParts } from '../lib/jalali'
import type { AttendanceRecord, Member } from '../types'
import { Check, X } from 'lucide-react'

export function AttendancePage() {
  const api = useGymApi()
  const today = todayJalaliParts()
  const [jy, setJy] = useState(today.jy)
  const [jm, setJm] = useState(today.jm)
  const [selectedIso, setSelectedIso] = useState(today.iso)
  const [members, setMembers] = useState<Member[]>([])
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [savingId, setSavingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    const [m, a] = await Promise.all([api.getMembers(), api.getAttendance(selectedIso)])
    setMembers(m)
    setRecords(a)
  }, [api, selectedIso])

  useEffect(() => {
    void load()
  }, [load])

  const byMember = useMemo(() => {
    const map = new Map(records.map((r) => [r.memberId, r]))
    return map
  }, [records])

  async function mark(memberId: string, present: boolean) {
    setSavingId(memberId)
    try {
      await api.setAttendance({ memberId, date: selectedIso, present })
      await load()
    } finally {
      setSavingId(null)
    }
  }

  const presentCount = records.filter((r) => r.present).length
  const absentCount = records.filter((r) => !r.present).length

  return (
    <div>
      <PageHeader
        title="حضور و غیاب روزانه"
        subtitle={`تاریخ انتخابی: ${formatJalali(selectedIso, true)}`}
      />

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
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

        <div>
          <div className="mb-4 flex flex-wrap gap-3 text-sm">
            <span className="rounded-xl bg-brand-600/15 px-3 py-1.5 text-brand-700 dark:text-brand-300">
              حاضر: {presentCount.toLocaleString('fa-IR')}
            </span>
            <span className="rounded-xl bg-red-500/10 px-3 py-1.5 text-red-600 dark:text-red-300">
              غایب: {absentCount.toLocaleString('fa-IR')}
            </span>
            <span className="rounded-xl bg-[var(--surface-muted)] px-3 py-1.5 text-[var(--text-muted)]">
              کل اعضا: {members.length.toLocaleString('fa-IR')}
            </span>
          </div>

          {!members.length ? (
            <EmptyState
              title="عضوی ثبت نشده"
              description="ابتدا از بخش اعضا، افراد باشگاه را اضافه کنید."
            />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[var(--border)]">
              <table className="w-full text-sm">
                <thead className="bg-[var(--surface-muted)] text-[var(--text-muted)]">
                  <tr>
                    <th className="px-4 py-3 text-right font-medium">نام</th>
                    <th className="px-4 py-3 text-right font-medium">وضعیت</th>
                    <th className="px-4 py-3 text-left font-medium">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => {
                    const rec = byMember.get(m.id)
                    const status = !rec ? 'ثبت‌نشده' : rec.present ? 'حاضر' : 'غایب'
                    return (
                      <tr key={m.id} className="border-t border-[var(--border)]">
                        <td className="px-4 py-3 font-medium">{m.name}</td>
                        <td className="px-4 py-3">
                          <span
                            className={[
                              'inline-flex rounded-lg px-2.5 py-1 text-xs font-medium',
                              status === 'حاضر'
                                ? 'bg-brand-600/15 text-brand-700 dark:text-brand-300'
                                : status === 'غایب'
                                  ? 'bg-red-500/10 text-red-600 dark:text-red-300'
                                  : 'bg-[var(--surface-muted)] text-[var(--text-muted)]',
                            ].join(' ')}
                          >
                            {status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              className="btn-primary !px-3 !py-1.5"
                              disabled={savingId === m.id}
                              onClick={() => void mark(m.id, true)}
                            >
                              <Check size={14} />
                              حاضر
                            </button>
                            <button
                              type="button"
                              className="btn-ghost !px-3 !py-1.5 text-red-600 dark:text-red-300"
                              disabled={savingId === m.id}
                              onClick={() => void mark(m.id, false)}
                            >
                              <X size={14} />
                              غایب
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
