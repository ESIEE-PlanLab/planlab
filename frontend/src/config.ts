/** Adresse de l'API PlanLab. VITE_API_URL la remplace si elle est définie. */
let url: string = import.meta.env.VITE_API_URL || '/api'

// On enlève le « / » final éventuel, pour ne pas obtenir « /api//projects »
if (url.endsWith('/')) {
  url = url.slice(0, -1)
}

export const API_URL = url
