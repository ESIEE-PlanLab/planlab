import React, { useLayoutEffect, useRef, useState } from 'react'
import { Overload, useTeam } from './Team.jsx'
import dayjs from 'dayjs'
import { PLANNING_STATUSES, displayStatus } from '../tasks.js'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { monthConnections, monthRange, monthWeeks, weekBars } from '../month.js'

const weekdays = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.']
export function PeriodJump({ local, other, forward, choose }) {
  const targetDate = dayjs(other.scheduledDate).locale('fr')
  const title = 'Voir ' + other.name + ' le ' + targetDate.format('D MMMM YYYY')
  return (
    <button
      type="button"
      className="month-jump"
      data-local={local.id}
      data-other={other.id}

      title={title}
      aria-label={title}
      onClick={() => choose(other)}
    >
      {!forward && <ArrowLeft size={15} />}
      {targetDate.format('D MMM')}
      {forward && <ArrowRight size={15} />}
    </button>
  )
}
export function CalendarLinks({ links, chainIds, weekly = false }) {
  const overlay = useRef(null)
  const [lines, setLines] = useState([])
  useLayoutEffect(() => {
    const table = weekly ? overlay.current.parentElement : overlay.current.previousElementSibling
    function measure() {
      const origin = overlay.current.getBoundingClientRect()
      const bars = new Map()
      for (const button of table.querySelectorAll('[data-chain-id]')) {
        const id = button.dataset.chainId
        if (!bars.has(id)) bars.set(id, [])
        bars.get(id).push(button)
      }
      const jumps = Array.from(table.querySelectorAll('[data-other]'))
      const jump = (local, other) =>
        jumps.find(
          (btn) => btn.dataset.local === String(local) && btn.dataset.other === String(other),
        )
      const paths = []
      for (const { from, to, gap, flexible } of links) {
        if (chainIds && !chainIds.has(from)) continue
        const source = bars.get(String(from))?.at(-1) ?? jump(to, from)
        const target = bars.get(String(to))?.[0] ?? jump(from, to)
        if (!source || !target) continue
        const a = source.getBoundingClientRect()
        const b = target.getBoundingClientRect()
        const label =
          [source, target].map((el) => el.title || el.textContent).join(', puis ') +
          (gap == null ? '' : ', intervalle de ' + gap + (gap === 1 ? ' jour' : ' jours'))
        if (weekly) {
          if (!source.dataset.other && !target.dataset.other) continue
          const up = !!target.dataset.other
          const x = a.left - origin.left + a.width / 2
          const end = b.left - origin.left + b.width / 2
          const y = (up ? a.top : a.bottom) - origin.top
          const tip = (up ? b.bottom + 2 : b.top - 2) - origin.top
          const track = (y + tip) / 2
          const delta = up ? 6 : -6
          paths.push({
            label,
            flexible,
            gap,
            x,
            end,
            track,
            path: ['M', x, y, 'V', track, 'H', end, 'V', tip].join(' '),
            head: ['M', end - 5, tip + delta, 'L', end, tip, 'l5', delta].join(' '),
          })
          continue
        }
        const row = source.closest('tr')
        const sameRow = row === target.closest('tr')
        // Longer les séparateurs pour éviter les autres barres de la semaine.
        const y = a.top - origin.top + a.height / 2
        const track = sameRow
          ? row.getBoundingClientRect().bottom - origin.top - 24
          : target.closest('tr').getBoundingClientRect().top - origin.top - 10
        const end = b.left - origin.left + b.width / 2
        const tip = (sameRow ? b.bottom + 2 : b.top - 2) - origin.top
        const right = a.right - origin.left + 7
        const left = Math.max(3, a.left - origin.left - 7)
        const crossesCard = (position) =>
          Array.from(table.querySelectorAll('.month-task')).some((button) => {
            const rect = button.getBoundingClientRect()
            return (
              rect.top < origin.top + track &&
              rect.bottom > origin.top + y &&
              rect.left < origin.left + position &&
              rect.right > origin.left + position
            )
          })
        const useLeft = right > origin.width - 3 || (crossesCard(right) && !crossesCard(left))
        const x = useLeft ? left : right
        const edge = (useLeft ? a.left : a.right) - origin.left
        paths.push({
          label,
          flexible,
          gap,
          x,
          end,
          track,
          path: `M${edge} ${y} H${x} V${track} H${end} V${tip}`,
          head: `M${end - 5} ${tip + (sameRow ? 6 : -6)} L${end} ${tip} l5 ${sameRow ? 6 : -6}`,
        })
      }
      setLines(paths)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(table)
    for (const row of table.rows ?? table.querySelectorAll('time, .dependency-body'))
      observer.observe(row)
    return () => observer.disconnect()
  }, [links, chainIds, weekly])
  return (
    <svg ref={overlay} className="month-links" role="group" aria-label="Liaisons entre les tâches">
      {lines.map(({ label, flexible, gap, x, end, track, path, head }, i) => (
        <g key={i} role="img" aria-label={label}>
          <path d={path} strokeDasharray={flexible ? '5 4' : undefined} />
          <path d={head} />
          {gap != null && (
            <text x={(x + end) / 2} y={track - 4} textAnchor="middle">
              {(gap > 0 ? '+' : '') + gap + ' j'}
            </text>
          )}
        </g>
      ))}
    </svg>
  )
}

export function MonthGrid({ start, tasks, weekend, selection, select, links, chainIds }) {
  const range = monthRange(start)
  const weeks = monthWeeks(start, weekend, range)
  const inRange = (date) => date >= range.first && date <= range.last
  const days = weeks.flat().filter(inRange)
  const jumps = monthConnections(tasks, links, chainIds, range)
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
            const bars = weekBars(week.filter(inRange), null, tasks)
            return (
              <tr key={week[0]}>
                {week.map((date) => {
                  const current = inRange(date)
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
                      {jumps
                        .filter((j) => date === (j.forward ? days.at(-1) : days[0]))
                        .map(({ other, forward, local }) => {
                          return (
                            <PeriodJump
                              key={local.id + '-' + other.id}
                              local={local}
                              other={other}
                              forward={forward}
                              choose={(task) =>
                                select({ day: task.scheduledDate, taskId: task.id })
                              }
                            />
                          )
                        })}
                      <div className="month-bars">
                        {bars
                          .filter((bar) => bar.dates[0] === date)
                          .map(({ task, dates, row, before, after }) => {
                            const outgoing = jumps.find(
                              (j) => j.local.id === task.id && !j.incoming,
                            )
                            const incoming = jumps.find((j) => j.local.id === task.id && j.incoming)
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
                                data-chain-id={chainIds?.has(task.id) ? task.id : undefined}
                                className={
                                  'month-task status-' +
                                  state +
                                  (incoming || outgoing ? ' cross-month-task' : '')
                                }
                                style={{ gridRow: row + 1, '--span': dates.length }}
                                title={label}
                                aria-label={label}
                                data-created={selection?.createdId === task.id}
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
                                {incoming && (
                                  <ArrowRight className="link-tip" aria-hidden="true" size={18} />
                                )}
                                <span>
                                  {before && '← '}
                                  {team?.late(task) && '⚑ '}
                                  {task.name}
                                  {after && ' →'}
                                </span>
                                {outgoing && (
                                  <ArrowRight className="link-tip" aria-hidden="true" size={18} />
                                )}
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
      {links && <CalendarLinks links={links} chainIds={chainIds} />}
    </div>
  )
}
