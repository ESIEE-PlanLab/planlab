import React, { useMemo } from 'react'
import dayjs from 'dayjs'
import { SchedulerData, CellUnit, ViewType } from 'react-big-schedule'
import { monthWeeks } from '../month.js'
import { displayStatus, PLANNING_STATUSES, taskEnd } from '../tasks.js'
import '../styles/semester.css'

const headings = ['L', 'Ma', 'Me', 'J', 'V', 'S', 'D']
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

export function SemesterGrid({ start, end, tasks, weekend, selection, select }) {
  const first = start.format(DATE)
  const last = end.format(DATE)
  const months = useMemo(() => semesterMonths(first, last), [first, last])
  const ranges = tasks.map((task) => ({
    start: task.scheduledDate,
    end: taskEnd(task),
    state: displayStatus(task),
  }))
  return (
    <div className="semester-grid">
      {months.map((month) => {
        const key = month.format('YYYY-MM')
        const name = month.format('MMMM')
        return (
          <section key={key} className="mini-month">
            <h3>{name}</h3>
            <table aria-label={month.format('MMMM YYYY')}>
              <thead>
                <tr>
                  {headings.slice(0, weekend ? 7 : 5).map((label) => (
                    <th key={label} scope="col">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {monthWeeks(month, weekend).map((week) => (
                  <tr key={week[0]}>
                    {week.map((date) => {
                      if (!date.startsWith(key)) return <td key={date} />
                      const states = [
                        ...new Set(
                          ranges
                            .filter((range) => range.start <= date && date <= range.end)
                            .map((range) => range.state),
                        ),
                      ]
                      const label = [
                        dayjs(date).locale('fr').format('dddd D MMMM YYYY'),
                        ...states.map((state) => PLANNING_STATUSES[state]),
                      ].join(', ')
                      return (
                        <td key={date}>
                          <button
                            type="button"
                            className={
                              states.length === 1 ? 'has-activity status-' + states[0] : ''
                            }
                            title={label}
                            aria-label={label}
                            aria-pressed={selection?.day === date}
                            onClick={() => select({ day: date })}
                          >
                            {Number(date.slice(-2))}
                            {states.length > 1 && (
                              <span className="day-markers" aria-hidden="true">
                                {states.map((state) => (
                                  <i key={state} className={'status-' + state} />
                                ))}
                              </span>
                            )}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )
      })}
    </div>
  )
}
