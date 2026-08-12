import { useCallback, useEffect, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useGymApi } from '../lib/api'
import { formatJalali } from '../lib/jalali'
import type { DashboardStats } from '../types'
import { PageHeader, StatCard } from '../components/ui'
import { useTheme } from '../contexts/ThemeContext'

const PIE_COLORS = ['#059670', '#34d3ae', '#0ea5e9', '#f59e0b', '#ef4444', '#8b5cf6']

export function DashboardPage() {
  const api = useGymApi()
  const { theme } = useTheme()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [days, setDays] = useState(30)

  const load = useCallback(async () => {
    const data = await api.getDashboardStats(days)
    setStats(data)
  }, [api, days])

  useEffect(() => {
    void load()
  }, [load])

  const axisColor = theme === 'dark' ? '#8593ab' : '#667690'
  const gridColor = theme === 'dark' ? 'rgba(236,238,242,0.08)' : 'rgba(26,31,41,0.08)'

  if (!stats) {
    return <div className="text-[var(--text-muted)]">در حال آماده‌سازی داشبورد...</div>
  }

  const volumeData = stats.volumeByDate.map((d) => ({
    ...d,
    label: formatJalali(d.date),
  }))
  const attendanceData = stats.attendanceByDate.map((d) => ({
    ...d,
    label: formatJalali(d.date),
  }))

  return (
    <div>
      <PageHeader
        title="داشبورد پیشرفت"
        subtitle="نمای کلی حضور، حجم تمرین و روند پیشرفت"
        actions={
          <select
            className="input !w-auto"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            <option value={7}>۷ روز اخیر</option>
            <option value={30}>۳۰ روز اخیر</option>
            <option value={90}>۹۰ روز اخیر</option>
          </select>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="تعداد اعضا" value={stats.totalMembers} delay={0} />
        <StatCard label="ثبت تمرین" value={stats.totalWorkouts} hint={`در ${days} روز`} delay={60} />
        <StatCard
          label="حجم کل (کیلو)"
          value={stats.totalVolume.toLocaleString('fa-IR')}
          delay={120}
        />
        <StatCard label="حضور ثبت‌شده" value={stats.presentCount} delay={180} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/40 p-4">
          <h2 className="mb-4 text-sm font-bold">روند حجم تمرین</h2>
          <div className="h-64">
            {volumeData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={volumeData}>
                  <defs>
                    <linearGradient id="vol" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b991" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#10b991" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 10 }} hide={volumeData.length > 14} />
                  <YAxis tick={{ fill: axisColor, fontSize: 11 }} width={48} />
                  <Tooltip
                    contentStyle={{
                      background: theme === 'dark' ? '#151a24' : '#fff',
                      border: '1px solid var(--border)',
                      borderRadius: 12,
                      direction: 'rtl',
                    }}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.label ?? ''}
                    formatter={(v: number) => [v.toLocaleString('fa-IR'), 'حجم']}
                  />
                  <Area type="monotone" dataKey="volume" stroke="#10b991" fill="url(#vol)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty />
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/40 p-4">
          <h2 className="mb-4 text-sm font-bold">حضور روزانه</h2>
          <div className="h-64">
            {attendanceData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attendanceData}>
                  <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 10 }} hide={attendanceData.length > 14} />
                  <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} width={32} />
                  <Tooltip
                    contentStyle={{
                      background: theme === 'dark' ? '#151a24' : '#fff',
                      border: '1px solid var(--border)',
                      borderRadius: 12,
                      direction: 'rtl',
                    }}
                    formatter={(v: number) => [v.toLocaleString('fa-IR'), 'نفر حاضر']}
                  />
                  <Bar dataKey="count" fill="#0ea5e9" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty />
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/40 p-4">
          <h2 className="mb-4 text-sm font-bold">پرتمرین‌ترین حرکات</h2>
          <div className="h-64">
            {stats.topExercises.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.topExercises} layout="vertical" margin={{ right: 16, left: 8 }}>
                  <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={90}
                    tick={{ fill: axisColor, fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      background: theme === 'dark' ? '#151a24' : '#fff',
                      border: '1px solid var(--border)',
                      borderRadius: 12,
                      direction: 'rtl',
                    }}
                  />
                  <Bar dataKey="count" fill="#059670" radius={[0, 8, 8, 0]} name="تعداد" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty />
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/40 p-4">
          <h2 className="mb-4 text-sm font-bold">توزیع شدت تمرین</h2>
          <div className="h-64">
            {stats.intensityBreakdown.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.intensityBreakdown}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={3}
                  >
                    {stats.intensityBreakdown.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: theme === 'dark' ? '#151a24' : '#fff',
                      border: '1px solid var(--border)',
                      borderRadius: 12,
                      direction: 'rtl',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty />
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

function ChartEmpty() {
  return (
    <div className="flex h-full items-center justify-center text-sm text-[var(--text-muted)]">
      هنوز داده‌ای برای نمایش نیست
    </div>
  )
}
