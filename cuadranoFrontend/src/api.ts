export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(path)
  if (!response.ok) {
    let message = 'No se pudo cargar la información.'
    try {
      const body = (await response.json()) as { message?: string }
      if (body.message) message = body.message
    } catch {
      message = 'No se pudo cargar la información.'
    }
    throw new ApiError(response.status, message)
  }
  return response.json() as Promise<T>
}
