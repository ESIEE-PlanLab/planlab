import React, { useState } from 'react'
import dayjs from 'dayjs'
import { Dialog } from './Dialog.jsx'
import { useTeam } from './Team.jsx'
import { formatDay, absent, related, conflicts, requestedIn } from '../experimental.js'
import { taskEnd } from '../tasks.js'
import { Status } from './Status.jsx'

const local = (
  <small>
    Enregistrement local sur ce navigateur uniquement. Les autres utilisateurs ne reçoivent pas de
    notification.
  </small>
)

function Fortnight({ task, chain, go }) {
  const { active, state } = useTeam()
  const [offset, setOffset] = useState(0)
  const monday = dayjs(task.scheduledDate).locale('fr').startOf('week').add(offset, 'week')
  const days = Array.from({ length: 14 }, (_, i) => monday.add(i, 'day'))
  return (
    <section className="exp-links">
      <div className="exp-actions">
        <button
          type="button"
          className="button"
          aria-label="Semaine précédente"
          onClick={() => setOffset(offset - 1)}
        >
          ←
        </button>
        <strong>
          {monday.format('D MMM')} – {days.at(-1).format('D MMM YYYY')}
        </strong>
        <button
          type="button"
          className="button"
          aria-label="Semaine suivante"
          onClick={() => setOffset(offset + 1)}
        >
          →
        </button>
      </div>
      {days.map((d) => {
        const date = d.format('YYYY-MM-DD')
        const items = active.filter(
          (t) => t.scheduledDate && t.scheduledDate <= date && taskEnd(t) >= date,
        )
        return (
          <div key={date} className="exp-link-day">
            <time>{d.format('dd D')}</time>
            {items.map((t) => (
              <button
                type="button"
                className={'status-' + state(t)}
                key={t.id}
                data-linked={chain.includes(t)}
                aria-pressed={t.id === task.id}
                onClick={() => go(t)}
              >
                {t.name}
              </button>
            ))}
          </div>
        )
      })}
    </section>
  )
}

function Assignment({ task, swap }) {
  const { data, meta, change, close, open } = useTeam()
  const staff = meta(task).staff || []
  const [chosen, setChosen] = useState(staff)
  const [out, setOut] = useState(staff[0])
  const available = (p) =>
    !absent(data.absences, p, task.scheduledDate, taskEnd(task)) && !teamBusy(p)
  const { active } = useTeam()
  function teamBusy(p) {
    return active.some(
      (t) =>
        t.id !== task.id &&
        t.status !== 'ARCHIVED' &&
        t.scheduledDate &&
        t.scheduledDate <= taskEnd(task) &&
        taskEnd(t) >= task.scheduledDate &&
        meta(t).staff?.includes(p),
    )
  }
  const count = chosen.filter(available).length
  const candidates = data.people.filter((p) => available(p) && !staff.includes(p))
  return (
    <Dialog
      title={swap ? 'Échanger une intervention' : 'Affecter les techniciens'}
      onClose={close}
      submitLabel={swap ? 'Valider l’échange' : 'Enregistrer l’affectation'}
      onSave={({ person }) => {
        if (swap && !candidates.includes(person)) throw Error('Choisissez un collègue disponible.')
        if (!swap && count < task.minStaff) throw Error('Effectif disponible insuffisant.')
        const next = swap ? staff.map((p) => (p === out ? person : p)) : chosen
        change(
          task,
          { staff: next },
          task.name +
            ' · ' +
            (swap ? out + ' → ' + person : 'Affectation enregistrée pour ' + next.join(', ')),
        )
      }}
    >
      <strong>{task.name}</strong>
      {local}
      <p>Effectif minimum · {task.minStaff}</p>
      <button className="button" type="button" onClick={() => open('team')}>
        Gérer les techniciens
      </button>
      {swap ? (
        <>
          <label>
            Technicien remplacé
            <select value={out} onChange={(e) => setOut(e.target.value)}>
              {staff.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            Collègue disponible
            <select name="person" required>
              <option value="">Choisir un collègue</option>
              {candidates.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
        </>
      ) : (
        <>
          {data.people.map((p) => (
            <label key={p} className="exp-check">
              <input
                type="checkbox"
                checked={chosen.includes(p)}
                disabled={!available(p) && !chosen.includes(p)}
                onChange={(e) =>
                  setChosen(e.target.checked ? [...chosen, p] : chosen.filter((a) => a !== p))
                }
              />
              {p} {!available(p) && (teamBusy(p) ? '· Déjà affecté' : '· Absent')}
            </label>
          ))}
          <p>
            {chosen.length} personne{chosen.length !== 1 ? 's' : ''} sélectionnée
            {chosen.length !== 1 ? 's' : ''} · {count} disponible{count !== 1 ? 's' : ''}
          </p>
          <p className={count >= task.minStaff ? 'exp-ok' : 'exp-warning'}>
            {count >= task.minStaff ? 'Effectif minimum atteint' : 'Effectif minimum non atteint'}
          </p>
        </>
      )}
    </Dialog>
  )
}

export function TeamDialogs({ month, go }) {
  const {
    data,
    update,
    meta,
    change,
    close,
    panel,
    tasks,
    active,
    save,
    notify,
    local: simulation,
    clearPreview,
  } = useTeam()
  if (!panel || panel.name === 'move') return null
  const { task, name } = panel
  if (name === 'clear')
    return (
      <Dialog
        title="Réinitialiser la simulation ?"
        onClose={close}
        onSave={clearPreview}
        submitLabel="Réinitialiser la simulation"
      >
        <p>
          Les modifications simulées, l’équipe, les contraintes et les notifications de ce
          navigateur seront effacées. Les données du serveur resteront inchangées.
        </p>
      </Dialog>
    )
  const label = dayjs(month + '-01')
    .locale('fr')
    .format('MMMM YYYY')
  if (name === 'assign' || name === 'swap') return <Assignment task={task} swap={name === 'swap'} />
  if (name === 'team')
    return (
      <Dialog
        title="Équipe technique"
        onClose={close}
        onSave={({ names }) => {
          const people = [
            ...new Set(
              names
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean),
            ),
          ]
          if (
            data.people.some(
              (p) =>
                !people.includes(p) &&
                (data.absences.some((a) => a.person === p) ||
                  Object.values(data.details).some((m) => m.staff?.includes(p))),
            )
          )
            throw Error('Retirez les affectations et absences avant de supprimer un membre.')
          update({ people }, 'Équipe mise à jour')
        }}
      >
        {local}
        <label>
          Techniciens, un nom ou pseudonyme unique par ligne
          <textarea rows={6} name="names" defaultValue={data.people.join('\n')} />
        </label>
        <small>
          Estimation · un jour par personne disponible. La charge utilise la durée et le plus grand
          des deux effectifs, minimum ou affecté. Une fraction de jour est comptée le dernier jour.
        </small>
      </Dialog>
    )
  if (name === 'absence')
    return (
      <Dialog
        title="Déclarer une absence"
        onClose={close}
        onSave={({ person, start, end, remove }) => {
          if (remove) {
            update(
              { absences: data.absences.filter((_, i) => String(i) !== remove) },
              'Absence retirée',
            )
            return
          }
          if (!person || !start) throw Error('Renseignez une personne et une date de début.')
          end = end || start
          if (end < start || absent(data.absences, person, start, end))
            throw Error('Dates incohérentes ou absence déjà enregistrée.')
          const affected = active.filter(
            (t) =>
              t.scheduledDate &&
              meta(t).staff?.includes(person) &&
              taskEnd(t) >= start &&
              t.scheduledDate <= end,
          )
          update(
            { absences: [...data.absences, { person, start, end }] },
            'Absence enregistrée pour ' +
              person +
              (affected.length
                ? ' · Affectations à vérifier pour ' + affected.map((t) => t.name).join(', ')
                : ''),
          )
        }}
      >
        {local}
        <label>
          Technicien
          <select name="person">
            <option value="">Choisir une personne</option>
            {data.people.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          Début
          <input name="start" type="date" />
        </label>
        <label>
          Fin incluse (par défaut le même jour)
          <input type="date" name="end" />
        </label>
        {!!data.absences.length && (
          <label>
            Ou retirer une absence
            <select name="remove">
              <option value="">Aucune</option>
              {data.absences.map((a, i) => (
                <option key={i} value={i}>
                  {a.person} · {a.start} → {a.end}
                </option>
              ))}
            </select>
          </label>
        )}
      </Dialog>
    )
  if (name === 'close')
    return (
      <Dialog
        title={'Fermer le planning de ' + label + ' ?'}
        onClose={close}
        submitLabel="Confirmer la fermeture"
        onSave={() =>
          update(
            {
              closed: {
                ...data.closed,
                [month]: tasks
                  .filter(
                    (t) => requestedIn(t, meta(t), month) && (t.scheduledDate || meta(t).from),
                  )
                  .map((t) => t.id),
              },
            },
            'Planning fermé pour ' + label,
          )
        }
      >
        <p>
          Le planning restera consultable. Les nouvelles interventions seront signalées dans les
          notifications locales.
        </p>
        {local}
      </Dialog>
    )
  if (name === 'links') {
    const chain = related(active, data.details, task.id)
    return (
      <Dialog title="Tâches liées" onClose={close}>
        <Fortnight task={task} chain={chain} go={go} />
        {chain.length === 1 && <p>Aucune tâche liée à cette intervention.</p>}
        {chain.map((t) => {
          const prev = active.find((p) => p.id === meta(t).previous)
          const gap =
            prev?.scheduledDate && t.scheduledDate
              ? dayjs(t.scheduledDate).diff(prev.scheduledDate, 'day')
              : null
          return (
            <div key={t.id} className="exp-item">
              {prev && (
                <small>
                  {prev.name} → {gap != null && (gap >= 0 ? '+' : '') + gap + ' j'}
                </small>
              )}
              <button disabled={!t.scheduledDate} className="exp-link" onClick={() => go(t)}>
                {t.name}
              </button>
              <small>{t.scheduledDate ? formatDay(t.scheduledDate) : 'À planifier'}</small>
              <Status task={t} />
            </div>
          )
        })}
      </Dialog>
    )
  }
  const labels = {
    validate: ['Valider la demande', 'Confirmer la validation'],
    refuse: ['Refuser la demande', 'Confirmer le refus'],
    restore: ['Remettre en attente', 'Confirmer'],
    start: ['Démarrer l’intervention', 'Démarrer'],
    finish: ['Terminer l’intervention', 'Marquer comme terminée'],
  }
  const api = name === 'validate' || name === 'finish'
  const warnings = conflicts(task, active, data.details)
  return (
    <Dialog
      title={labels[name][0]}
      submitLabel={labels[name][1]}
      onClose={close}
      onSave={async () => {
        if (api) {
          if (name === 'validate' && warnings.length)
            throw Error('Vérifiez les contraintes avant de valider.')
          await save(task, { status: name === 'validate' ? 'VALIDATED' : 'DONE' })
          notify(
            task.name + (name === 'validate' ? ' · Demande validée.' : ' · Intervention terminée.'),
          )
        } else if (name === 'start')
          change(task, { started: true }, task.name + ' · Intervention démarrée')
        else
          change(
            task,
            { refused: name === 'refuse' },
            task.name + (name === 'refuse' ? ' · Demande refusée' : ' · Remise en attente'),
          )
      }}
    >
      <strong>{task.name}</strong>
      {name === 'validate' &&
        warnings.map((w) => (
          <p key={w} className="exp-warning">
            {w}
          </p>
        ))}
      {name === 'refuse' && <p>La tâche quittera ce planning.</p>}
      {api && !simulation ? (
        <small>Le changement d’état sera enregistré sur le serveur.</small>
      ) : (
        local
      )}
    </Dialog>
  )
}
