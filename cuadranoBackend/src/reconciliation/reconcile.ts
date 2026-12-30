export type OrderLine = {
  pedido_id: string;
  producto_id: string;
  cantidad: number;
};

export type DeliveryLine = OrderLine & {
  entrega_id?: string;
};

export type InvoiceLine = OrderLine & {
  factura_id?: string;
};

export type ReconcileInput = {
  pedidos: OrderLine[];
  entregas: DeliveryLine[];
  facturas: InvoiceLine[];
};

export type DifferenceCase = {
  pedido_id: string;
  producto_id: string;
  cantidad_pedida: number | null;
  cantidad_entregada: number | null;
  cantidad_facturada: number | null;
  motivos: string[];
  motivo: string;
};

export const MOTIVO_FUENTE_AUSENTE = 'Fuente ausente';
export const MOTIVO_ENTREGA_PARCIAL = 'Entrega parcial';
export const MOTIVO_CANTIDAD_DISTINTA = 'Cantidad distinta';

type QuantityMap = Map<string, number>;
type Pair = { pedido_id: string; producto_id: string };

function pairKey(pedidoId: string, productoId: string) {
  return `${pedidoId}\0${productoId}`;
}

function addQuantity(target: QuantityMap, pairs: Map<string, Pair>, line: OrderLine) {
  const key = pairKey(line.pedido_id, line.producto_id);
  target.set(key, (target.get(key) ?? 0) + line.cantidad);
  pairs.set(key, { pedido_id: line.pedido_id, producto_id: line.producto_id });
}

function quantityOrAbsent(source: QuantityMap, key: string) {
  return source.has(key) ? source.get(key)! : null;
}

function buildMotivos(
  pedida: number | null,
  entregada: number | null,
  facturada: number | null,
) {
  const motivos: string[] = [];

  if (pedida === null || entregada === null || facturada === null) {
    motivos.push(MOTIVO_FUENTE_AUSENTE);
  }

  if (pedida !== null && entregada !== null && entregada !== pedida) {
    motivos.push(entregada < pedida ? MOTIVO_ENTREGA_PARCIAL : MOTIVO_CANTIDAD_DISTINTA);
  }

  if (pedida !== null && facturada !== null && facturada !== pedida) {
    motivos.push(MOTIVO_CANTIDAD_DISTINTA);
  }

  if (pedida === null && entregada !== null && facturada !== null && entregada !== facturada) {
    motivos.push(MOTIVO_CANTIDAD_DISTINTA);
  }

  return [...new Set(motivos)];
}

export function reconcile(input: ReconcileInput): DifferenceCase[] {
  const pedidos: QuantityMap = new Map();
  const entregas: QuantityMap = new Map();
  const facturas: QuantityMap = new Map();
  const pairs = new Map<string, Pair>();

  for (const line of input.pedidos) addQuantity(pedidos, pairs, line);
  for (const line of input.entregas) addQuantity(entregas, pairs, line);
  for (const line of input.facturas) addQuantity(facturas, pairs, line);

  const cases: DifferenceCase[] = [];

  for (const [key, pair] of pairs) {
    const cantidad_pedida = quantityOrAbsent(pedidos, key);
    const cantidad_entregada = quantityOrAbsent(entregas, key);
    const cantidad_facturada = quantityOrAbsent(facturas, key);

    if (
      cantidad_pedida !== null &&
      cantidad_entregada !== null &&
      cantidad_facturada !== null &&
      cantidad_pedida === cantidad_entregada &&
      cantidad_pedida === cantidad_facturada
    ) {
      continue;
    }

    const motivos = buildMotivos(cantidad_pedida, cantidad_entregada, cantidad_facturada);
    cases.push({
      ...pair,
      cantidad_pedida,
      cantidad_entregada,
      cantidad_facturada,
      motivos,
      motivo: motivos.join('; '),
    });
  }

  return cases.sort((left, right) => {
    const byOrder = left.pedido_id.localeCompare(right.pedido_id);
    return byOrder !== 0 ? byOrder : left.producto_id.localeCompare(right.producto_id);
  });
}
