import React, { useRef, useState } from 'react'
import dayjs from 'dayjs'
import { tasksOnDay, taskEnd, taskType, displayStatus, PLANNING_STATUSES } from '../tasks.js'
import '../styles/week.css'
import { Overload, useTeam } from './Team.jsx'
import { number } from '../experimental.js'

const dayNames = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.']

export function WeekGrid({ start, tasks, visible, weekend, selection, select, propose }) {
  const drag = useRef(null)
  const team = useTeam()
  const [target, setTarget] = useState(null)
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
        <div className="week-board" style={{ '--columns': weekend ? 7 : 5 }}>
          {dayNames.slice(0, weekend ? 7 : 5).map((name, index) => {
            const current = start.add(index, 'day')
            const date = current.format('YYYY-MM-DD')
            const items = tasksOnDay(visible, date)
            const rest = index >= 5
            const empty = tasksOnDay(tasks, date).length
              ? 'Aucune tâche correspondante'
              : rest
                ? 'Week-end'
                : 'Aucune tâche prévue'
            return (
              <section
                key={date}
                data-overload={team?.load(date).excess > 0}
                className={'week-day' + (rest ? ' weekend-day' : '')}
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
                <h3>
                  <button
                    aria-label={current.format('dddd D MMMM YYYY')}
                    aria-pressed={selection?.day === date}
                    onClick={() => select({ day: date })}
                  >
                    {name} {current.date()}
                  </button>
                </h3>
                {team ? (
                  <Overload date={date} />
                ) : (
                  <div className="week-load" title="Mobilisation et capacité indisponibles">
                    <span aria-label="Charge indisponible">—</span>
                    <div className="load-track" />
                  </div>
                )}
                {!items.length && <p className="week-empty">{empty}</p>}
                {items.map((task) => {
                  const state = team?.state(task) ?? displayStatus(task)
                  const editable =
                    task.status !== 'ARCHIVED' && (!team || (team.manage && task.status !== 'DONE'))
                  return (
                    <button
                      key={task.id}
                      className="week-task"
                      data-linked={selection.chain?.some((t) => t.id === task.id)}
                      aria-pressed={selection?.taskId === task.id}
                      onClick={() => select({ day: date, taskId: task.id })}
                      draggable={editable}
                      onDragStart={(e) => begin(e, task, date)}
                      onDragEnd={finish}
                    >
                      <strong>{task.name}</strong>
                      <span>{team?.meta(task).project || taskType(task)}</span>
                      <span className={'week-state status-' + state}>
                        {PLANNING_STATUSES[state]}
                      </span>
                      {team ? (
                        <span>Durée {number(task.estimatedDurationDays)} j</span>
                      ) : (
                        <span title="Mobilisation indisponible">Charge —</span>
                      )}
                      {editable &&
                        ['start', 'end'].map(
                          (edge) =>
                            (edge === 'start' ? task.scheduledDate : taskEnd(task)) === date && (
                              <span
                                key={edge}
                                className={'week-edge ' + edge}
                                draggable
                                onDragStart={(e) => begin(e, task, date, edge)}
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
