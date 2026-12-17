import { it, expect } from 'vitest'
import 'dayjs/locale/fr'
import { dependencies, linkCalendar, linkErrors, orderedChain } from './linkedTasks.js'

it('contrôle le délai fixe à la création et lors du déplacement du préalable', () => {
  const first = { id: 1, name: 'Préparation', scheduledDate: '2027-03-08' }
  const next = {
    name: 'Montage',
    scheduledDate: '2027-03-12',
    links: [{ taskId: 1, direction: 'BEFORE', flexible: false, gapDays: 4 }],
  }
  expect(linkErrors(next, [first])).toEqual([])
  expect(linkErrors({ ...next, scheduledDate: '2027-03-13' }, [first])[0]).toContain('12/03/2027')
  expect(linkErrors({ ...first, scheduledDate: '2027-03-09' }, [first, { ...next, id: 2 }])[0]).toContain('08/03/2027')
  next.links[0].gapDays = 0
  expect(linkErrors({ ...next, scheduledDate: first.scheduledDate }, [first])).toEqual([])
})

it('respecte la fin du préalable flexible sans imposer de date exacte', () => {
  const first = { id: 1, scheduledDate: '2027-03-08', estimatedDurationDays: 2 }
  const links = [{ taskId: 1, direction: 'BEFORE', flexible: true }]
  expect(linkErrors({ scheduledDate: '2027-03-09', links }, [first])).toHaveLength(1)
  expect(linkErrors({ scheduledDate: '2027-03-15', links }, [first])).toEqual([])
})

const tasks = [
  { id: 1, scheduledDate: '2027-03-08', links: [{ taskId: 2, direction: 'AFTER', gapDays: 4 }] },
  { id: 2, scheduledDate: '2027-03-12', links: [{ taskId: 1, direction: 'BEFORE', gapDays: 4 }] },
  { id: 3, scheduledDate: '2027-03-18' },
  { id: 4, scheduledDate: '2027-03-10' },
]
const edges = dependencies(tasks, {}, [{ fromId: 2, toId: 3, type: 'fixe', interval: 6 }])
it('relie deux mois en gardant le délai configuré et les dates du serveur', () => {
  const pair = [
    {
      id: 3,
      scheduledDate: '2026-12-07',
      links: [{ taskId: 7, direction: 'AFTER', flexible: false, gapDays: 4 }],
    },
    {
      id: 7,
      scheduledDate: '2027-01-04',
      links: [{ taskId: 3, direction: 'BEFORE', flexible: false, gapDays: 4 }],
    },
  ]
  for (const id of [3, 7]) {
    const { cards, arrows, jumps } = linkCalendar(pair, dependencies(pair), id, 0, true)
    expect(cards.map((c) => c.x)).toEqual([0])
    expect(arrows).toHaveLength(0)
    expect(jumps).toMatchObject([{ forward: id === 3, gap: 4, other: { id: id === 3 ? 7 : 3 } }])
  }
})
it('reconstitue les liaisons fixes et flexibles depuis les seules réponses de l’API', () => {
  const apiTasks = [
    tasks[0],
    {
      ...tasks[1],
      links: [
        { taskId: 1, direction: 'BEFORE', flexible: false, gapDays: 4 },
        { taskId: 3, direction: 'AFTER', flexible: true, gapDays: null },
      ],
    },
    tasks[2],
  ]
  const links = dependencies(apiTasks)
  expect(links).toEqual([
    { from: 1, to: 2, flexible: false, gap: 4 },
    { from: 2, to: 3, flexible: true, gap: null },
  ])
  expect(orderedChain(apiTasks, links, 3).map((task) => task.id)).toEqual([1, 2, 3])
})
it('liste toute la chaîne dans le même ordre depuis chaque tâche, même terminée', () => {
  const shuffled = [tasks[3], tasks[2], tasks[1], { ...tasks[0], status: 'DONE' }]
  for (const id of [1, 2, 3]) {
    expect(orderedChain(shuffled, edges, id).map((t) => t.id)).toEqual([1, 2, 3])
  }
})
it('ne déduit aucun délai des dates pour une liaison flexible ou locale', () => {
  const links = dependencies(tasks, { 4: { previous: 3 } }, [
    { fromId: 2, toId: 3, type: 'flexible', interval: 8 },
  ])
  const list = tasks.map((t) => (t.id === 4 ? { ...t, scheduledDate: '2027-03-19' } : t))
  const { arrows, jumps } = linkCalendar(list, links, 3, 0, true)
  expect(jumps).toMatchObject([{ flexible: true, gap: null }])
  expect(arrows.filter((a) => a.flexible).map((a) => a.gap)).toEqual([null])
})
it('retrouve la chaîne dans les deux sens depuis une extrémité', () => {
  for (const id of [1, 3]) {
    const { jumps } = linkCalendar(tasks, edges, id, 0, true)
    expect(orderedChain(tasks, edges, id).map((t) => t.id)).toEqual([1, 2, 3])
    expect(jumps).toMatchObject([{ forward: id === 1, gap: 6 }])
  }
})
it('réunit les liens de l’API et de la simulation sans doublon', () => {
  expect(edges.map((e) => [e.from, e.to])).toEqual([
    [1, 2],
    [2, 3],
  ])
  expect(dependencies([tasks[0], tasks[2]])).toEqual([])
})
it('positionne les flèches et les tâches indépendantes sur une seule semaine', () => {
  const { arrows, days, cards } = linkCalendar(tasks, edges, 2, 0, true)
  expect(days).toHaveLength(7)
  expect(arrows.map((a) => a.gap)).toEqual([4])
  expect(cards.map((c) => c.x)).toEqual([0, 4, 2])
  expect(cards.map((c) => c.width)).toEqual([1, 1, 1])
  expect(cards.at(-1)).toMatchObject({ linked: false, row: 1 })
})
it('garde la durée exacte même si la tâche suivante commence avant la fin', () => {
  const list = [
    { ...tasks[0], estimatedDurationDays: 2 },
    { ...tasks[1], scheduledDate: '2027-03-09' },
  ]
  const { cards, arrows } = linkCalendar(list, dependencies(list), 1, 0, true)
  expect(cards[0]).toMatchObject({ x: 0, width: 2, row: 0 })
  expect(cards[1]).toMatchObject({ x: 1, width: 1, row: 1 })
  expect(arrows[0].direct).toBe(false)
})
it('conserve les écarts calendaires même sans week-end', () => {
  const { arrows, days, cards } = linkCalendar(tasks, edges, 2, 0, false)
  expect(days).toHaveLength(5)
  expect(cards[2].x).toBe(2)
  expect(arrows[0].gap).toBe(4)
})
it('sépare les tâches simultanées et ignore les dates absentes', () => {
  const same = [
    tasks[0],
    { ...tasks[1], scheduledDate: '2027-03-08' },
    { ...tasks[2], scheduledDate: null },
  ]
  const { cards, arrows } = linkCalendar(same, edges, 1, 0, true)
  expect(cards.map((c) => c.row)).toEqual([0, 1])
  expect(arrows).toHaveLength(1)
  expect(arrows[0].direct).toBe(false)
})
