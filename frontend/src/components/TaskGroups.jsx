import React from 'react'
import dayjs from 'dayjs'
import {
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Clock3,
  FlaskConical,
  Users,
} from 'lucide-react'
import { taskEnd } from '../tasks.js'
import { number } from '../experimental.js'
import { Status } from './Status.jsx'
import { useTeam } from './Team.jsx'

export function PersonalCard({ task, onOpen, daily = false }) {
  const end = taskEnd(task)
  const start = dayjs(task.scheduledDate).locale('fr')
  const finish = dayjs(end).locale('fr')
  const dates =
    end === task.scheduledDate
      ? start.format('D MMM')
      : start.format(start.isSame(finish, 'month') ? 'D' : 'D MMM') + ' – ' + finish.format('D MMM')
  return (
    <button className="personal-card" type="button" onClick={onOpen}>
      <span className="day-entry-title">
        {task.name}
        <ChevronRight size={16} aria-hidden="true" />
      </span>
      <span className="personal-meta">
        {daily ? (
          <span>
            <Users size={14} aria-hidden="true" />
            Effectif minimum · {task.minStaff}
          </span>
        ) : (
          <span>
            <CalendarDays size={14} aria-hidden="true" />
            {task.scheduledDate ? dates : 'À planifier'}
          </span>
        )}
        {task.estimatedDurationDays != null && (
          <span title="Durée estimée">
            <Clock3 size={14} aria-hidden="true" />
            {number(task.estimatedDurationDays)} j
          </span>
        )}
        <Status task={task} />
      </span>
    </button>
  )
}

export function TaskGroups({ tasks, children, Heading = 'h3' }) {
  const team = useTeam()
  if (team) return tasks.map(children)

  const groups = [
    ['Tâches de gestion', ClipboardList, tasks.filter((task) => !task.experimental)],
    ['Tâches expérimentales', FlaskConical, tasks.filter((task) => task.experimental)],
  ]
  return groups.map(([title, Icon, items]) =>
    items.length ? (
      <section
        className="personal-task-group"
        data-experimental={!!items[0].experimental}
        key={title}
      >
        <Heading>
          <Icon size={17} aria-hidden="true" />
          {title}
          <span>{items.length}</span>
        </Heading>
        {items.map(children)}
      </section>
    ) : null,
  )
}
