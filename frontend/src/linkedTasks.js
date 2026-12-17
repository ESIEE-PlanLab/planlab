import { monthConnections } from './month.js'
import dayjs from 'dayjs'
import { taskEnd } from './tasks.js'

// Chaque lien peut être décrit par les deux tâches, dans des sens opposés.
export function dependencies(tasks, details = {}, constraints = []) {
  const available = new Map(tasks.map((t) => [t.id, t.scheduledDate || '']))
  const edges = new Map()
  function add(from, to, link = {}) {
    if (from === to || !available.has(from) || !available.has(to)) return
    const key = from + ':' + to
    const flexible = link.type ? link.type === 'flexible' : (link.flexible ?? link.gapDays == null)
    const gap = flexible ? null : (link.interval ?? link.gapDays ?? null)
    if (!edges.has(key)) edges.set(key, { from, to, gap, flexible })
  }
  for (const link of constraints) add(link.fromId, link.toId, link)
  for (const t of tasks) {
    for (const link of t.links || []) {
      if (link.fromId != null) add(link.fromId, link.toId, link)
      if (link.direction === 'BEFORE') add(link.taskId, t.id, link)
      if (link.direction === 'AFTER') add(t.id, link.taskId, link)
    }
  }
  for (const t of tasks) add(details[t.id]?.previous, t.id)
  return [...edges.values()].sort((a, b) =>
    available.get(a.from).localeCompare(available.get(b.from)),
  )
}

// Les délais fixes relient les dates de début, y compris deux tâches le même jour.
export function linkErrors(task, tasks) {
  const candidate = { ...task, id: task.id ?? 'new' }
  const byId = new Map(tasks.map((t) => [t.id, t]))
  byId.set(candidate.id, candidate)
  const errors = []
  for (const { from, to, flexible, gap } of dependencies([...byId.values()])) {
    if (from !== candidate.id && to !== candidate.id) continue
    const before = byId.get(from)
    const after = byId.get(to)
    const incoming = to === candidate.id
    const other = incoming ? before : after
    if (!before.scheduledDate || !after.scheduledDate) {
      errors.push('Les deux tâches liées doivent être datées pour vérifier le lien avec « ' + other.name + ' ».')
    } else if (flexible) {
      if (after.scheduledDate <= taskEnd(before))
        errors.push(incoming ? 'À prévoir après la fin de « ' + before.name + ' ».' : 'À terminer avant « ' + after.name + ' ».')
    } else {
      const expected = dayjs(other.scheduledDate).add(incoming ? gap : -gap, 'day')
      if (!expected.isSame(candidate.scheduledDate, 'day'))
        errors.push('Le lien fixe avec « ' + other.name + ' » impose un début le ' + expected.format('DD/MM/YYYY') + ' (+' + gap + ' j).')
    }
  }
  return errors
}

export function connectedIds(edges, id) {
  const ids = new Set([id])
  for (const current of ids) {
    for (const { from, to } of edges) {
      if (current === from) ids.add(to)
      if (current === to) ids.add(from)
    }
  }
  return ids
}

// Les prérequis priment sur la date, qui départage les branches indépendantes.
export function orderedChain(tasks, edges, id) {
  const pending = connectedIds(edges, id)
  const remaining = tasks
    .filter((t) => pending.has(t.id))
    .sort((a, b) => (a.scheduledDate || '9999').localeCompare(b.scheduledDate || '9999'))
  const ordered = []
  while (remaining.length) {
    const index = remaining.findIndex(
      (t) => !edges.some((e) => e.to === t.id && pending.has(e.from)),
    )
    // Une liaison cyclique ne doit pas bloquer l'affichage.
    const [next] = remaining.splice(Math.max(0, index), 1)
    pending.delete(next.id)
    ordered.push(next)
  }
  return ordered
}

export function linkCalendar(tasks, edges, id, offset, weekend) {
  const ids = connectedIds(edges, id)
  const anchor = tasks.find((t) => t.id === id)?.scheduledDate
  const start = dayjs(anchor || undefined)
    .locale('fr')
    .startOf('week')
    .add(offset, 'week')
  const days = Array.from({ length: weekend ? 7 : 5 }, (_, i) => start.add(i, 'day'))
  const keys = days.map((d) => d.format('YYYY-MM-DD'))
  const lanes = []
  const cards = []
  // Réserver les premières lignes aux tâches de la chaîne sélectionnée.
  for (const linked of [true, false]) {
    const firstLane = lanes.length
    const entries = tasks
      .filter((t) => t.scheduledDate && ids.has(t.id) === linked)
      .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
    for (const task of entries) {
      const end = taskEnd(task)
      const x = keys.findIndex((date) => date >= task.scheduledDate && date <= end)
      if (x < 0) continue
      const last = keys.findLastIndex((date) => date <= end)
      const width = last - x + 1
      let row = firstLane
      while (lanes[row] > x) row++
      lanes[row] = x + width
      cards.push({ task, x, row, width, linked })
    }
  }
  const visible = new Map(cards.filter((c) => c.linked).map((c) => [c.task.id, c]))
  const arrows = []
  for (const edge of edges) {
    const a = visible.get(edge.from),
      b = visible.get(edge.to)
    if (!a || !b) continue
    const direct =
      a.row === b.row &&
      a.x + a.width < b.x &&
      !cards.some((c) => c.row === a.row && c.x > a.x && c.x < b.x)
    arrows.push({ a, b, gap: edge.gap, direct, flexible: edge.flexible })
  }
  const jumps = monthConnections(tasks, edges, ids, { first: keys[0], last: keys.at(-1) })
  return { days, cards, arrows, jumps, rows: Math.max(2, lanes.length) }
}
