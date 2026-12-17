/**
 * Texte affiché à l'écran pour chaque statut.
 * Les clés doivent être les mêmes que dans ProjectStatus (project.types.ts).
 */
export const PROJECT_STATUSES = {
  ACTIVE: 'Actif',
  PAUSED: 'En pause',
  CLOSED: 'Clôturé',
  ARCHIVED: 'Archivé',
}

/**
 * Changements d'état possibles (PJ_5), comme dans ProjectService côté backend :
 * un projet en pause peut reprendre, un projet clôturé ne peut plus qu'être archivé.
 */
export const PROJECT_NEXT_STATUSES = {
  ACTIVE: ['PAUSED', 'CLOSED', 'ARCHIVED'],
  PAUSED: ['ACTIVE', 'CLOSED', 'ARCHIVED'],
  CLOSED: ['ARCHIVED'],
  ARCHIVED: [],
} as const

// Erreurs de validation du formulaire « Créer un projet »

export const PROJECT_NAME_REQUIRED = 'Renseignez le nom du projet.'
export const PROJECT_DESCRIPTION_REQUIRED = 'Renseignez la description du projet.'
export const PROJECT_DEADLINE_REQUIRED = 'Choisissez l’échéance du projet.'
export const PROJECT_DURATION_INVALID = 'La durée doit être supérieure à 0.'

// Erreurs liées au projet d'une tâche

export const TASK_PROJECT_REQUIRED = 'Choisissez un projet.'
export const PROJECT_UNAVAILABLE = 'Projet indisponible'

// Messages d'erreur affichés par le service des projets

export const PROJECTS_LOAD_FAILED = 'Impossible de charger les projets.'
export const PROJECT_LOAD_FAILED = 'Impossible de charger le projet.'
export const PROJECT_NOT_FOUND = 'Projet introuvable.'
export const PROJECT_INVALID = 'Vérifiez les champs du projet.'
export const PROJECT_NAME_TAKEN = 'Un projet de ce nom existe déjà.'
export const PROJECT_CREATE_FAILED = 'Impossible de créer le projet.'
export const PROJECT_FORBIDDEN = 'Seuls le porteur et les gestionnaires du projet peuvent faire cette action.'
export const PROJECT_NOT_ACTIVE = 'Ce projet n’est plus actif ou ce nom est déjà utilisé.'
export const PROJECT_UPDATE_FAILED = 'Impossible de modifier le projet.'
export const PROJECT_STATUS_CONFLICT = 'Ce changement d’état n’est pas possible pour ce projet.'
export const PROJECT_STATUS_FAILED = 'Impossible de changer l’état du projet.'
export const PROJECT_HAS_TASKS = 'Ce projet contient encore des tâches : supprimez-les d’abord.'
export const PROJECT_DELETE_FORBIDDEN = 'Seul un administrateur peut supprimer un projet.'
export const PROJECT_DELETE_FAILED = 'Impossible de supprimer le projet.'

// Messages d'erreur des membres d'un projet (PJ_7, PJ_8)

export const MEMBERS_LOAD_FAILED = 'Impossible de charger les membres du projet.'
export const MEMBER_NOT_FOUND = 'Cette personne ne fait pas partie du projet.'
export const MEMBER_CONFLICT =
  'Action impossible : la personne fait déjà partie du projet, son compte est désactivé, ou il s’agit du porteur.'
export const MEMBER_UPDATE_FAILED = 'Impossible de modifier les membres du projet.'
