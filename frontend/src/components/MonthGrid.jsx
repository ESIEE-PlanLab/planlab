import React from 'react'
import { Overload, useTeam } from './Team.jsx'
import dayjs from 'dayjs'
import { PLANNING_STATUSES, displayStatus } from '../tasks.js'
import { monthWeeks, weekBars } from '../month.js'

const weekdays = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.']
export function MonthGrid({ start, tasks, weekend, selection, select }) {
  const weeks = monthWeeks(start, weekend)
  const team = useTeam()
  const month = start.format('YYYY-MM')
  const today = dayjs().format('YYYY-MM-DD')
  return (
    <div className="month-scroll" role="region" aria-label="Calendrier mensuel" tabIndex={0}>
      <table
        className="month-grid"
        style={{ '--weeks': weeks.length }}
        aria-label={start.format('MMMM YYYY')}
      >
        <thead>
          <tr>
            {weekdays.slice(0, weekend ? 7 : 5).map((day) => (
              <th scope="col" key={day}>
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => {
            const bars = weekBars(week, month, tasks)
            return (
              <tr key={week[0]}>
                {week.map((date) => {
                  const current = date.startsWith(month)
                  return (
                    <td
                      key={date}
                      data-overload={current && team?.load(date).excess > 0}
                      className={
                        current ? (selection?.day === date ? 'selected-day' : '') : 'adjacent'
                      }
                    >
                      {current ? (
                        <button
                          className="day-target"
                          type="button"
                          aria-label={dayjs(date).locale('fr').format('dddd D MMMM YYYY')}
                          aria-pressed={selection?.day === date && !selection.taskId}
                          onClick={() => select({ day: date })}
                        >
                          <time dateTime={date} aria-current={date === today ? 'date' : undefined}>
                            {Number(date.slice(-2))}
                          </time>
                          {team && <Overload date={date} />}
                        </button>
                      ) : (
                        <time dateTime={date}>{Number(date.slice(-2))}</time>
                      )}
                      <div className="month-bars">
                        {bars
                          .filter((bar) => bar.dates[0] === date)
                          .map(({ task, dates, row, before, after }) => {
                            const state = team?.state(task) ?? displayStatus(task)
                            const period = dates.map((d) => dayjs(d).locale('fr').format('D MMM'))
                            const label =
                              task.name +
                              ' · ' +
                              PLANNING_STATUSES[state] +
                              ' · ' +
                              period[0] +
                              (dates.length > 1 ? ' – ' + period.at(-1) : '')
                            return (
                              <button
                                key={task.id}
                                data-linked={selection.chain?.some((t) => t.id === task.id)}
                                className={'month-task status-' + state}
                                style={{ gridRow: row + 1, '--span': dates.length }}
                                title={label}
                                aria-label={label}
                                aria-pressed={selection?.taskId === task.id}
                                onClick={(event) => {
                                  const cell = event.currentTarget
                                    .closest('td')
                                    .getBoundingClientRect()
                                  const index = Math.floor((event.clientX - cell.left) / cell.width)
                                  select({
                                    day: event.detail ? (dates[index] ?? date) : date,
                                    taskId: task.id,
                                  })
                                }}
                              >
                                {before && '← '}
                                {team?.late(task) && '⚑ '}
                                {task.name}
                                {after && ' →'}
                              </button>
                            )
                          })}
                      </div>
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
