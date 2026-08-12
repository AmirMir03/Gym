import * as jalaali from 'jalaali-js'

const PERSIAN_WEEKDAYS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج']
const PERSIAN_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
]

export function toIsoDate(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function gregorianToJalali(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return jalaali.toJalaali(y, m, d)
}

export function jalaliToGregorian(jy: number, jm: number, jd: number): string {
  const g = jalaali.toGregorian(jy, jm, jd)
  const m = String(g.gm).padStart(2, '0')
  const d = String(g.gd).padStart(2, '0')
  return `${g.gy}-${m}-${d}`
}

export function formatJalali(iso: string, withWeekday = false): string {
  const { jy, jm, jd } = gregorianToJalali(iso)
  const base = `${jd} ${PERSIAN_MONTHS[jm - 1]} ${jy}`
  if (!withWeekday) return base
  const date = new Date(iso + 'T12:00:00')
  // JS: 0=Sun ... convert to Persian week starting Saturday
  const jsDay = date.getDay()
  const persianIndex = (jsDay + 1) % 7
  return `${PERSIAN_WEEKDAYS[persianIndex]}، ${base}`
}

export function todayJalaliParts() {
  const iso = toIsoDate()
  return { iso, ...gregorianToJalali(iso) }
}

export function getMonthMatrix(jy: number, jm: number) {
  const daysInMonth = jalaali.jalaaliMonthLength(jy, jm)
  const firstIso = jalaliToGregorian(jy, jm, 1)
  const firstDate = new Date(firstIso + 'T12:00:00')
  const jsDay = firstDate.getDay()
  const startOffset = (jsDay + 1) % 7 // Saturday-first

  const cells: ({ jy: number; jm: number; jd: number; iso: string } | null)[] = []
  for (let i = 0; i < startOffset; i++) cells.push(null)
  for (let jd = 1; jd <= daysInMonth; jd++) {
    cells.push({ jy, jm, jd, iso: jalaliToGregorian(jy, jm, jd) })
  }
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

export function shiftJalaliMonth(jy: number, jm: number, delta: number) {
  let m = jm + delta
  let y = jy
  while (m < 1) {
    m += 12
    y -= 1
  }
  while (m > 12) {
    m -= 12
    y += 1
  }
  return { jy: y, jm: m }
}

export { PERSIAN_MONTHS, PERSIAN_WEEKDAYS }
