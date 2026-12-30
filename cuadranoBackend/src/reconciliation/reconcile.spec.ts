import {
  MOTIVO_CANTIDAD_DISTINTA,
  MOTIVO_ENTREGA_PARCIAL,
  MOTIVO_FUENTE_AUSENTE,
  reconcile,
} from './reconcile.js';

describe('reconcile', () => {
  it('no genera caso cuando las tres fuentes coinciden', () => {
    expect(
      reconcile({
        pedidos: [
          { pedido_id: 'PED-100', producto_id: 'PROD-A', cantidad: 10 },
          { pedido_id: 'PED-100', producto_id: 'PROD-B', cantidad: 3 },
        ],
        entregas: [
          { entrega_id: 'ENT-100', pedido_id: 'PED-100', producto_id: 'PROD-A', cantidad: 10 },
          { entrega_id: 'ENT-101', pedido_id: 'PED-100', producto_id: 'PROD-B', cantidad: 3 },
        ],
        facturas: [
          { factura_id: 'FAC-100', pedido_id: 'PED-100', producto_id: 'PROD-A', cantidad: 10 },
          { factura_id: 'FAC-101', pedido_id: 'PED-100', producto_id: 'PROD-B', cantidad: 3 },
        ],
      }),
    ).toEqual([]);
  });

  it('acumula entregas parciales y no genera caso si la suma cierra', () => {
    expect(
      reconcile({
        pedidos: [{ pedido_id: 'PED-500', producto_id: 'PROD-E', cantidad: 10 }],
        entregas: [
          { entrega_id: 'ENT-501', pedido_id: 'PED-500', producto_id: 'PROD-E', cantidad: 6 },
          { entrega_id: 'ENT-502', pedido_id: 'PED-500', producto_id: 'PROD-E', cantidad: 4 },
        ],
        facturas: [{ factura_id: 'FAC-500', pedido_id: 'PED-500', producto_id: 'PROD-E', cantidad: 10 }],
      }),
    ).toEqual([]);
  });

  it('acumula facturas parciales y no genera caso si la suma cierra', () => {
    expect(
      reconcile({
        pedidos: [{ pedido_id: 'PED-510', producto_id: 'PROD-E', cantidad: 10 }],
        entregas: [{ entrega_id: 'ENT-510', pedido_id: 'PED-510', producto_id: 'PROD-E', cantidad: 10 }],
        facturas: [
          { factura_id: 'FAC-511', pedido_id: 'PED-510', producto_id: 'PROD-E', cantidad: 6 },
          { factura_id: 'FAC-512', pedido_id: 'PED-510', producto_id: 'PROD-E', cantidad: 4 },
        ],
      }),
    ).toEqual([]);
  });

  it('genera un caso por entrega parcial', () => {
    expect(
      reconcile({
        pedidos: [{ pedido_id: 'PED-200', producto_id: 'PROD-B', cantidad: 10 }],
        entregas: [{ entrega_id: 'ENT-200', pedido_id: 'PED-200', producto_id: 'PROD-B', cantidad: 4 }],
        facturas: [{ factura_id: 'FAC-200', pedido_id: 'PED-200', producto_id: 'PROD-B', cantidad: 10 }],
      }),
    ).toEqual([
      {
        pedido_id: 'PED-200',
        producto_id: 'PROD-B',
        cantidad_pedida: 10,
        cantidad_entregada: 4,
        cantidad_facturada: 10,
        motivos: [MOTIVO_ENTREGA_PARCIAL],
        motivo: MOTIVO_ENTREGA_PARCIAL,
      },
    ]);
  });

  it('genera un caso por cantidad distinta', () => {
    expect(
      reconcile({
        pedidos: [{ pedido_id: 'PED-300', producto_id: 'PROD-C', cantidad: 8 }],
        entregas: [{ entrega_id: 'ENT-300', pedido_id: 'PED-300', producto_id: 'PROD-C', cantidad: 8 }],
        facturas: [{ factura_id: 'FAC-300', pedido_id: 'PED-300', producto_id: 'PROD-C', cantidad: 12 }],
      }),
    ).toEqual([
      {
        pedido_id: 'PED-300',
        producto_id: 'PROD-C',
        cantidad_pedida: 8,
        cantidad_entregada: 8,
        cantidad_facturada: 12,
        motivos: [MOTIVO_CANTIDAD_DISTINTA],
        motivo: MOTIVO_CANTIDAD_DISTINTA,
      },
    ]);
  });

  it('distingue una fuente ausente de una cantidad cero', () => {
    expect(
      reconcile({
        pedidos: [{ pedido_id: 'PED-400', producto_id: 'PROD-D', cantidad: 5 }],
        entregas: [],
        facturas: [{ factura_id: 'FAC-400', pedido_id: 'PED-400', producto_id: 'PROD-D', cantidad: 5 }],
      }),
    ).toEqual([
      {
        pedido_id: 'PED-400',
        producto_id: 'PROD-D',
        cantidad_pedida: 5,
        cantidad_entregada: null,
        cantidad_facturada: 5,
        motivos: [MOTIVO_FUENTE_AUSENTE],
        motivo: MOTIVO_FUENTE_AUSENTE,
      },
    ]);
  });

  it('junta todos los motivos en un solo caso por pedido y producto', () => {
    expect(
      reconcile({
        pedidos: [{ pedido_id: 'PED-800', producto_id: 'PROD-H', cantidad: 10 }],
        entregas: [{ entrega_id: 'ENT-800', pedido_id: 'PED-800', producto_id: 'PROD-H', cantidad: 4 }],
        facturas: [{ factura_id: 'FAC-800', pedido_id: 'PED-800', producto_id: 'PROD-H', cantidad: 12 }],
      }),
    ).toEqual([
      {
        pedido_id: 'PED-800',
        producto_id: 'PROD-H',
        cantidad_pedida: 10,
        cantidad_entregada: 4,
        cantidad_facturada: 12,
        motivos: [MOTIVO_ENTREGA_PARCIAL, MOTIVO_CANTIDAD_DISTINTA],
        motivo: `${MOTIVO_ENTREGA_PARCIAL}; ${MOTIVO_CANTIDAD_DISTINTA}`,
      },
    ]);
  });

  it('trata PED-600 y ped-600 como pares distintos', () => {
    const cases = reconcile({
      pedidos: [{ pedido_id: 'PED-600', producto_id: 'PROD-F', cantidad: 3 }],
      entregas: [{ entrega_id: 'ENT-600', pedido_id: 'ped-600', producto_id: 'PROD-F', cantidad: 3 }],
      facturas: [{ factura_id: 'FAC-600', pedido_id: 'PED-600', producto_id: 'prod-f', cantidad: 3 }],
    });

    expect(cases).toHaveLength(3);
    expect(cases.every((item) => item.motivos.includes(MOTIVO_FUENTE_AUSENTE))).toBe(true);
  });
});
