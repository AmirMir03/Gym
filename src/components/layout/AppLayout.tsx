import { NavLink, Outlet } from 'react-router-dom'
import {
  LayoutDashboard,
  CalendarCheck2,
  Dumbbell,
  Users,
  FileText,
  Moon,
  Sun,
  Activity,
} from 'lucide-react'
import { useTheme } from '../../contexts/ThemeContext'

const links = [
  { to: '/', label: 'داشبورد', icon: LayoutDashboard, end: true },
  { to: '/attendance', label: 'حضور و غیاب', icon: CalendarCheck2 },
  { to: '/workouts', label: 'تمرینات', icon: Dumbbell },
  { to: '/members', label: 'اعضا', icon: Users },
  { to: '/reports', label: 'گزارش PDF', icon: FileText },
]

export function AppLayout() {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="flex h-full min-h-screen" dir="rtl">
      <aside className="panel m-3 flex w-64 shrink-0 flex-col overflow-hidden animate-fade-in">
        <div className="border-b border-[var(--border)] px-5 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-glow dark:bg-brand-500 dark:text-ink-950">
              <Activity className="h-6 w-6" />
            </div>
            <div>
              <div className="text-lg font-extrabold tracking-tight text-[var(--text)]">باشگاه من</div>
              <div className="text-xs text-[var(--text-muted)]">مدیریت تمرین · آفلاین</div>
            </div>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-1 p-3">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
            >
              <Icon className="h-4.5 w-4.5 shrink-0" size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[var(--border)] p-3">
          <button type="button" className="btn-ghost w-full" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            {theme === 'dark' ? 'حالت روشن' : 'حالت تاریک'}
          </button>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden p-3 pr-0">
        <div className="panel flex-1 overflow-auto p-6 animate-fade-up">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
