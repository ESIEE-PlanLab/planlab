import { sessionFetch } from '../sessionFetch.ts'
import { API_URL } from '../../config.ts'
import {
  PROJECT_CREATE_FAILED,
  PROJECT_DELETE_FAILED,
  PROJECT_HAS_TASKS,
  PROJECT_INVALID,
  PROJECT_LOAD_FAILED,
  PROJECT_NOT_ACTIVE,
  PROJECT_NOT_FOUND,
  PROJECT_UPDATE_FAILED,
  PROJECTS_LOAD_FAILED,
} from './project.constants.ts'
import type { Project, ProjectInput } from './project.types.ts'

/**
 * Appels à l'API des projets (/projects).
 * Chaque méthode lance une Error avec un message lisible si l'API répond une erreur.
 */
export class ProjectService {
  private readonly url: string

  // apiUrl peut être changée, par exemple dans les tests
  constructor(apiUrl: string = API_URL) {
    this.url = `${apiUrl}/projects`
  }

  /** GET /projects : tous les projets. */
  async getAll(): Promise<Project[]> {
    const response = await sessionFetch(this.url)

    if (!response.ok) {
      throw new Error(PROJECTS_LOAD_FAILED)
    }
    return response.json()
  }

  /** GET /projects/{id} : un projet. */
  async get(id: number): Promise<Project> {
    const response = await sessionFetch(`${this.url}/${id}`)

    if (response.status === 404) {
      // 404 = le projet n'existe pas
      throw new Error(PROJECT_NOT_FOUND)
    }

    if (!response.ok) {
      throw new Error(PROJECT_LOAD_FAILED)
    }
    return response.json()
  }

  /** POST /projects : crée un projet et renvoie le projet créé. */
  async create(input: ProjectInput): Promise<Project> {
    const response = await sessionFetch(this.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })

    if (response.status === 400) {
      // 400 = un champ envoyé est invalide
      throw new Error(PROJECT_INVALID)
    }

    if (response.status === 409) throw new Error('Ce projet existe déjà.')
    if (!response.ok) {
      throw new Error(PROJECT_CREATE_FAILED)
    }
    return response.json()
  }

  /** PUT /projects/{id} : remplace tout le projet et renvoie le projet modifié. */
  async update(id: number, input: ProjectInput): Promise<Project> {
    const response = await sessionFetch(`${this.url}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })

    if (response.status === 400) {
      // 400 = un champ envoyé est invalide
      throw new Error(PROJECT_INVALID)
    }

    if (response.status === 409) {
      // 409 = le projet n'est plus actif
      throw new Error(PROJECT_NOT_ACTIVE)
    }

    if (!response.ok) {
      throw new Error(PROJECT_UPDATE_FAILED)
    }
    return response.json()
  }

  /** DELETE /projects/{id} : supprime un projet. */
  async delete(id: number): Promise<void> {
    const response = await sessionFetch(`${this.url}/${id}`, { method: 'DELETE' })

    if (response.status === 409) {
      // 409 = le projet contient encore des tâches
      throw new Error(PROJECT_HAS_TASKS)
    }

    if (!response.ok) {
      throw new Error(PROJECT_DELETE_FAILED)
    }
  }
}

// L'instance à utiliser dans les pages
export const projectService = new ProjectService()
