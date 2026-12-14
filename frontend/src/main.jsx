import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { AudioLines, CalendarDays, Database, FlaskConical, FolderOpen, Plus } from 'lucide-react'
import '@fontsource-variable/inter'
import 'dayjs/locale/fr'
import 'react-big-schedule/dist/css/style.css'
import { api, demoData, demoKey, readStorage, slotKey, TYPES } from './data.js'
import { Dialog, Planner, SlotForm, TaskDetail } from './planner.jsx'
import { Projects } from './projects.jsx'
import './styles.css'

const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`

function App() {
  const [demo, setDemo] = useState(false)

  return <Workspace key={demo ? 'demo' : 'api'} demo={demo} switchMode={() => setDemo(!demo)} />
}

function Workspace({ demo, switchMode }) {
  const [data, setData] = useState(() =>
    demo
      ? (readStorage(demoKey, null) ?? demoData())
      : { projects: [], tasks: [], slots: readStorage(slotKey, []) },
  )
  const [loading, setLoading] = useState(!demo)
  const [loadError, setLoadError] = useState('')
  const [reload, setReload] = useState(0)
  const [page, setPage] = useState('planning')
  const [projectId, setProjectId] = useState(null)
  const [projectFilter, setProjectFilter] = useState('')
  const [modal, setModal] = useState(null)
  const [notice, setNotice] = useState('')
  const { projects, tasks, slots } = data
  const experiments = tasks.filter((task) => task.type === 'EXPERIMENTALE')
  const project = projects.find((item) => item.id === projectId)

  useEffect(() => {
    if (demo) return
    let active = true
    async function load() {
      setLoading(true)
      setLoadError('')
      try {
        const projects = await api.projects()
        const taskLists = await Promise.all(projects.map((item) => api.tasks(item.id)))
        if (active)
          setData((current) => ({
            ...current,
            projects,
            tasks: taskLists.flat(),
          }))
      } catch (error) {
        if (active) setLoadError(error.message)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [demo, reload])

  function commit(next, key) {
    if (key) {
      try {
        localStorage.setItem(key, JSON.stringify(demo ? next : next.slots))
      } catch {
        throw new Error(
          'Le navigateur n’a pas pu enregistrer les données. Libérez de l’espace ou vérifiez ses réglages.',
        )
      }
    }
    setData(next)
  }

  async function createProject(values) {
    const item = demo ? { ...values, id: newId() } : await api.createProject(values)
    commit({ ...data, projects: [...projects, item] }, demo ? demoKey : null)
    setProjectId(item.id)
    setPage('projects')
    setNotice('Projet créé.')
  }

  async function createTask(values) {
    const task = demo
      ? { ...values, projectId: project.id, id: newId(), statut: 'A_FAIRE' }
      : await api.createTask(project.id, values)
    commit({ ...data, tasks: [...tasks, task] }, demo ? demoKey : null)
    setNotice('Tâche créée.')
  }

  async function updateStatus(task, statut) {
    const updated = demo ? { ...task, statut } : await api.updateStatus(task.id, statut)
    commit(
      {
        ...data,
        tasks: tasks.map((item) => (item.id === task.id ? updated : item)),
      },
      demo ? demoKey : null,
    )
    setNotice('Statut enregistré.')
  }

  function saveSlot(values, existing) {
    const next = existing
      ? slots.map((slot) => (slot.id === existing.id ? { ...values, id: slot.id } : slot))
      : [...slots, { ...values, id: newId() }]
    commit({ ...data, slots: next }, demo ? demoKey : slotKey)
    setNotice('Créneau enregistré sur ce navigateur.')
  }

  function deleteSlot(slot) {
    commit(
      { ...data, slots: slots.filter((item) => item.id !== slot.id) },
      demo ? demoKey : slotKey,
    )
    setNotice('Créneau retiré du planning.')
  }

  function openPlanning(taskProject) {
    setProjectFilter(String(taskProject.id))
    setPage('planning')
  }

  function openTask(task, slot) {
    setModal({ type: 'taskDetail', taskId: task.id, slot })
  }

  return (
    <>
      <header className="topbar">
        <div className="top-inner">
          <button
            className="brand"
            onClick={() => setPage('planning')}
            aria-label="PlanLab, ouvrir le planning"
          >
            <span className="brand-mark">
              <AudioLines size={22} />
            </span>
            <span>
              PlanLab <small>EMGCU</small>
            </span>
          </button>
          <nav aria-label="Navigation principale">
            <button
              aria-current={page === 'projects' ? 'page' : undefined}
              onClick={() => setPage('projects')}
            >
              <FolderOpen size={17} /> Projets
            </button>
            <button
              aria-current={page === 'planning' ? 'page' : undefined}
              onClick={() => setPage('planning')}
            >
              <CalendarDays size={17} /> Planning expérimental
            </button>
          </nav>
          <button className="mode-button" onClick={switchMode}>
            {demo ? <Database size={16} /> : <FlaskConical size={16} />}
            {demo ? 'Utiliser l’API' : 'Mode démo'}
          </button>
        </div>
      </header>
      <main className="workspace">
        <div className="page-heading">
          <div>
            <p className="section-label">
              {page === 'planning' ? 'PLANIFICATION' : 'GESTION DE PROJETS'}
            </p>
            <h1>
              {page === 'planning'
                ? 'Planning expérimental'
                : (project?.nom ?? 'Projets de recherche')}
            </h1>
            <p>
              {page === 'planning'
                ? 'Organisez les créneaux des tâches expérimentales et consultez les interventions de l’équipe.'
                : project?.description ||
                  'Consultez vos projets, organisez les tâches et suivez leur avancement.'}
            </p>
          </div>
          {page === 'planning' ? (
            <button
              className="button primary"
              disabled={loading || !experiments.length}
              onClick={() => setModal({ type: 'slot' })}
            >
              <Plus size={18} /> Planifier un créneau
            </button>
          ) : (
            <button
              className="button primary"
              disabled={loading || !!loadError}
              onClick={() => setModal({ type: project ? 'task' : 'project' })}
            >
              <Plus size={18} /> {project ? 'Nouvelle tâche' : 'Nouveau projet'}
            </button>
          )}
        </div>
        {demo && (
          <div className="banner demo-banner">
            <FlaskConical size={18} />
            <span>
              <strong>Mode démo.</strong> Les exemples et vos modifications sont enregistrés dans ce
              navigateur.
            </span>
          </div>
        )}
        {loadError && (
          <div className="banner error-banner" role="alert">
            <span>{loadError}</span>
            <button className="button small" onClick={() => setReload(reload + 1)}>
              Réessayer
            </button>
            <button className="button small" onClick={switchMode}>
              Ouvrir la démo
            </button>
          </div>
        )}
        <div className="notice" role="status" aria-live="polite">
          {notice && (
            <>
              <span>{notice}</span>
              <button
                className="text-button"
                onClick={() => setNotice('')}
                aria-label="Masquer le message"
              >
                ×
              </button>
            </>
          )}
        </div>
        {loading ? (
          <div className="panel loading" role="status">
            Chargement des projets et des tâches…
          </div>
        ) : (
          <>
            <div hidden={page !== 'planning'}>
              <Planner
                projects={projects}
                tasks={experiments}
                slots={slots}
                projectFilter={projectFilter}
                setProjectFilter={setProjectFilter}
                openTask={openTask}
                onNew={(taskId, date) => setModal({ type: 'slot', taskId, date })}
                onSave={saveSlot}
              />
            </div>
            <div hidden={page !== 'projects'}>
              <Projects
                projects={projects}
                project={project}
                tasks={tasks}
                openProject={setProjectId}
                openPlanning={openPlanning}
                openTask={openTask}
              />
            </div>
          </>
        )}
      </main>
      {modal?.type === 'project' && (
        <Dialog title="Créer un projet" onClose={() => setModal(null)} onSave={createProject}>
          <label>
            Nom du projet
            <input name="nom" required maxLength={255} autoFocus />
          </label>
          <label>
            Description
            <textarea name="description" rows={4} maxLength={255} />
          </label>
        </Dialog>
      )}
      {modal?.type === 'task' && (
        <Dialog title="Créer une tâche" onClose={() => setModal(null)} onSave={createTask}>
          <label>
            Nom de la tâche
            <input name="nom" required maxLength={255} autoFocus />
          </label>
          <label>
            Type
            <select name="type">
              {Object.entries(TYPES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </Dialog>
      )}
      {modal?.type === 'slot' && (
        <SlotForm
          tasks={experiments}
          projects={projects}
          slot={modal.slot}
          taskId={modal.taskId}
          date={modal.date}
          onClose={() => setModal(null)}
          onSave={(values) => saveSlot(values, modal.slot)}
        />
      )}
      {modal?.type === 'taskDetail' && (
        <TaskDetail
          task={tasks.find((item) => item.id === modal.taskId)}
          projects={projects}
          slots={slots.filter((item) => item.taskId === modal.taskId)}
          selectedSlot={modal.slot}
          onClose={() => setModal(null)}
          onSave={updateStatus}
          onEdit={(slot) => setModal({ type: 'slot', slot, taskId: modal.taskId })}
          onDelete={(slot) => setModal({ type: 'delete', slot })}
        />
      )}
      {modal?.type === 'delete' && (
        <Dialog
          title="Retirer ce créneau ?"
          onClose={() => setModal(null)}
          onSave={() => deleteSlot(modal.slot)}
          submitLabel="Retirer"
        >
          <p>
            Le créneau sera supprimé du planning de ce navigateur. La tâche restera disponible dans
            son projet.
          </p>
        </Dialog>
      )}
    </>
  )
}

createRoot(document.getElementById('root')).render(<App />)
