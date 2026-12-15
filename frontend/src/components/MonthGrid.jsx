import React from 'react'
import dayjs from 'dayjs'
import { tasksOnDay, PLANNING_STATUSES, displayStatus } from '../tasks.js'
import { monthWeeks } from '../month.js'

const weekdays = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.']
export function MonthGrid({ start, tasks, weekend, selection, select }) {
  const weeks = monthWeeks(start, weekend)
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
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((date) => {
                const current = date.startsWith(start.format('YYYY-MM'))
                return (
                  <td
                    key={date}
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
                      </button>
                    ) : (
                      <time dateTime={date}>{Number(date.slice(-2))}</time>
                    )}
                    {current &&
                      tasksOnDay(tasks, date).map((task) => {
                        const state = displayStatus(task)
                        const label = task.name + ' · ' + PLANNING_STATUSES[state]
                        return (
                          <button
                            key={task.id}
                            className={'month-task status-' + state}
                            title={label}
                            aria-label={label}
                            aria-pressed={selection?.taskId === task.id}
                            onClick={() => select({ day: date, taskId: task.id })}
                          >
                            {task.name}
                          </button>
                        )
                      })}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
