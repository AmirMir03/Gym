import { useState } from 'react'
import { FileDown, Loader2 } from 'lucide-react'
import { PageHeader } from '../components/ui'
import { useGymApi } from '../lib/api'
import { attendanceReportHtml, summaryReportHtml, workoutsReportHtml } from '../lib/pdfHtml'
import { formatJalali, toIsoDate } from '../lib/jalali'

export function ReportsPage() {
  const api = useGymApi()
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [dateIso, setDateIso] = useState(toIsoDate())

  async function exportHtml(html: string, name: string) {
    const result = await api.exportHtmlPdf(html, name)
    if (result.ok && result.path) {
      setMessage(`ذخیره شد: ${result.path}`)
      await api.openPath(result.path)
    } else {
      setMessage('ذخیره لغو شد.')
    }
  }

  async function exportAttendance() {
    setBusy('attendance')
    setMessage(null)
    try {
      const [members, records] = await Promise.all([
        api.getMembers(),
        api.getAttendance(dateIso),
      ])
      await exportHtml(
        attendanceReportHtml(dateIso, records, members),
        `hozor-${dateIso.replaceAll('-', '')}.pdf`,
      )
    } finally {
      setBusy(null)
    }
  }

  async function exportWorkouts() {
    setBusy('workouts')
    setMessage(null)
    try {
      const workouts = await api.getWorkouts({})
      await exportHtml(workoutsReportHtml(workouts, 'گزارش کامل تمرینات'), 'tamrinat-kol.pdf')
    } finally {
      setBusy(null)
    }
  }

  async function exportTodayWorkouts() {
    setBusy('today')
    setMessage(null)
    try {
      const workouts = await api.getWorkouts({ date: dateIso })
      await exportHtml(
        workoutsReportHtml(workouts, `تمرینات ${formatJalali(dateIso)}`),
        `tamrinat-${dateIso.replaceAll('-', '')}.pdf`,
      )
    } finally {
      setBusy(null)
    }
  }

  async function exportSummary() {
    setBusy('summary')
    setMessage(null)
    try {
      const stats = await api.getDashboardStats(30)
      await exportHtml(summaryReportHtml(stats), 'kholase-30rooz.pdf')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div>
      <PageHeader
        title="خروجی گزارش PDF"
        subtitle="گزارش‌های فارسی RTL به‌صورت فایل PDF روی ویندوز ذخیره می‌شوند"
      />

      <div className="mb-6 max-w-sm">
        <label className="label">تاریخ مبنا (برای حضور / تمرین روزانه)</label>
        <input
          type="date"
          className="input"
          value={dateIso}
          onChange={(e) => setDateIso(e.target.value)}
        />
        <p className="mt-2 text-xs text-[var(--text-muted)]">
          معادل شمسی: {formatJalali(dateIso, true)}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ReportCard
          title="گزارش حضور و غیاب"
          description="لیست اعضا و وضعیت حضور در تاریخ انتخابی"
          busy={busy === 'attendance'}
          onClick={() => void exportAttendance()}
        />
        <ReportCard
          title="تمرینات همان روز"
          description="همه تمرین‌های ثبت‌شده در تاریخ مبنا"
          busy={busy === 'today'}
          onClick={() => void exportTodayWorkouts()}
        />
        <ReportCard
          title="کل لاگ تمرینات"
          description="خروجی کامل تمام تمرین‌های ذخیره‌شده"
          busy={busy === 'workouts'}
          onClick={() => void exportWorkouts()}
        />
        <ReportCard
          title="خلاصه داشبورد (۳۰ روز)"
          description="آمار کلی و پرتمرین‌ترین حرکات"
          busy={busy === 'summary'}
          onClick={() => void exportSummary()}
        />
      </div>

      {message ? (
        <p className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--accent-soft)] px-4 py-3 text-sm">
          {message}
        </p>
      ) : null}
    </div>
  )
}

function ReportCard({
  title,
  description,
  busy,
  onClick,
}: {
  title: string
  description: string
  busy: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/50 p-5 text-right transition hover:border-brand-500/40 hover:shadow-glow disabled:opacity-60"
    >
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-base font-bold">{title}</h3>
        {busy ? (
          <Loader2 className="animate-spin text-brand-500" size={18} />
        ) : (
          <FileDown size={18} className="text-brand-600 dark:text-brand-400" />
        )}
      </div>
      <p className="text-sm text-[var(--text-muted)]">{description}</p>
    </button>
  )
}
