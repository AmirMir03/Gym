import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { EmptyState, PageHeader } from '../components/ui'
import { useGymApi } from '../lib/api'
import type { Member } from '../types'
import { Pencil, Plus, Trash2 } from 'lucide-react'

export function MembersPage() {
  const api = useGymApi()
  const [members, setMembers] = useState<Member[]>([])
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setMembers(await api.getMembers())
  }, [api])

  useEffect(() => {
    void load()
  }, [load])

  function resetForm() {
    setName('')
    setPhone('')
    setNotes('')
    setEditingId(null)
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    if (editingId) {
      await api.updateMember({ id: editingId, name, phone, notes })
    } else {
      await api.createMember({ name, phone, notes })
    }
    resetForm()
    await load()
  }

  function startEdit(m: Member) {
    setEditingId(m.id)
    setName(m.name)
    setPhone(m.phone)
    setNotes(m.notes)
  }

  async function remove(id: string) {
    if (!confirm('حذف این عضو و تمام داده‌های مرتبط؟')) return
    await api.deleteMember(id)
    if (editingId === id) resetForm()
    await load()
  }

  return (
    <div>
      <PageHeader
        title="مدیریت اعضا"
        subtitle="افراد باشگاه را برای حضور و ثبت تمرین اضافه کنید"
      />

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <form
          onSubmit={onSubmit}
          className="h-fit rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/50 p-4"
        >
          <h2 className="mb-4 text-sm font-bold">
            {editingId ? 'ویرایش عضو' : 'عضو جدید'}
          </h2>
          <div className="space-y-3">
            <div>
              <label className="label">نام و نام خانوادگی</label>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="مثلاً علی محمدی"
              />
            </div>
            <div>
              <label className="label">تلفن</label>
              <input
                className="input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="اختیاری"
              />
            </div>
            <div>
              <label className="label">یادداشت</label>
              <textarea
                className="input min-h-[90px] resize-y"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="اهداف، محدودیت‌ها و ..."
              />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="submit" className="btn-primary">
              <Plus size={16} />
              {editingId ? 'بروزرسانی' : 'افزودن'}
            </button>
            {editingId ? (
              <button type="button" className="btn-ghost" onClick={resetForm}>
                انصراف
              </button>
            ) : null}
          </div>
        </form>

        <div>
          {!members.length ? (
            <EmptyState
              title="هنوز عضوی ندارید"
              description="اولین عضو را از فرم سمت راست اضافه کنید."
            />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[var(--border)]">
              <table className="w-full text-sm">
                <thead className="bg-[var(--surface-muted)] text-[var(--text-muted)]">
                  <tr>
                    <th className="px-4 py-3 text-right font-medium">نام</th>
                    <th className="px-4 py-3 text-right font-medium">تلفن</th>
                    <th className="px-4 py-3 text-right font-medium">یادداشت</th>
                    <th className="px-4 py-3 text-left font-medium">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.id} className="border-t border-[var(--border)]">
                      <td className="px-4 py-3 font-medium">{m.name}</td>
                      <td className="px-4 py-3 text-[var(--text-muted)]">{m.phone || '—'}</td>
                      <td className="max-w-[220px] truncate px-4 py-3 text-[var(--text-muted)]">
                        {m.notes || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button type="button" className="btn-ghost !px-2 !py-1.5" onClick={() => startEdit(m)}>
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn-ghost !px-2 !py-1.5 text-red-600"
                            onClick={() => void remove(m.id)}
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
