import { sessionFetch } from '../sessionFetch.ts'
import { API_URL } from '../../config.ts'
import {
  MEMBER_CONFLICT,
  MEMBER_NOT_FOUND,
  MEMBER_UPDATE_FAILED,
  MEMBERS_LOAD_FAILED,
  PROJECT_CREATE_FAILED,
  PROJECT_DELETE_FAILED,
  PROJECT_DELETE_FORBIDDEN,
  PROJECT_FORBIDDEN,
  PROJECT_HAS_TASKS,
  PROJECT_INVALID,
  PROJECT_LOAD_FAILED,
  PROJECT_NAME_TAKEN,
  PROJECT_NOT_ACTIVE,
  PROJECT_NOT_FOUND,
  PROJECT_STATUS_CONFLICT,
  PROJECT_STATUS_FAILED,
  PROJECT_UPDATE_FAILED,
  PROJECTS_LOAD_FAILED,
} from './project.constants.ts'
import type {
  MyProject,
  Project,
  ProjectInput,
  ProjectMember,
  ProjectRole,
  ProjectStatus,
} from './project.types.ts'

/** Message à afficher pour chaque code d'erreur HTTP d'un appel. */
type Errors = Partial<Record<number, string>> & { default: string }

/** Lance une Error avec le message du code reçu, ou le message par défaut. */
function check(response: Response, errors: Errors): void {
  if (!response.ok) {
    throw new Error(errors[response.status] ?? errors.default)
  }
}

/**
 * Appels à l'API des projets (/projects).
 * Chaque méthode lance une Error avec un message lisible si l'API répond une erreur.
 * Les erreurs 401 (session expirée) sont aussi signalées par sessionFetch.
 */
export class ProjectService {
  private readonly url: string

  // apiUrl peut être changée, par exemple dans les tests
  constructor(apiUrl: string = API_URL) {
    this.url = `${apiUrl}/projects`
  }

  /**
   * GET /projects et GET /projects/mine : les projets visibles, avec le rôle de l'utilisateur.
   * Un administrateur voit tous les projets ; son rôle est null dans ceux dont il n'est pas membre.
   */
  async getAll(): Promise<Project[]> {
    const [all, mine] = await Promise.all([sessionFetch(this.url), sessionFetch(`${this.url}/mine`)])
    check(all, { default: PROJECTS_LOAD_FAILED })
    check(mine, { default: PROJECTS_LOAD_FAILED })
    const roles = await this.roles(mine)
    const projects: Project[] = await all.json()
    return projects.map((project) => ({ ...project, role: roles.get(project.id) ?? null }))
  }

  /** GET /projects/mine : les projets de l'utilisateur et son rôle (PL_1). */
  async getMine(): Promise<MyProject[]> {
    const response = await sessionFetch(`${this.url}/mine`)
    check(response, { default: PROJECTS_LOAD_FAILED })
    return response.json()
  }

  /** GET /projects/{id} : un projet, avec le rôle de l'utilisateur. */
  async get(id: number): Promise<Project> {
    const [response, mine] = await Promise.all([
      sessionFetch(`${this.url}/${id}`),
      sessionFetch(`${this.url}/mine`),
    ])
    // 404 = le projet n'existe pas ou l'utilisateur n'en est pas membre
    check(response, { 404: PROJECT_NOT_FOUND, default: PROJECT_LOAD_FAILED })
    const roles = mine.ok ? await this.roles(mine) : new Map<number, ProjectRole>()
    const project: Project = await response.json()
    return { ...project, role: roles.get(project.id) ?? null }
  }

  /** POST /projects : crée un projet. Le créateur en devient le porteur (PJ_3). */
  async create(input: ProjectInput): Promise<Project> {
    const response = await sessionFetch(this.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    check(response, { 400: PROJECT_INVALID, 409: PROJECT_NAME_TAKEN, default: PROJECT_CREATE_FAILED })
    const project: Project = await response.json()
    return { ...project, role: 'OWNER' }
  }

  /** PUT /projects/{id} : remplace tout le projet (PJ_4). */
  async update(id: number, input: ProjectInput): Promise<Project> {
    const response = await sessionFetch(`${this.url}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    check(response, {
      400: PROJECT_INVALID,
      403: PROJECT_FORBIDDEN,
      404: PROJECT_NOT_FOUND,
      // 409 = le projet n'est plus actif, ou le nom est déjà utilisé
      409: PROJECT_NOT_ACTIVE,
      default: PROJECT_UPDATE_FAILED,
    })
    return response.json()
  }

  /** PATCH /projects/{id}/status : mettre en pause, reprendre, clôturer ou archiver (PJ_5). */
  async changeStatus(id: number, status: ProjectStatus): Promise<Project> {
    const response = await sessionFetch(`${this.url}/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    check(response, {
      403: PROJECT_FORBIDDEN,
      404: PROJECT_NOT_FOUND,
      409: PROJECT_STATUS_CONFLICT,
      default: PROJECT_STATUS_FAILED,
    })
    return response.json()
  }

  /** DELETE /projects/{id} : supprime un projet, réservé aux administrateurs (PJ_1). */
  async delete(id: number): Promise<void> {
    const response = await sessionFetch(`${this.url}/${id}`, { method: 'DELETE' })
    check(response, {
      403: PROJECT_DELETE_FORBIDDEN,
      404: PROJECT_NOT_FOUND,
      // 409 = le projet contient encore des tâches
      409: PROJECT_HAS_TASKS,
      default: PROJECT_DELETE_FAILED,
    })
  }

  /** GET /projects/{id}/members : les membres et leur rôle. */
  async members(id: number): Promise<ProjectMember[]> {
    const response = await sessionFetch(`${this.url}/${id}/members`)
    check(response, { 404: PROJECT_NOT_FOUND, default: MEMBERS_LOAD_FAILED })
    return response.json()
  }

  /** POST /projects/{id}/members : ajoute un membre, collaborateur par défaut (PJ_7). */
  async addMember(id: number, userId: number, role?: ProjectRole): Promise<ProjectMember> {
    const response = await sessionFetch(`${this.url}/${id}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, role }),
    })
    check(response, this.memberErrors())
    return response.json()
  }

  /** PUT /projects/{id}/members/{userId} : change le rôle d'un membre (collaborateur ↔ gestionnaire). */
  async changeMemberRole(id: number, userId: number, role: ProjectRole): Promise<ProjectMember> {
    const response = await sessionFetch(`${this.url}/${id}/members/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    })
    check(response, this.memberErrors())
    return response.json()
  }

  /** DELETE /projects/{id}/members/{userId} : retire un membre, sauf le porteur (PJ_8). */
  async removeMember(id: number, userId: number): Promise<void> {
    const response = await sessionFetch(`${this.url}/${id}/members/${userId}`, { method: 'DELETE' })
    check(response, this.memberErrors())
  }

  private memberErrors(): Errors {
    return {
      400: PROJECT_INVALID,
      403: PROJECT_FORBIDDEN,
      404: MEMBER_NOT_FOUND,
      409: MEMBER_CONFLICT,
      default: MEMBER_UPDATE_FAILED,
    }
  }

  private async roles(mine: Response): Promise<Map<number, ProjectRole>> {
    const list: MyProject[] = await mine.json()
    return new Map(list.map((item) => [item.project.id, item.role]))
  }
}

// L'instance à utiliser dans les pages
export const projectService = new ProjectService()
