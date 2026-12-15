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

/** Appels à l'API des projets (/projects). */
export class ProjectService {
  private readonly url: string

  constructor(apiUrl: string = API_URL) {
    this.url = `${apiUrl}/projects`
  }

  async getAll(): Promise<Project[]> {
    const response = await fetch(this.url)

    if (!response.ok) {
      throw new Error(PROJECTS_LOAD_FAILED)
    }
    return response.json()
  }

  async get(id: number): Promise<Project> {
    const response = await fetch(`${this.url}/${id}`)

    if (response.status === 404) {
      throw new Error(PROJECT_NOT_FOUND)
    }

    if (!response.ok) {
      throw new Error(PROJECT_LOAD_FAILED)
    }
    return response.json()
  }

  async create(input: ProjectInput): Promise<Project> {
    const response = await fetch(this.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })

    if (response.status === 400) {
      throw new Error(PROJECT_INVALID)
    }

    if (!response.ok) {
      throw new Error(PROJECT_CREATE_FAILED)
    }
    return response.json()
  }

  async update(id: number, input: ProjectInput): Promise<Project> {
    const response = await fetch(`${this.url}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })

    if (response.status === 400) {
      throw new Error(PROJECT_INVALID)
    }

    if (response.status === 409) {
      throw new Error(PROJECT_NOT_ACTIVE)
    }

    if (!response.ok) {
      throw new Error(PROJECT_UPDATE_FAILED)
    }
    return response.json()
  }

  async delete(id: number): Promise<void> {
    const response = await fetch(`${this.url}/${id}`, { method: 'DELETE' })
    if (response.status === 409) {
      throw new Error(PROJECT_HAS_TASKS)
    }

    if (!response.ok) {
      throw new Error(PROJECT_DELETE_FAILED)
    }
  }
}

export const projectService = new ProjectService()
