import dayjs from 'dayjs'
import 'dayjs/locale/fr'
import { taskEnd } from './tasks.js'

// Une barre par semaine visible. Les tâches simultanées occupent des lignes distinctes.
export function weekBars(week, month, tasks) {
  const days = week.filter((date) => date.startsWith(month))
  const bars = []
  for (const task of tasks) {
    if (!task.scheduledDate) continue
    const end = taskEnd(task)
    const dates = days.filter((date) => date >= task.scheduledDate && date <= end)
    if (!dates.length) continue
    bars.push({
      task,
      dates,
      before: task.scheduledDate < dates[0],
      after: end > dates.at(-1),
    })
  }
  bars.sort((a, b) => a.dates[0].localeCompare(b.dates[0]) || b.dates.length - a.dates.length)
  const ends = []
  for (const bar of bars) {
    const free = ends.findIndex((end) => end < bar.dates[0])
    bar.row = free === -1 ? ends.length : free
    ends[bar.row] = bar.dates.at(-1)
  }
  return bars
}

export function monthWeeks(date, weekend = true) {
  const month = dayjs(date).locale('fr').startOf('month')
  const weeks = []
  for (
    let monday = month.startOf('week');
    monday.isBefore(month.add(1, 'month'));
    monday = monday.add(1, 'week')
  ) {
    const days = Array.from({ length: weekend ? 7 : 5 }, (_, i) => monday.add(i, 'day'))
    if (days.some((day) => day.isSame(month, 'month')))
      weeks.push(days.map((day) => day.format('YYYY-MM-DD')))
  }
  return weeks
}
