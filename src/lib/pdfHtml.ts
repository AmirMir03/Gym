import type { AttendanceRecord, DashboardStats, Member, Workout } from '../types'
import { formatJalali } from './jalali'

function shell(title: string, body: string) {
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <style>
    @font-face {
      font-family: 'Vazirmatn';
      src: local('Vazirmatn'), local('Tahoma');
      font-weight: 400 800;
    }
    body {
      font-family: Vazirmatn, Tahoma, sans-serif;
      color: #1a1f29;
      padding: 28px;
      direction: rtl;
    }
    h1 { font-size: 22px; margin: 0 0 6px; }
    .meta { color: #667690; font-size: 12px; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #d5dae3; padding: 8px 10px; text-align: right; }
    th { background: #ecfdf8; color: #047856; }
    .stat { display: inline-block; margin: 0 12px 12px 0; padding: 10px 14px; background: #f6f7f9; border-radius: 10px; }
    .stat b { display: block; font-size: 18px; margin-top: 4px; }
  </style>
</head>
<body>
  <h1>${title}</h1>
  ${body}
</body>
</html>`
}

export function attendanceReportHtml(
  dateIso: string,
  records: AttendanceRecord[],
  members: Member[],
) {
  const map = new Map(records.map((r) => [r.memberId, r]))
  const rows = members
    .map((m, i) => {
      const rec = map.get(m.id)
      const status = !rec ? 'ثبت‌نشده' : rec.present ? 'حاضر' : 'غایب'
      return `<tr>
        <td>${i + 1}</td>
        <td>${escapeHtml(m.name)}</td>
        <td>${status}</td>
        <td>${escapeHtml(rec?.note ?? '')}</td>
      </tr>`
    })
    .join('')

  return shell(
    'گزارش حضور و غیاب',
    `<div class="meta">${formatJalali(dateIso, true)} — ${dateIso}</div>
     <table>
       <thead><tr><th>#</th><th>نام</th><th>وضعیت</th><th>یادداشت</th></tr></thead>
       <tbody>${rows || '<tr><td colspan="4">موردی نیست</td></tr>'}</tbody>
     </table>`,
  )
}

export function workoutsReportHtml(workouts: Workout[], title: string) {
  const rows = workouts
    .map(
      (w) => `<tr>
      <td>${formatJalali(w.date)}<br/><span style="color:#8593ab;font-size:10px">${w.date}</span></td>
      <td>${escapeHtml(w.memberName)}</td>
      <td>${escapeHtml(w.exerciseType)}</td>
      <td>${w.sets}×${w.reps}</td>
      <td>${w.weight}</td>
      <td>${escapeHtml(w.intensity)}</td>
      <td>${w.durationMin}</td>
      <td>${escapeHtml(w.notes)}</td>
    </tr>`,
    )
    .join('')

  return shell(
    title,
    `<div class="meta">تعداد رکورد: ${workouts.length.toLocaleString('fa-IR')}</div>
     <table>
       <thead>
         <tr>
           <th>تاریخ</th><th>فرد</th><th>تمرین</th><th>ست×تکرار</th>
           <th>وزنه</th><th>شدت</th><th>دقیقه</th><th>یادداشت</th>
         </tr>
       </thead>
       <tbody>${rows || '<tr><td colspan="8">موردی نیست</td></tr>'}</tbody>
     </table>`,
  )
}

export function summaryReportHtml(stats: DashboardStats) {
  const rows = stats.topExercises
    .map((e) => `<tr><td>${escapeHtml(e.name)}</td><td>${e.count}</td></tr>`)
    .join('')

  return shell(
    'خلاصه داشبورد (۳۰ روز)',
    `<div class="stat">اعضا<b>${stats.totalMembers.toLocaleString('fa-IR')}</b></div>
     <div class="stat">تمرینات<b>${stats.totalWorkouts.toLocaleString('fa-IR')}</b></div>
     <div class="stat">حجم کل (کیلو)<b>${stats.totalVolume.toLocaleString('fa-IR')}</b></div>
     <div class="stat">حضور<b>${stats.presentCount.toLocaleString('fa-IR')}</b></div>
     <h2 style="font-size:16px;margin:18px 0 10px">پرتمرین‌ترین حرکات</h2>
     <table>
       <thead><tr><th>تمرین</th><th>تعداد</th></tr></thead>
       <tbody>${rows || '<tr><td colspan="2">موردی نیست</td></tr>'}</tbody>
     </table>`,
  )
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
