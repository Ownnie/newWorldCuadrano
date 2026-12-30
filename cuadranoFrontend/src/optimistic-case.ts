import type { CaseDetail } from './types'

export function optimisticCase(item: CaseDetail, kind: 'close' | 'reopen'): CaseDetail {
  return {
    ...item,
    estado: kind === 'close' ? 'CLOSED' : 'OPEN',
    version: item.version + 1,
  }
}

export function isDemoFailureEnabled(search: string, isDev: boolean) {
  return isDev && new URLSearchParams(search).get('demoFail') === '1'
}
