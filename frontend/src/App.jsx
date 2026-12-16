import React, { useEffect, useState } from 'react'
import { Header } from './components/Header.jsx'
import { TeamProvider, PersonalScope } from './components/Team.jsx'
import { TaskForm } from './components/TaskForm.jsx'
import { Planning } from './pages/Planning.jsx'
import { ProjectCreate } from './pages/ProjectCreate.tsx'
import { Projects } from './pages/Projects.tsx'
import { tasksApi, saveTask } from './services/taskService.js'

export default function App() {
  const [experimental, setExperimental] = useState(false)
  const [request, setRequest] = useState(null)
  const [tasks, setTasks] = useState([])
  const [modal, setModal] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [page, setPage] = useState('planning')

  async function reload() {
    setLoading(true)
    setError('')
    setNotice('')
    try {
      setTasks(await tasksApi.list())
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
        const next = await tasksApi.list()
        if (!cancelled) setTasks(next)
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
    setNotice('')
    setPage(target)
  }
  async function save(task, fields) {
    const saved = await saveTask(task, fields)
    setTasks((list) =>
      task.id ? list.map((t) => (t.id === saved.id ? saved : t)) : [...list, saved],
    )
    setNotice('Tâche enregistrée.')
    return saved
  }
  const interventions = tasks.filter((t) => t.experimental)
  return (
    <TeamProvider tasks={interventions} save={save} notify={setNotice}>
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
        {notice && (
          <div className="notice" role="status">
            {notice}
            <button className="text-button" aria-label="Fermer" onClick={() => setNotice('')}>
              ×
            </button>
          </div>
        )}
        {page === 'projects' ? (
          <Projects
            onCreate={() => navigate('project-create')}
            onDeleted={(project) => setNotice(`Projet « ${project.name} » supprimé.`)}
          />
        ) : page === 'project-create' ? (
          <ProjectCreate
            onCancel={() => navigate('projects')}
            onCreated={(project) => {
              setPage('projects')
              setNotice(`Projet « ${project.name} » créé.`)
            }}
          />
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
            <Planning tasks={tasks} openTask={openTask} onSave={save} />
            {modal && (
              <TaskForm task={modal.task} date={modal.date} onSave={save} onClose={close} />
            )}
          </PersonalScope>
        )}
      </main>
    </TeamProvider>
  )
}
