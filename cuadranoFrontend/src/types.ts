export type Verification = {
  id: string
  creada_en: string
  nombre: string
  archivo_pedidos: string
  archivo_entregas: string
  archivo_facturas: string
}

export type CaseItem = {
  id: string
  verificaciones_id: string
  pedido_id: string
  producto_id: string
  cantidad_pedida: number | null
  cantidad_entregada: number | null
  cantidad_facturada: number | null
  motivo: string
  estado: 'OPEN' | 'CLOSED'
  version: number
}

export type CaseListResponse = {
  items: CaseItem[]
  page: number
  pageSize: number
  total: number
}

export type CaseEvent = {
  id: string
  accion: 'CREATED' | 'CLOSED' | 'REOPENED'
  estado_anterior: 'OPEN' | 'CLOSED' | null
  estado_nuevo: 'OPEN' | 'CLOSED'
  explicacion: string | null
  responsable: string
  creado_en: string
}

export type CaseDetail = CaseItem & {
  eventos: CaseEvent[]
}
