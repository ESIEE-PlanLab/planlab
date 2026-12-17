import React, { useEffect, useState } from 'react'
import { SessionGate, useSession } from './components/Session.jsx'
import { navigation, roles, visitorOnly } from './services/session.js'
import { projectService } from './services/project/project.service.ts'
import { demoWorkspace } from './services/demo.js'
import { ServicesPage } from './pages/ServicesPage.jsx'
import { Header, VisitorHeader } from './components/Header.jsx'
import { TeamProvider, PersonalScope } from './components/Team.jsx'
import { TaskForm } from './components/TaskForm.jsx'
import { Planning } from './pages/Planning.jsx'
import { ProjectCalendar } from './pages/ProjectCalendar.jsx'
import { Projects } from './pages/Projects.tsx'
import { tasksApi, saveTask } from './services/taskService.js'
import { linkErrors } from './linkedTasks.js'
import { reportError } from './experimental.js'
import { canEditTask } from './services/project/projectAccess.ts'

export default function App() {
  return (
    <SessionGate>
      <Workspace />
    </SessionGate>
  )
}
function Workspace() {
  const { user, logout } = useSession()
  const [demo] = useState(() =>
    import.meta.env.DEV && user.demo ? demoWorkspace(user.role, projectService) : null,
  )
  const [memberships, setMemberships] = useState([])
  const visitor = visitorOnly(user.role, memberships)

  async function readTasks() {
    if (demo && visitor) return []
    return tasksApi.list()
  }

  // Rôle de l'utilisateur dans chacun de ses projets (PL_1), pour le planning personnel et les droits.
  const projectRoles = new Map(memberships.map(({ project, role }) => [project.id, role]))
  async function readRoles() {
    if (demo && user.role === 'visitor') {
      const projects = await demo.projects.getAll()
      setMemberships(projects.map((project) => ({ project, role: 'VISITOR' })))
      return
    }
    if (demo) return
    setMemberships(await projectService.getMine())
  }

  const [experimental, setExperimental] = useState(() =>
    ['manager', 'technician'].includes(user.role),
  )
  const [request, setRequest] = useState(null)
  const [tasks, setTasks] = useState([])
  const [modal, setModal] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [currentProject, setCurrentProject] = useState(null)
  const [createdIds, setCreatedIds] = useState(new Set())
  const [page, setPage] = useState('planning')

  async function reload() {
    setLoading(true)
    setError('')
    setNotice('')
    try {
      const [list] = await Promise.all([readTasks(), readRoles()])
      setTasks(demo ? demo.merge(list) : list)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    void reload()
  }, [])
  useEffect(() => {
    if (loading || error) return
    let cancelled = false
    let busy = false
    async function refresh() {
      if (document.hidden || busy) return
      busy = true
      try {
        const [next] = await Promise.all([readTasks(), readRoles()])
        if (!cancelled) setTasks(demo ? demo.merge(next) : next)
      } catch {
        // Garder le planning affiché pendant une coupure et réessayer au prochain passage.
      } finally {
        busy = false
      }
    }
    const timer = setInterval(refresh, 30000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      cancelled = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [loading, error, tasks])
  function openTask(task, date) {
    setModal({ task, date })
  }
  function close() {
    setModal(null)
  }
  // Change de page et efface le message de la page précédente
  function navigate(target) {
    if (visitor || !navigation(user.role).includes(target)) return
    setNotice('')
    setCurrentProject(null)
    setPage(target)
  }
  async function save(task, fields) {
    if (visitor) throw Error('Accès en lecture seule.')
    const changedDate = 'scheduledDate' in fields && fields.scheduledDate !== task.scheduledDate
    if (task.id != null && changedDate && reportError(fields.scheduledDate))
      throw Error(reportError(fields.scheduledDate))
    if (
      changedDate ||
      ('estimatedDurationDays' in fields &&
        fields.estimatedDurationDays !== task.estimatedDurationDays)
    ) {
      const errors = linkErrors({ ...task, ...fields }, tasks)
      if (errors.length) throw Error(errors.join(' '))
    }
    const saved = demo ? demo.save(task, fields) : await saveTask(task, fields)
    setTasks((list) =>
      task.id ? list.map((t) => (t.id === saved.id ? saved : t)) : [...list, saved],
    )
    if (task.id) setNotice('Tâche enregistrée.')
    return saved
  }
  /** Remplace une tâche renvoyée par l'API (affectation, échange). */
  function replace(saved) {
    setTasks((list) => list.map((t) => (t.id === saved.id ? saved : t)))
  }
  if (loading && user.role === 'researcher' && !demo)
    return <p role="status">Chargement des accès…</p>
  if (visitor) {
    const shared = memberships
      .filter((entry) => entry.role === 'VISITOR')
      .map((entry) => entry.project)
    const project = shared.find((p) => p.id === currentProject?.id) ?? shared[0]
    return (
      <>
        <VisitorHeader project={project} />
        <main className="workspace calendar-workspace">
          {demo && <div className="demo-strip">Démonstration · Visiteur</div>}
          {shared.length > 1 && (
            <label>
              Projet partagé
              <select
                value={project.id}
                onChange={(e) =>
                  setCurrentProject(shared.find((p) => String(p.id) === e.target.value))
                }
              >
                {shared.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {loading ? (
            <p role="status">Chargement du projet…</p>
          ) : error ? (
            <div role="alert">
              {error}{' '}
              <button className="button" onClick={reload}>
                Réessayer
              </button>
            </div>
          ) : project ? (
            <Planning
              key={project.id}
              projectScope={project}
              tasks={tasks.filter((t) => t.projectId === project.id)}
            />
          ) : (
            <p>Aucun projet partagé accessible.</p>
          )}
          <button className="text-button" onClick={logout}>
            Se déconnecter
          </button>
        </main>
      </>
    )
  }
  const interventions = tasks.filter((t) => t.experimental)
  // Planning personnel : l'API renvoie toutes les tâches expérimentales (PL_6) ; on garde celles de
  // mes projets et celles qui me sont affectées. canEdit masque les modifications non autorisées.
  const personal = (
    demo || user.role === 'admin'
      ? tasks
      : tasks.filter((t) => projectRoles.has(t.projectId) || t.assigneeIds?.includes(user.id))
  ).map((t) => ({
    ...t,
    canEdit: demo ? true : canEditTask(t, user.role, projectRoles.get(t.projectId)),
  }))
  return (
    <TeamProvider
      profile={user}
      projects={demo?.projects ?? projectService}
      tasks={interventions}
      save={save}
      onReplace={replace}
      notify={setNotice}
    >
      {currentProject?.role === 'VISITOR' && user.role !== 'admin' ? (
        <VisitorHeader project={currentProject} />
      ) : (
        <Header
          page={page}
          onNavigate={navigate}
          experimental={experimental}
          onChange={(next, task) => {
            navigate('planning')
            if (task || next !== experimental || page !== 'planning') {
              setRequest((prev) => (task ? { task, key: (prev?.key ?? 0) + 1 } : null))
              setExperimental(next)
            }
          }}
        />
      )}
      <main className="workspace calendar-workspace">
        {demo && (
          <div className="demo-strip">
            Démonstration · {roles[user.role]} · Modifications locales
          </div>
        )}
        {notice && (
          <div className="notice" role="status">
            {notice}
            <button className="text-button" aria-label="Fermer" onClick={() => setNotice('')}>
              ×
            </button>
          </div>
        )}
        {page !== 'projects' && page !== 'planning' ? (
          <ServicesPage key={page} page={page} />
        ) : page === 'projects' ? (
          <>
            <div hidden={!!currentProject}>
              <Projects
                service={demo?.projects ?? projectService}
                createdIds={createdIds}
                onOpen={(project) => {
                  setNotice('')
                  setCurrentProject(project)
                }}
                onCreated={(project, warning) => {
                  setCreatedIds((prev) => new Set(prev).add(project.id))
                  // Le créateur devient porteur (PJ_3) : recharger ses rôles pour le planning personnel.
                  readRoles().catch(() => {})
                  setNotice(`Projet « ${project.name} » créé.` + (warning ? ' ' + warning : ''))
                }}
                onDeleted={(project) => setNotice(`Projet « ${project.name} » supprimé.`)}
              />
            </div>
            {currentProject && (
              <PersonalScope>
                {loading ? (
                  <p className="loading">Chargement des tâches…</p>
                ) : error ? (
                  <div role="alert">
                    {error}{' '}
                    <button className="button" onClick={reload}>
                      Réessayer
                    </button>
                  </div>
                ) : (
                  <ProjectCalendar
                    project={currentProject}
                    tasks={tasks}
                    save={save}
                    back={() => navigate('projects')}
                  />
                )}
              </PersonalScope>
            )}
          </>
        ) : loading ? (
          <p className="panel loading" role="status">
            Chargement des tâches…
          </p>
        ) : error ? (
          <div className="banner error-banner" role="alert">
            {error}
            <button className="button" onClick={reload}>
              Réessayer
            </button>
          </div>
        ) : experimental ? (
          <>
            <Planning
              key={request?.key}
              initialTask={request?.task}
              experimental
              tasks={interventions}
              openTask={openTask}
              onSave={save}
            />
            {modal && (
              <TaskForm task={modal.task} date={modal.date} onSave={save} onClose={close} />
            )}
          </>
        ) : (
          <PersonalScope>
            <Planning tasks={personal} openTask={openTask} onSave={save} />
            {modal && (
              <TaskForm task={modal.task} date={modal.date} onSave={save} onClose={close} />
            )}
          </PersonalScope>
        )}
      </main>
    </TeamProvider>
  )
}
