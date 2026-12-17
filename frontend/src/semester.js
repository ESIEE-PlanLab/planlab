import dayjs from 'dayjs'
import isoWeek from 'dayjs/plugin/isoWeek'
import 'dayjs/locale/fr'
import { taskEnd } from './tasks.js'

dayjs.extend(isoWeek)
const DATE = 'YYYY-MM-DD'

export function semesterWeeks(first, last, tasks, weekend) {
  const ranges = tasks
    .filter((t) => t.scheduledDate)
    .map((task) => ({ task, end: taskEnd(task) }))
    .sort(
      (a, b) =>
        a.task.scheduledDate.localeCompare(b.task.scheduledDate) ||
        a.task.name.localeCompare(b.task.name, 'fr'),
    )
  const weeks = []
  for (
    let monday = dayjs(first).locale('fr').startOf('isoWeek');
    monday.format(DATE) <= last;
    monday = monday.add(1, 'week')
  ) {
    const start = monday.format(DATE)
    const end = monday.add(weekend ? 6 : 4, 'day')
    const thursday = monday.add(3, 'day').format(DATE)
    // Le jeudi détermine le mois. Garder les semaines de bord dans le semestre affiché.
    const anchor = thursday < first ? first : thursday > last ? last : thursday
    weeks.push({
      start,
      anchor,
      number: monday.isoWeek(),
      month: anchor.slice(0, 7),
      period:
        monday.format(monday.year() === end.year() ? 'D MMM' : 'D MMM YYYY') +
        ' au ' +
        end.format('D MMM YYYY'),
      tasks: ranges
        .filter((r) => r.task.scheduledDate <= end.format(DATE) && r.end >= start)
        .map((r) => r.task),
    })
  }
  return weeks
}

export function mondayOf(date) {
  return dayjs(date).startOf('isoWeek').format(DATE)
}
