import type { ReactNode } from 'react'

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-[var(--text-muted)]">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

export function StatCard({
  label,
  value,
  hint,
  delay = 0,
}: {
  label: string
  value: string | number
  hint?: string
  delay?: number
}) {
  return (
    <div
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/50 p-4 animate-fade-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="text-xs font-medium text-[var(--text-muted)]">{label}</div>
      <div className="mt-2 text-2xl font-extrabold text-[var(--text)]">{value}</div>
      {hint ? <div className="mt-1 text-xs text-[var(--text-muted)]">{hint}</div> : null}
    </div>
  )
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--border)] px-6 py-12 text-center">
      <div className="text-base font-bold text-[var(--text)]">{title}</div>
      <p className="mt-2 text-sm text-[var(--text-muted)]">{description}</p>
    </div>
  )
}
