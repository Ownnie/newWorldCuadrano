import { describe, expect, it } from 'vitest'
import { createRequestGate, settleLatest } from './search-request'

function delay<T>(value: T, ms: number) {
  return new Promise<T>((resolve) => {
    setTimeout(() => resolve(value), ms)
  })
}

describe('settleLatest', () => {
  it('descarta una respuesta antigua aunque llegue después', async () => {
    const gate = createRequestGate()
    const first = gate.next()
    const second = gate.next()

    const firstResult = settleLatest(gate, first, delay('PED', 40))
    const secondResult = settleLatest(gate, second, delay('PED-900', 5))

    await expect(secondResult).resolves.toEqual({ stale: false, value: 'PED-900' })
    await expect(firstResult).resolves.toEqual({ stale: true })
  })

  it('acepta la respuesta vigente si llega en orden', async () => {
    const gate = createRequestGate()
    const first = gate.next()
    await expect(settleLatest(gate, first, delay('PED-200', 5))).resolves.toEqual({
      stale: false,
      value: 'PED-200',
    })
  })
})
