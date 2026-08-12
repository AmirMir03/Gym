import { shiftJalaliMonth, getMonthMatrix, PERSIAN_MONTHS, PERSIAN_WEEKDAYS, todayJalaliParts } from '../lib/jalali'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface Props {
  jy: number
  jm: number
  selectedIso: string
  onMonthChange: (jy: number, jm: number) => void
  onSelect: (iso: string) => void
}

export function JalaliCalendar({ jy, jm, selectedIso, onMonthChange, onSelect }: Props) {
  const cells = getMonthMatrix(jy, jm)
  const today = todayJalaliParts().iso

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-4">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          className="btn-ghost !px-2 !py-2"
          onClick={() => {
            const n = shiftJalaliMonth(jy, jm, 1)
            onMonthChange(n.jy, n.jm)
          }}
          aria-label="ماه بعد"
        >
          <ChevronRight size={18} />
        </button>
        <div className="text-base font-bold">
          {PERSIAN_MONTHS[jm - 1]} {jy}
        </div>
        <button
          type="button"
          className="btn-ghost !px-2 !py-2"
          onClick={() => {
            const n = shiftJalaliMonth(jy, jm, -1)
            onMonthChange(n.jy, n.jm)
          }}
          aria-label="ماه قبل"
        >
          <ChevronLeft size={18} />
        </button>
      </div>

      <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs text-[var(--text-muted)]">
        {PERSIAN_WEEKDAYS.map((d) => (
          <div key={d} className="py-1 font-medium">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`e-${idx}`} className="aspect-square" />
          const selected = cell.iso === selectedIso
          const isToday = cell.iso === today
          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => onSelect(cell.iso)}
              className={[
                'aspect-square rounded-xl text-sm font-medium transition',
                selected
                  ? 'bg-brand-600 text-white shadow-glow dark:bg-brand-500 dark:text-ink-950'
                  : isToday
                    ? 'border border-brand-500/50 text-brand-700 dark:text-brand-300'
                    : 'hover:bg-[var(--accent-soft)] text-[var(--text)]',
              ].join(' ')}
            >
              {cell.jd}
            </button>
          )
        })}
      </div>
    </div>
  )
}
