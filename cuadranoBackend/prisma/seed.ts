import { prisma } from '../src/lib/prisma.js'

const verificationId = '11111111-1111-4111-8111-111111111111'
const closedCaseId = '22222222-2222-4222-8222-222222222222'
const missingDeliveryCaseId = '33333333-3333-4333-8333-333333333333'
const otherOrderCaseId = '44444444-4444-4444-8444-444444444444'

function openCaseId(index: number) {
  return `55555555-5555-4555-8555-${String(index).padStart(12, '0')}`
}

async function main() {
  await prisma.eventos_caso.deleteMany()
  await prisma.casos_diferencia.deleteMany()
  await prisma.lineas_pedido.deleteMany()
  await prisma.lineas_entrega.deleteMany()
  await prisma.lineas_factura.deleteMany()
  await prisma.verificaciones.deleteMany()

  await prisma.verificaciones.create({
    data: {
      id: verificationId,
      nombre: 'Seed de consulta',
      archivo_pedidos: 'pedidos.csv',
      archivo_entregas: 'entregas.csv',
      archivo_facturas: 'facturas.csv',
      lineas_pedido: {
        create: [
          { pedido_id: 'PED-200', producto_id: 'PROD-B', cantidad: 10, fila_csv: 2 },
          { pedido_id: 'PED-400', producto_id: 'PROD-D', cantidad: 5, fila_csv: 3 },
          { pedido_id: 'PED-900', producto_id: 'PROD-Z', cantidad: 8, fila_csv: 4 },
          { pedido_id: 'XYZ-1', producto_id: 'PROD-X', cantidad: 3, fila_csv: 5 },
        ],
      },
      lineas_entrega: {
        create: [
          { entrega_id: 'ENT-200', pedido_id: 'PED-200', producto_id: 'PROD-B', cantidad: 4, fila_csv: 2 },
          { entrega_id: 'ENT-900', pedido_id: 'PED-900', producto_id: 'PROD-Z', cantidad: 8, fila_csv: 3 },
          { entrega_id: 'ENT-X', pedido_id: 'XYZ-1', producto_id: 'PROD-X', cantidad: 1, fila_csv: 4 },
        ],
      },
      lineas_factura: {
        create: [
          { factura_id: 'FAC-200', pedido_id: 'PED-200', producto_id: 'PROD-B', cantidad: 10, fila_csv: 2 },
          { factura_id: 'FAC-400', pedido_id: 'PED-400', producto_id: 'PROD-D', cantidad: 5, fila_csv: 3 },
          { factura_id: 'FAC-900', pedido_id: 'PED-900', producto_id: 'PROD-Z', cantidad: 12, fila_csv: 4 },
          { factura_id: 'FAC-X', pedido_id: 'XYZ-1', producto_id: 'PROD-X', cantidad: 3, fila_csv: 5 },
        ],
      },
    },
  })

  const openCases = Array.from({ length: 21 }, (_, index) => {
    const n = index + 1
    return {
      id: openCaseId(n),
      verificaciones_id: verificationId,
      pedido_id: `PED-${String(n).padStart(3, '0')}`,
      producto_id: 'PROD-A',
      cantidad_pedida: 10,
      cantidad_entregada: 4,
      cantidad_facturada: 10,
      motivo: 'Entrega parcial',
      estado: 'OPEN' as const,
      version: 1,
    }
  })

  await prisma.casos_diferencia.createMany({
    data: [
      ...openCases,
      {
        id: closedCaseId,
        verificaciones_id: verificationId,
        pedido_id: 'PED-900',
        producto_id: 'PROD-Z',
        cantidad_pedida: 8,
        cantidad_entregada: 8,
        cantidad_facturada: 12,
        motivo: 'Cantidad distinta',
        estado: 'CLOSED',
        version: 2,
      },
      {
        id: missingDeliveryCaseId,
        verificaciones_id: verificationId,
        pedido_id: 'PED-400',
        producto_id: 'PROD-D',
        cantidad_pedida: 5,
        cantidad_entregada: null,
        cantidad_facturada: 5,
        motivo: 'Fuente ausente',
        estado: 'OPEN',
        version: 1,
      },
      {
        id: otherOrderCaseId,
        verificaciones_id: verificationId,
        pedido_id: 'XYZ-1',
        producto_id: 'PROD-X',
        cantidad_pedida: 3,
        cantidad_entregada: 1,
        cantidad_facturada: 3,
        motivo: 'Entrega parcial',
        estado: 'OPEN',
        version: 1,
      },
    ],
  })

  await prisma.eventos_caso.createMany({
    data: [
      ...openCases.map((caso, index) => ({
        id: `66666666-6666-4666-8666-${String(index + 1).padStart(12, '0')}`,
        caso_id: caso.id,
        accion: 'CREATED' as const,
        estado_anterior: null,
        estado_nuevo: 'OPEN' as const,
        explicacion: null,
        responsable: 'sistema',
      })),
      {
        id: '77777777-7777-4777-8777-000000000001',
        caso_id: closedCaseId,
        accion: 'CREATED',
        estado_anterior: null,
        estado_nuevo: 'OPEN',
        explicacion: null,
        responsable: 'sistema',
      },
      {
        id: '77777777-7777-4777-8777-000000000002',
        caso_id: closedCaseId,
        accion: 'CLOSED',
        estado_anterior: 'OPEN',
        estado_nuevo: 'CLOSED',
        explicacion: 'La factura se corrigió en el origen.',
        responsable: 'operador-demo',
      },
      {
        id: '77777777-7777-4777-8777-000000000003',
        caso_id: missingDeliveryCaseId,
        accion: 'CREATED',
        estado_anterior: null,
        estado_nuevo: 'OPEN',
        explicacion: null,
        responsable: 'sistema',
      },
      {
        id: '77777777-7777-4777-8777-000000000004',
        caso_id: otherOrderCaseId,
        accion: 'CREATED',
        estado_anterior: null,
        estado_nuevo: 'OPEN',
        explicacion: null,
        responsable: 'sistema',
      },
    ],
  })
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error) => {
    console.error(error)
    await prisma.$disconnect()
    process.exit(1)
  })
