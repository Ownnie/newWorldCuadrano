export const SEARCH_DEBOUNCE_MS = 300

export function createRequestGate() {
  let latest = 0

  return {
    next() {
      latest += 1
      return latest
    },
    isLatest(id: number) {
      return id === latest
    },
  }
}

export type RequestGate = ReturnType<typeof createRequestGate>

export async function settleLatest<T>(
  gate: RequestGate,
  requestId: number,
  work: Promise<T>,
): Promise<{ stale: true } | { stale: false; value: T }> {
  const value = await work
  if (!gate.isLatest(requestId)) {
    return { stale: true }
  }
  return { stale: false, value }
}
