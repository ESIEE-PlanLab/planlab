/** Appels de données uniquement, après ouverture de session. */
export async function sessionFetch(url: string, options?: RequestInit) {
  const response = await fetch(url, { ...options, credentials: 'include', cache: 'no-store' })
  if (response.status === 401 && typeof window !== 'undefined')
    window.dispatchEvent(new Event('planlab:expired'))
  return response
}
