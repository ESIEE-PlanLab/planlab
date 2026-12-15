import React, { useMemo } from 'react'
import { useTeam } from './Team.jsx'
import dayjs from 'dayjs'
import { SchedulerData, CellUnit, ViewType } from 'react-big-schedule'
import { mondayOf, semesterWeeks } from '../semester.js'
import { displayStatus, PLANNING_STATUSES } from '../tasks.js'
import '../styles/semester.css'

const DATE = 'YYYY-MM-DD'

function semesterMonths(startDate, endDate) {
  const scheduler = new SchedulerData(
    startDate,
    ViewType.Custom,
    false,
    false,
    { headerEnabled: false },
    {
      getCustomDateFunc: () => ({ startDate, endDate, cellUnit: CellUnit.Month }),
    },
  )
  return scheduler.headers.map(({ time }) => dayjs(time).locale('fr'))
}

export function SemesterGrid({ start, end, tasks, weekend, date, setDate, sidebar, weekFocus }) {
  const team = useTeam()
  const first = start.format(DATE)
  const last = end.format(DATE)
  const months = useMemo(() => semesterMonths(first, last), [first, last])
  const weeks = semesterWeeks(first, last, tasks, weekend)
  const scale = Math.max(5, ...weeks.map((week) => week.tasks.length))
  const selected = weeks.find((w) => w.start === mondayOf(date))
  const today = mondayOf(dayjs())
  return (
    <div className="semester-layout">
      <div className="semester-scroll" role="region" aria-label="Semaines du semestre" tabIndex={0}>
        <div className="semester-grid">
          {months.map((month) => {
            const key = month.format('YYYY-MM')
            return (
              <section key={key} className="semester-month">
                <h3>{month.format('MMMM')}</h3>
                {weeks
                  .filter((w) => w.month === key)
                  .map((week) => {
                    const counts = new Map()
                    for (const task of week.tasks) {
                      const state = team?.state(task) ?? displayStatus(task)
                      counts.set(state, (counts.get(state) || 0) + 1)
                    }
                    const overloaded =
                      team &&
                      Array.from({ length: weekend ? 7 : 5 }, (_, i) =>
                        dayjs(week.start).add(i, 'day').format(DATE),
                      ).some((d) => team.load(d).excess > 0)
                    const label =
                      'Semaine ' +
                      week.number +
                      ', ' +
                      week.period +
                      ', ' +
                      week.tasks.length +
                      (week.tasks.length === 1 ? ' tâche' : ' tâches')
                    return (
                      <button
                        key={week.start}
                        className="semester-week"
                        aria-label={label + (overloaded ? ' · Surcharge' : '')}
                        data-overload={overloaded}
                        aria-pressed={weekFocus && week === selected}
                        aria-current={week.start === today ? 'date' : undefined}
                        onClick={() => {
                          team?.close()
                          setDate(week.anchor)
                        }}
                      >
                        <b>
                          S{String(week.number).padStart(2, '0')}
                          {overloaded ? ' !' : ''}
                        </b>
                        <span className="semester-bars">
                          {[...counts].map(([state, count]) => (
                            <i
                              key={state}
                              className={'status-' + state}
                              style={{ width: (100 * count) / scale + '%' }}
                              title={PLANNING_STATUSES[state] + ' · ' + count}
                            />
                          ))}
                        </span>
                        <span className="week-total">{week.tasks.length || '–'}</span>
                      </button>
                    )
                  })}
              </section>
            )
          })}
        </div>
      </div>
      <div className="daily-sidebar">{sidebar}</div>
    </div>
  )
}
