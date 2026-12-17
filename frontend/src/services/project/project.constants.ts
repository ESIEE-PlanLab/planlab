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
export const PROJECT_CREATE_FAILED = 'Impossible de créer le projet.'
export const PROJECT_NOT_ACTIVE = 'Ce projet n’est plus actif : il ne peut plus être modifié.'
export const PROJECT_UPDATE_FAILED = 'Impossible de modifier le projet.'
export const PROJECT_HAS_TASKS = 'Ce projet contient encore des tâches : supprimez-les d’abord.'
export const PROJECT_DELETE_FAILED = 'Impossible de supprimer le projet.'
