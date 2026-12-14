import React, { useState } from 'react'
import { CalendarDays, FolderOpen, Search } from 'lucide-react'
import { STATUSES, TYPES } from './data.js'

export function Status({ value }) {
  return <span className={`status status-${value}`}>{STATUSES[value] ?? 'Statut inconnu'}</span>
}

export function Projects({ projects, project, tasks, openProject, openPlanning, openTask }) {
  const [query, setQuery] = useState('')

  if (project) {
    const projectTasks = tasks.filter((item) => item.projectId === project.id)
    return (
      <section className="panel">
        <div className="panel-heading">
          <div>
            <button className="text-button" onClick={() => openProject(null)}>
              Tous les projets
            </button>
            <h2>Tâches du projet</h2>
          </div>
          <button className="button" onClick={() => openPlanning(project)}>
            <CalendarDays size={17} /> Voir dans le planning
          </button>
        </div>
        {projectTasks.length ? (
          <div className="table-scroll">
            <table className="task-table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Type</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {projectTasks.map((task) => (
                  <tr key={task.id}>
                    <td>
                      <button className="text-button" onClick={() => openTask(task)}>
                        {task.nom}
                      </button>
                    </td>
                    <td>{TYPES[task.type] ?? '—'}</td>
                    <td>
                      <Status value={task.statut} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty">Ce projet ne contient encore aucune tâche.</p>
        )}
      </section>
    )
  }

  const filter = query.trim().toLocaleLowerCase('fr')
  const visible = projects.filter((item) =>
    `${item.nom ?? ''} ${item.description ?? ''}`.toLocaleLowerCase('fr').includes(filter),
  )
  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>
          Tous les projets <span className="count">{projects.length}</span>
        </h2>
        <label className="search">
          <Search size={17} />
          <input
            aria-label="Rechercher un projet"
            placeholder="Rechercher un projet"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>
      {visible.length ? (
        <div className="projects-grid">
          {visible.map((item) => {
            const projectTasks = tasks.filter((task) => task.projectId === item.id)
            const done = projectTasks.filter((task) => task.statut === 'TERMINEE').length
            return (
              <article className="project-card" key={item.id}>
                <div className="tile-icon">
                  <FolderOpen size={19} />
                </div>
                <h3>
                  <button className="text-button" onClick={() => openProject(item.id)}>
                    {item.nom}
                  </button>
                </h3>
                {item.description && <p>{item.description}</p>}
                {projectTasks.length > 0 && (
                  <progress
                    value={done}
                    max={projectTasks.length}
                    aria-label={`Avancement de ${item.nom}`}
                  />
                )}
                <small>
                  {projectTasks.length
                    ? `${done} / ${projectTasks.length} tâches terminées`
                    : 'Aucune tâche'}
                </small>
              </article>
            )
          })}
        </div>
      ) : (
        <p className="empty">
          {projects.length
            ? 'Aucun projet ne correspond à la recherche.'
            : 'Aucun projet disponible.'}
        </p>
      )}
    </section>
  )
}
