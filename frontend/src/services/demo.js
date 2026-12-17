// Adaptateur de développement (VITE_AUTH_ENABLED=false). Les opérations d'écriture restent en mémoire.
export function demoWorkspace(role, source) {
  const projectRoles = {
    owner: 'OWNER',
    projectManager: 'MANAGER',
    collaborator: 'COLLABORATOR',
    researcher: 'OWNER',
    // Pour le test, le membre de l’équipe est aussi porteur de son propre projet local.
    manager: 'OWNER',
    technician: 'OWNER',
    visitor: 'VISITOR',
    admin: 'OWNER',
  }
  const ownRole = projectRoles[role]
  const local = new Map()
  const deleted = new Set()
  const changes = new Map()
  if (ownRole)
    local.set(-1, {
      id: -1,
      name: 'Projet de démonstration',
      role: ownRole,
      status: 'ACTIVE',
      startedDate: new Date().toISOString().slice(0, 10),
    })
  const demoProjects = {
    async getAll() {
      const list = role === 'visitor' ? [] : await source.getAll()
      return [...local.values(), ...list.filter((p) => !deleted.has(p.id))]
    },
    async get(id) {
      return local.get(id) ?? source.get(id)
    },
    async create(input) {
      const project = { ...input, id: -Date.now(), status: 'ACTIVE', role: 'OWNER' }
      local.set(project.id, project)
      return project
    },
    async delete(id) {
      if ([...changes.values()].some((t) => t.projectId === id))
        throw Error('Ce projet contient des tâches.')
      deleted.add(id)
      local.delete(id)
    },
  }
  return {
    projects: demoProjects,
    merge(tasks) {
      return [
        ...tasks.map((t) => changes.get(t.id) ?? t),
        ...[...changes.values()].filter((t) => t.id < 0),
      ]
    },
    save(task, fields) {
      const saved = { ...task, ...fields, id: task.id ?? -Date.now() }
      changes.set(saved.id, saved)
      return saved
    },
  }
}
