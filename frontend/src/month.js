import dayjs from 'dayjs'
import 'dayjs/locale/fr'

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
