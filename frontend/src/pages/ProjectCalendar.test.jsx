import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { ProjectCalendar } from './ProjectCalendar.jsx'
import { TaskForm } from '../components/ProjectTaskForm.jsx'

// Les grilles dépendent du navigateur. On teste ici les commandes et le panneau.
vi.mock('../components/SemesterGrid.jsx', () => ({ SemesterGrid: () => null }))
vi.mock('../components/MonthGrid.jsx', () => ({ MonthGrid: () => null }))
const project = { id: 1, name: 'Projet A', status: 'ACTIVE' }
const task = {
  id: 5,
  projectId: 1,
  experimental: true,
  name: 'Essai A',
  status: 'CREATED',
  scheduledDate: '2027-03-12',
}

it('limite le récapitulatif au projet et masque la création sans rôle', () => {
  const html = renderToStaticMarkup(
    <ProjectCalendar
      project={project}
      tasks={[task, { ...task, id: 6, projectId: 2, name: 'Essai B' }]}
    />,
  )
  expect(html).toContain('Essai A')
  expect(html).not.toContain('Essai B')
  expect(html).toContain('Lecture seule')
  expect(html).not.toContain('Créer une tâche')
})

it('propose un seul bouton de création au porteur', () => {
  const html = renderToStaticMarkup(
    <ProjectCalendar project={{ ...project, role: 'OWNER' }} tasks={[]} />,
  )
  expect(html).not.toContain('<dialog')
  expect(html.match(/Créer une tâche/g)).toHaveLength(1)
  expect(html).toContain('Créer une tâche</button>')
})

it('préremplit le projet et la journée et propose les prérequis', () => {
  const html = renderToStaticMarkup(
    <TaskForm
      task={{ experimental: true }}
      allowExperimental
      projectScope={project}
      date="2027-03-15"
      prerequisites={[task]}
    />,
  )
  expect(html).toContain('value="Projet A"')
  expect(html).toContain('value="2027-03-15"')
  expect(html).toContain('Essai A')
  expect(html).toContain('Équipement requis')
  expect(html).toContain('Créer une tâche</h2>')
  expect(html).toContain('Gestion</button>')
  expect(html).toContain('Expérimentale</button>')
})

it('permet les dépendances en gestion sans équipements ni type expérimental pour le collaborateur', () => {
  const html = renderToStaticMarkup(
    <TaskForm task={{ experimental: false }} projectScope={project} prerequisites={[task]} />,
  )
  expect(html).toContain('Tâche préalable')
  expect(html).toContain('Essai A')
  expect(html).toContain('name="staff"')
  expect(html).not.toContain('Équipement requis')
  expect(html).not.toContain('Expérimentale')
})

it('propose la création de tâches de gestion au collaborateur, sans tâche expérimentale', () => {
  const html = renderToStaticMarkup(
    <ProjectCalendar project={{ ...project, role: 'COLLABORATOR' }} tasks={[]} />,
  )
  expect(html).not.toContain('Lecture seule')
  expect(html).toContain('Créer une tâche</button>')
  expect(html).toContain('Collaborateur')
})
