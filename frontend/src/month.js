import dayjs from 'dayjs'
import 'dayjs/locale/fr'
import { taskEnd } from './tasks.js'

// Une barre par semaine visible. Les tâches simultanées occupent des lignes distinctes.
export function weekBars(week, month, tasks) {
  const days = month ? week.filter((date) => date.startsWith(month)) : week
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

export function monthRange(date) {
  const month = dayjs(date).locale('fr')
  return {
    first: month.startOf('month').format('YYYY-MM-DD'),
    last: month.endOf('month').format('YYYY-MM-DD'),
  }
}

export function monthConnections(tasks, links, chainIds, range) {
  const byId = new Map(tasks.map((t) => [t.id, t]))
  const jumps = []
  for (const { from, to, flexible, gap } of links || []) {
    if (!chainIds.has(from)) continue
    const a = byId.get(from),
      b = byId.get(to)
    if (!a?.scheduledDate || !b?.scheduledDate) continue
    const visible = (t) => t.scheduledDate <= range.last && taskEnd(t) >= range.first
    if (visible(a) === visible(b)) continue
    const other = visible(a) ? b : a
    jumps.push({
      local: visible(a) ? a : b,
      other,
      forward: other.scheduledDate > range.last,
      incoming: visible(b),
      flexible,
      gap,
    })
  }
  return jumps
}

export function monthWeeks(date, weekend = true, range = monthRange(date)) {
  const start = dayjs(range.first).locale('fr')
  const end = dayjs(range.last)
  const weeks = []
  for (
    let monday = start.startOf('week');
    !monday.isAfter(end, 'day');
    monday = monday.add(1, 'week')
  ) {
    const days = Array.from({ length: weekend ? 7 : 5 }, (_, i) => monday.add(i, 'day'))
    if (days.some((day) => !day.isBefore(start, 'day')))
      weeks.push(days.map((day) => day.format('YYYY-MM-DD')))
  }
  return weeks
}
