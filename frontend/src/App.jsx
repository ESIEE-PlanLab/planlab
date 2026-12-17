import React, { useEffect, useState } from 'react'
import { SessionGate, useSession } from './components/Session.jsx'
import { navigation, roles } from './services/session.js'
import { projectService } from './services/project/project.service.ts'
import { demoWorkspace } from './services/demo.js'
import { ServicesPage } from './pages/ServicesPage.jsx'
import { Header } from './components/Header.jsx'
import { TeamProvider, PersonalScope } from './components/Team.jsx'
import { TaskForm } from './components/TaskForm.jsx'
import { Planning } from './pages/Planning.jsx'
import { ProjectCalendar } from './pages/ProjectCalendar.jsx'
import { Projects } from './pages/Projects.tsx'
import { tasksApi, saveTask } from './services/taskService.js'
import { canEditTask } from './services/project/projectAccess.ts'

export default function App() {
  return (
    <SessionGate>
      <Workspace />
    </SessionGate>
  )
}
function Workspace() {
  const { user } = useSession()
  const [demo] = useState(() =>
    import.meta.env.DEV && user.demo ? demoWorkspace(user.role, projectService) : null,
  )
  const visitor = user.role === 'visitor'

  async function readTasks() {
    if (demo && visitor) return []
    return tasksApi.list()
  }

  // Rôle de l'utilisateur dans chacun de ses projets (PL_1), pour le planning personnel et les droits.
  const [projectRoles, setProjectRoles] = useState(() => new Map())
  async function readRoles() {
    if (demo) return
    const mine = await projectService.getMine()
    setProjectRoles(new Map(mine.map(({ project, role }) => [project.id, role])))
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
    if (!navigation(user.role).includes(target)) return
    setNotice('')
    setCurrentProject(null)
    setPage(target)
  }
  async function save(task, fields) {
    if (visitor) throw Error('Accès en lecture seule.')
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
                visitor={visitor}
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
            <Planning
              tasks={personal}
              openTask={visitor ? undefined : openTask}
              onSave={visitor ? undefined : save}
            />
            {modal && (
              <TaskForm task={modal.task} date={modal.date} onSave={save} onClose={close} />
            )}
          </PersonalScope>
        )}
      </main>
    </TeamProvider>
  )
}
