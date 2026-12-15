/** Adresse de l'API PlanLab. VITE_API_URL la remplace si elle est définie. */
const url: string = import.meta.env.VITE_API_URL || '/api'

export const API_URL = url.endsWith('/') ? url.slice(0, -1) : url
