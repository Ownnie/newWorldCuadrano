export function formatQuantity(value: number | null) {
  return value === null ? 'Ausente' : String(value)
}

export function formatDate(value: string) {
  return new Date(value).toLocaleString('es')
}

export function statusLabel(status: 'OPEN' | 'CLOSED') {
  return status === 'OPEN' ? 'Abierto' : 'Cerrado'
}

export function responsibleLabel(value: string) {
  return value === 'operador-demo' ? 'Operador de demostración' : value
}
