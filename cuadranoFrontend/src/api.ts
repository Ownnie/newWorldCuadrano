import type { ImportIssue } from '@cuadrano/contracts'

export class ApiError extends Error {
  status: number
  issues: ImportIssue[]

  constructor(status: number, message: string, issues: ImportIssue[] = []) {
    super(message)
    this.status = status
    this.issues = issues
  }
}

function isImportIssue(value: unknown): value is ImportIssue {
  if (!value || typeof value !== 'object') return false
  const issue = value as Record<string, unknown>
  return (
    typeof issue.archivo === 'string' &&
    typeof issue.fila === 'number' &&
    typeof issue.campo === 'string' &&
    typeof issue.motivo === 'string'
  )
}

async function readError(response: Response, fallback: string) {
  try {
    const body = (await response.json()) as {
      message?: string | string[]
      errors?: unknown
    }
    const issues = Array.isArray(body.errors) ? body.errors.filter(isImportIssue) : []
    if (Array.isArray(body.message) && body.message[0]) {
      return { message: body.message[0], issues }
    }
    if (typeof body.message === 'string' && body.message) {
      return { message: body.message, issues }
    }
    return { message: fallback, issues }
  } catch {
    return { message: fallback, issues: [] as ImportIssue[] }
  }
}

export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, { signal })
  if (!response.ok) {
    const error = await readError(response, 'No se pudo cargar la información.')
    throw new ApiError(response.status, error.message, error.issues)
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
    const error = await readError(response, 'No se pudo completar la acción.')
    throw new ApiError(response.status, error.message, error.issues)
  }
  return response.json() as Promise<T>
}

export async function apiUpload<T>(
  path: string,
  body: FormData,
  idempotencyKey: string,
): Promise<T> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body,
  })
  if (!response.ok) {
    const error = await readError(response, 'No se pudo importar la verificación.')
    throw new ApiError(response.status, error.message, error.issues)
  }
  return response.json() as Promise<T>
}
