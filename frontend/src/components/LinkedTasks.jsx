import { CalendarLinks, PeriodJump } from './MonthGrid.jsx'
import React, { useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, ChevronRight } from 'lucide-react'
import { displayStatus, PLANNING_STATUSES } from '../tasks.js'
import { orderedChain } from '../linkedTasks.js'
import { Status } from './Status.jsx'
import { formatDay } from '../experimental.js'
import { useTeam } from './Team.jsx'
import '../styles/linkedTasks.css'

const dateLabel = (t) => (t.scheduledDate ? formatDay(t.scheduledDate) : 'À planifier')
const delay = (n) => (n > 0 ? '+' : '') + n + ' j'
const cardHeight = 25
const rowHeight = cardHeight + 40

function Connection({ edge }) {
  const { a, b, gap, direct, flexible } = edge
  const x = (a.x + a.width) * 100 - 4
  const y = a.row * rowHeight + 10 + cardHeight / 2
  const end = b.x * 100 + 2
  const target = b.row * rowHeight + 10 + cardHeight / 2
  const track = (Math.max(a.row, b.row) + 1) * rowHeight - 3
  const adjacent = a.row === b.row && a.x + a.width === b.x
  const path = direct
    ? 'M' + x + ' ' + y + ' H' + end
    : adjacent
      ? [
          'M',
          x - 26,
          y + cardHeight / 2,
          'V',
          track,
          'H',
          end + 28,
          'V',
          target + cardHeight / 2 + 2,
        ].join(' ')
      : ['M', x, y, 'H', x + 5, 'V', track, 'H', end - 5, 'V', target, 'H', end].join(' ')
  return (
    <g
      role="img"
      aria-label={
        a.task.name +
        ', puis ' +
        b.task.name +
        (gap == null ? '' : ', intervalle de ' + gap + (gap === 1 ? ' jour' : ' jours'))
      }
    >
      <path d={path} strokeDasharray={flexible ? '6 4' : undefined} />
      <path
        d={
          !adjacent
            ? 'M' + (end - 7) + ' ' + (target - 5) + ' l7 5 -7 5'
            : 'M' + (end + 22) + ' ' + (target + cardHeight / 2 + 9) + ' l6 -7 6 7'
        }
      />
      {gap != null && (
        <text x={(x + end) / 2} y={direct ? y - 11 : track - 5} textAnchor="middle">
          {delay(gap)}
        </text>
      )}
    </g>
  )
}

export function LinkedTasks({
  grid,
  tasks,
  selected,
  links,
  weekend,
  choose,
  close,
  children,
  returnLabel,
  detail,
  movePanel,
}) {
  const team = useTeam()
  const scroll = useRef(null)
  const back = useRef(null)
  useEffect(() => {
    if (!back.current) return
    back.current.closest('.planning-detail').scrollTop = 0
    back.current.focus({ preventScroll: true })
    back.current.closest('.planning-panel').scrollIntoView({ block: 'nearest' })
  }, [!!movePanel, selected?.id])
  const chain = orderedChain(tasks, links, selected?.id)
  const activeIndex = chain.findIndex((t) => t.id === selected?.id)
  const neighbors = [...chain.slice(activeIndex + 1), ...chain.slice(0, activeIndex).reverse()]
  const { cards, arrows, jumps = [], days = [], rows = 0 } = grid ?? {}
  const count = days.length
  const height = rows * rowHeight + 10
  const state = (t) => team?.state(t) ?? displayStatus(t)
  const label = (t) => PLANNING_STATUSES[state(t)] || state(t)
  useEffect(() => {
    const box = scroll.current
    if (!box) return
    const card = box.querySelector('[aria-pressed="true"]')
    box.scrollLeft = card ? card.offsetLeft - (box.clientWidth - card.offsetWidth) / 2 : 0
  }, [selected?.id, count, days[0]?.valueOf()])
  return (
    <div className="dependencies calendar-layout daily-layout with-detail">
      {children || (
        <div
          className="dependency-scroll"
          ref={scroll}
          role="region"
          aria-label="Chronologie des tâches"
          tabIndex={0}
        >
          <div
            className="dependency-grid"
            style={{ '--days': count, '--card-height': cardHeight + 'px' }}
          >
            {days.map(
              (d, i) =>
                d.day() === 1 && (
                  <strong key={i} style={{ gridColumn: 'span ' + (weekend ? 7 : 5) }}>
                    {d.format('D MMM')} – {days[i + (weekend ? 6 : 4)].format('D MMM')}
                  </strong>
                ),
            )}
            {days.map((d, i) => (
              <time
                key={d.format()}
                dateTime={d.format('YYYY-MM-DD')}
                style={{ gridColumn: i + 1 }}
                data-weekend={d.day() === 0 || d.day() === 6}
              >
                {d.format('ddd D')}
                {jumps
                  .filter((j) => i === (j.forward ? count - 1 : 0))
                  .map(({ other, local, forward }) => (
                    <PeriodJump
                      key={local.id + '-' + other.id}
                      local={local}
                      other={other}
                      forward={forward}
                      choose={choose}
                    />
                  ))}
              </time>
            ))}
            <div className="dependency-body" style={{ height }}>
              {cards.map(({ task: t, linked, x, width, row }) => (
                <button
                  key={t.id}
                  data-chain-id={linked ? t.id : undefined}
                  className={
                    'dependency-card ' + (linked ? 'status-' + state(t) : 'dependency-muted')
                  }
                  title={[t.name, label(t), dateLabel(t)].join(' · ')}
                  aria-label={[t.name, label(t), dateLabel(t)].join(' · ')}
                  aria-pressed={t.id === selected?.id}
                  onClick={() => choose(t)}
                  style={{
                    left: 'calc(' + (100 * x) / count + '% + 5px)',
                    width: 'calc(' + (100 * width) / count + '% - 10px)',
                    top: row * rowHeight + 10,
                  }}
                >
                  {jumps.some((j) => j.local.id === t.id && j.incoming) && (
                    <ArrowRight className="link-tip" size={15} aria-hidden="true" />
                  )}
                  <span>{t.name}</span>
                  {jumps.some((j) => j.local.id === t.id && !j.incoming) && (
                    <ArrowRight className="link-tip" size={15} aria-hidden="true" />
                  )}
                </button>
              ))}
              <svg
                width="100%"
                height={height}
                viewBox={'0 0 ' + count * 100 + ' ' + height}
                preserveAspectRatio="none"
                role="group"
                aria-label="Liaisons entre les tâches"
              >
                {arrows.map((edge) => (
                  <Connection key={edge.a.task.id + '-' + edge.b.task.id} edge={edge} />
                ))}
              </svg>
              {!cards.length && <p>Aucune tâche sur cette période.</p>}
            </div>
            {jumps.length > 0 && <CalendarLinks weekly links={links} />}
          </div>
        </div>
      )}
      <aside className="daily-sidebar" aria-label="Détail de la tâche">
        {movePanel || (
          <div className="planning-detail task-panel" aria-live="polite">
            <div className="detail-heading">
              <button ref={back} type="button" className="detail-return" onClick={close}>
                <ArrowLeft size={15} aria-hidden="true" />
                {returnLabel}
              </button>
            </div>
            {selected && (
              <>
                {detail}
                <ol className="dependency-neighbors" aria-label="Autres tâches de la chaîne">
                  {neighbors.map((t) => {
                    const index = chain.indexOf(t)
                    const previous = index < activeIndex
                    const edge = links.find((e) =>
                      previous
                        ? e.from === t.id && e.to === chain[index + 1].id
                        : e.to === t.id && e.from === chain[index - 1].id,
                    )
                    return (
                      <li key={t.id}>
                        {edge && (
                          <small className="chain-delay" data-flexible={edge.flexible}>
                            <svg
                              width="14"
                              height="20"
                              aria-hidden="true"
                              style={{ transform: previous ? 'rotate(180deg)' : undefined }}
                            >
                              <path
                                d="M7 2 V17"
                                strokeDasharray={edge.flexible ? '3 3' : undefined}
                              />
                              <path d="M3 13 L7 17 L11 13" />
                            </svg>
                            {edge.flexible
                              ? 'Lien flexible'
                              : edge.gap != null
                                ? delay(edge.gap)
                                : 'Lien fixe'}
                          </small>
                        )}
                        <button type="button" className="chain-toggle" onClick={() => choose(t)}>
                          <div className="chain-step">
                            Étape {index + 1} <Status task={t} />
                            <ChevronRight size={16} aria-hidden="true" />
                          </div>
                          <strong>{t.name}</strong>
                          <span>{dateLabel(t)}</span>
                        </button>
                      </li>
                    )
                  })}
                </ol>
              </>
            )}
          </div>
        )}
      </aside>
      <ul className="dependency-legend" aria-label="Légende des liaisons">
        <li>
          <svg width="48" height="28" aria-hidden="true">
            <text x="24" y="12" textAnchor="middle">
              +4 j
            </text>
            <path d="M1 21 H46 M40 16 L46 21 L40 26" />
          </svg>
          <span>
            <strong>Liaison fixe</strong> · Délai imposé, par exemple 4 jours.
          </span>
        </li>
        <li>
          <svg width="48" height="28" aria-hidden="true">
            <path d="M1 14 H46" strokeDasharray="5 4" />
            <path d="M40 9 L46 14 L40 19" />
          </svg>
          <span>
            <strong>Liaison flexible</strong> · Ordre à respecter, sans délai imposé.
          </span>
        </li>
      </ul>
    </div>
  )
}
