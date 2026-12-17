import React, { useRef, useState } from 'react'
import { weekBars } from '../month.js'
import dayjs from 'dayjs'
import { taskEnd, displayStatus, PLANNING_STATUSES } from '../tasks.js'
import '../styles/week.css'
import { Overload, useTeam } from './Team.jsx'

const dayNames = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.']

export function WeekGrid({ start, visible, weekend, selection, select, propose }) {
  const drag = useRef(null)
  const team = useTeam()
  const [target, setTarget] = useState(null)
  const days = dayNames
    .slice(0, weekend ? 7 : 5)
    .map((_, i) => start.add(i, 'day').format('YYYY-MM-DD'))
  const bars = weekBars(days, null, visible)
  const rows = Math.max(1, ...bars.map((bar) => bar.row + 1))
  function dateAt(event, dates) {
    const rect = event.currentTarget.getBoundingClientRect()
    const index = Math.floor(((event.clientX - rect.left) * dates.length) / rect.width)
    return dates[index] ?? dates[0]
  }
  function begin(e, task, date, edge) {
    e.stopPropagation()
    drag.current = { task, date, edge }
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', String(task.id))
  }
  function finish() {
    drag.current = null
    setTarget(null)
  }
  function drop(e, date) {
    if (!drag.current) return
    e.preventDefault()
    const { task, date: source, edge } = drag.current
    finish()
    if (date === source) return
    if (edge) {
      const first = edge === 'start' ? date : task.scheduledDate
      const last = edge === 'end' ? date : taskEnd(task)
      propose(task, first, dayjs(last).add(1, 'day'))
    } else {
      const offset = dayjs(date).diff(source, 'day')
      propose(task, dayjs(task.scheduledDate).add(offset, 'day'), null, true)
    }
  }
  return (
    <>
      <div className="week-scroll" role="region" aria-label="Planning hebdomadaire" tabIndex={0}>
        <div className="week-board" style={{ '--columns': days.length, '--rows': rows }}>
          {dayNames.slice(0, weekend ? 7 : 5).map((name, index) => {
            const current = start.add(index, 'day')
            const date = current.format('YYYY-MM-DD')
            return (
              <section
                key={date}
                style={{ gridColumn: index + 1 }}
                data-overload={team?.load(date).excess > 0}
                className="week-day"
                data-active={target === date || selection?.day === date}
                onClick={(event) => {
                  if (!event.target.closest('button')) select({ day: date })
                }}
                onDragOver={(e) => {
                  if (drag.current) {
                    e.preventDefault()
                    setTarget(date)
                  }
                }}
                onDrop={(e) => drop(e, date)}
              >
                <div>
                  <h3>
                    <button
                      aria-label={current.format('dddd D MMMM YYYY')}
                      aria-pressed={selection?.day === date}
                      onClick={() => select({ day: date })}
                    >
                      {name} {current.date()}
                    </button>
                  </h3>
                  {team && <Overload date={date} />}
                </div>
                {bars
                  .filter((bar) => bar.dates[0] === date)
                  .map(({ task, dates, row, before, after }) => {
                    const state = team?.state(task) ?? displayStatus(task)
                    const period = [dates[0], ...(dates.length > 1 ? [dates.at(-1)] : [])]
                      .map((d) => dayjs(d).locale('fr').format('D MMM'))
                      .join(' – ')
                    const label = [task.name, PLANNING_STATUSES[state], period].join(' · ')
                    const editable =
                      !!propose &&
                      task.status !== 'ARCHIVED' &&
                      task.canEdit !== false &&
                      (!team || (team.manage && task.status !== 'DONE'))
                    return (
                      <button
                        key={task.id}
                        className={'week-task status-' + state}
                        title={label}
                        aria-label={label}
                        style={{ gridRow: row + 2, '--span': dates.length }}
                        onDragOver={(e) => {
                          if (drag.current) {
                            e.preventDefault()
                            e.stopPropagation()
                            setTarget(dateAt(e, dates))
                          }
                        }}
                        onDrop={(e) => {
                          e.stopPropagation()
                          drop(e, dateAt(e, dates))
                        }}
                        data-created={selection?.createdId === task.id}
                        aria-pressed={selection?.taskId === task.id}
                        onClick={(e) =>
                          select({ day: e.detail ? dateAt(e, dates) : date, taskId: task.id })
                        }
                        draggable={editable}
                        onDragStart={(e) => begin(e, task, dateAt(e, dates))}
                        onDragEnd={finish}
                      >
                        {before && '← '}
                        {task.name}
                        {after && ' →'}
                        {editable &&
                          ['start', 'end'].map(
                            (edge) =>
                              (edge === 'start' ? !before : !after) && (
                                <span
                                  key={edge}
                                  className={'week-edge ' + edge}
                                  draggable
                                  onDragStart={(e) =>
                                    begin(e, task, edge === 'start' ? date : dates.at(-1), edge)
                                  }
                                  title={edge === 'start' ? 'Déplacer le début' : 'Déplacer la fin'}
                                />
                              ),
                          )}
                      </button>
                    )
                  })}
              </section>
            )
          })}
        </div>
      </div>
    </>
  )
}
