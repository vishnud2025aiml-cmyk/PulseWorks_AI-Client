export const API_URL =
  import.meta.env.VITE_API_URL || "https://pulseworks-ai-server-2xbl.onrender.com"

export async function api(path, options = {}) {
  const headers = { ...options.headers }
  let body = options.body
  const isFormData =
    typeof FormData !== 'undefined' && body instanceof FormData

  if (body !== undefined && body !== null && !isFormData && typeof body !== 'string') {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(body)
  }

  const response = await fetch(`${API_URL}/api${path}`, {
    ...options,
    body,
    headers,
    credentials: 'include',
  })
  const data =
    response.status === 204
      ? {}
      : await response.json().catch(() => ({}))

  if (!response.ok) {
    const error = new Error(data.message || `Request failed (${response.status})`)
    error.status = response.status
    throw error
  }

  return data
}
