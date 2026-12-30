export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function readError(response: Response, fallback: string) {
  try {
    const body = (await response.json()) as { message?: string | string[] }
    if (Array.isArray(body.message) && body.message[0]) return body.message[0]
    if (typeof body.message === 'string' && body.message) return body.message
  } catch {
    return fallback
  }
  return fallback
}

export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(path)
  if (!response.ok) {
    throw new ApiError(response.status, await readError(response, 'No se pudo cargar la información.'))
  }
  return response.json() as Promise<T>
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    throw new ApiError(response.status, await readError(response, 'No se pudo completar la acción.'))
  }
  return response.json() as Promise<T>
}
