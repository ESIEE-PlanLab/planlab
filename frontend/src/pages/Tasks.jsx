import React, { useState } from 'react'
import dayjs from 'dayjs'
import { Status } from '../components/Status.jsx'
import { taskType } from '../tasks.js'
export function Tasks({ tasks, openTask, onDelete }) {
  const [search, setSearch] = useState('')
  const results = tasks.filter((t) => t.name.toLowerCase().includes(search.trim().toLowerCase()))
  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>
          Tâches <span className="count">{results.length}</span>
        </h2>
        <input
          type="search"
          aria-label="Rechercher une tâche"
          placeholder="Rechercher une tâche"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="table-scroll">
        <table className="task-table">
          <thead>
            <tr>
              {[
                'Nom',
                'Type',
                'Date prévue',
                'Durée (j)',
                'Effectif min.',
                'Statut',
                'Actions',
              ].map((label) => (
                <th key={label}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {results.map((t) => (
              <tr key={t.id}>
                <td>
                  <button className="text-button" onClick={() => openTask(t)}>
                    {t.name}
                  </button>
                </td>
                <td>{taskType(t)}</td>
                <td>
                  {t.scheduledDate ? dayjs(t.scheduledDate).format('DD/MM/YYYY') : 'À planifier'}
                </td>
                <td>{t.estimatedDurationDays?.toLocaleString('fr') ?? '—'}</td>
                <td>{t.minStaff}</td>
                <td>
                  <Status task={t} />
                </td>
                <td>
                  <button className="text-button danger" onClick={() => onDelete(t)}>
                    Supprimer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!results.length && <p className="empty">Aucune tâche trouvée.</p>}
    </section>
  )
}
