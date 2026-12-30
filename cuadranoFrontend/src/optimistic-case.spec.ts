import { describe, expect, it } from 'vitest'
import { isDemoFailureEnabled, optimisticCase } from './optimistic-case'
import type { CaseDetail } from './types'

const openCase: CaseDetail = {
  id: 'case-1',
  verificaciones_id: 'verification-1',
  pedido_id: 'PED-200',
  producto_id: 'PROD-B',
  cantidad_pedida: 10,
  cantidad_entregada: 4,
  cantidad_facturada: 10,
  motivo: 'Entrega parcial',
  estado: 'OPEN',
  version: 1,
  eventos: [],
}

describe('optimisticCase', () => {
  it('cierra el caso de inmediato y adelanta la versión', () => {
    expect(optimisticCase(openCase, 'close')).toMatchObject({
      estado: 'CLOSED',
      version: 2,
    })
  })

  it('reabre el caso de inmediato y adelanta la versión', () => {
    expect(optimisticCase({ ...openCase, estado: 'CLOSED', version: 2 }, 'reopen')).toMatchObject({
      estado: 'OPEN',
      version: 3,
    })
  })
})

describe('isDemoFailureEnabled', () => {
  it('solo activa el fallo en desarrollo', () => {
    expect(isDemoFailureEnabled('?demoFail=1', true)).toBe(true)
    expect(isDemoFailureEnabled('?demoFail=1', false)).toBe(false)
    expect(isDemoFailureEnabled('', true)).toBe(false)
  })
})
