import { parseVerificationCsv } from './csv.js';

function file(archivo: string, content: string) {
  return { archivo, buffer: Buffer.from(content, 'utf8') };
}

const pedidos = file(
  'pedidos.csv',
  'pedido_id,producto_id,cantidad\nPED-100,PROD-A,10\nPED-100,PROD-B,3\n',
);
const entregas = file(
  'entregas.csv',
  'entrega_id,pedido_id,producto_id,cantidad\nENT-100,PED-100,PROD-A,10\nENT-101,PED-100,PROD-B,3\n',
);
const facturas = file(
  'facturas.csv',
  'factura_id,pedido_id,producto_id,cantidad\nFAC-100,PED-100,PROD-A,10\nFAC-101,PED-100,PROD-B,3\n',
);

describe('parseVerificationCsv', () => {
  it('transforma filas válidas al modelo interno y recorta identificadores', () => {
    const result = parseVerificationCsv({
      pedidos: file('pedidos.csv', 'pedido_id,producto_id,cantidad\n  PED-100  , PROD-A , 10 \n'),
      entregas: file(
        'entregas.csv',
        'entrega_id,pedido_id,producto_id,cantidad\nENT-100,PED-100,PROD-A,10\n',
      ),
      facturas: file(
        'facturas.csv',
        'factura_id,pedido_id,producto_id,cantidad\nFAC-100,PED-100,PROD-A,10\n',
      ),
    });

    expect(result).toEqual({
      ok: true,
      data: {
        pedidos: [{ pedido_id: 'PED-100', producto_id: 'PROD-A', cantidad: 10, fila_csv: 2 }],
        entregas: [
          {
            entrega_id: 'ENT-100',
            pedido_id: 'PED-100',
            producto_id: 'PROD-A',
            cantidad: 10,
            fila_csv: 2,
          },
        ],
        facturas: [
          {
            factura_id: 'FAC-100',
            pedido_id: 'PED-100',
            producto_id: 'PROD-A',
            cantidad: 10,
            fila_csv: 2,
          },
        ],
      },
    });
  });

  it('lee campos entre comillas', () => {
    const result = parseVerificationCsv({
      pedidos: file('pedidos.csv', 'pedido_id,producto_id,cantidad\n"PED,100","PROD-A",10\n'),
      entregas: file(
        'entregas.csv',
        'entrega_id,pedido_id,producto_id,cantidad\nENT-100,"PED,100",PROD-A,10\n',
      ),
      facturas: file(
        'facturas.csv',
        'factura_id,pedido_id,producto_id,cantidad\nFAC-100,"PED,100",PROD-A,10\n',
      ),
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.pedidos[0]?.pedido_id).toBe('PED,100');
    }
  });

  it('rechaza cantidad inválida con archivo, fila, campo y motivo', () => {
    const result = parseVerificationCsv({
      pedidos: file('pedidos.csv', 'pedido_id,producto_id,cantidad\nPED-100,PROD-A,0\n'),
      entregas,
      facturas,
    });

    expect(result).toEqual({
      ok: false,
      errors: [
        {
          archivo: 'pedidos.csv',
          fila: 2,
          campo: 'cantidad',
          motivo: 'La cantidad debe ser un entero positivo.',
        },
      ],
    });
  });

  it('rechaza duplicados idénticos e incompatibles', () => {
    const identical = parseVerificationCsv({
      pedidos: file(
        'pedidos.csv',
        'pedido_id,producto_id,cantidad\nPED-100,PROD-A,10\nPED-100,PROD-A,10\n',
      ),
      entregas,
      facturas,
    });
    const incompatible = parseVerificationCsv({
      pedidos: file(
        'pedidos.csv',
        'pedido_id,producto_id,cantidad\nPED-100,PROD-A,10\nPED-100,PROD-A,4\n',
      ),
      entregas,
      facturas,
    });

    expect(identical.ok).toBe(false);
    expect(incompatible.ok).toBe(false);
    if (!identical.ok) {
      expect(identical.errors[0]?.motivo).toContain('Duplicado idéntico');
    }
    if (!incompatible.ok) {
      expect(incompatible.errors[0]?.motivo).toContain('Duplicado incompatible');
    }
  });

  it('trata PED-600 y ped-600 como identificadores distintos', () => {
    const result = parseVerificationCsv({
      pedidos: file(
        'pedidos.csv',
        'pedido_id,producto_id,cantidad\nPED-600,PROD-A,1\nped-600,PROD-A,2\n',
      ),
      entregas: file(
        'entregas.csv',
        'entrega_id,pedido_id,producto_id,cantidad\nENT-1,PED-600,PROD-A,1\nENT-2,ped-600,PROD-A,2\n',
      ),
      facturas: file(
        'facturas.csv',
        'factura_id,pedido_id,producto_id,cantidad\nFAC-1,PED-600,PROD-A,1\nFAC-2,ped-600,PROD-A,2\n',
      ),
    });

    expect(result.ok).toBe(true);
  });

  it('rechaza un encabezado distinto', () => {
    const result = parseVerificationCsv({
      pedidos: file('pedidos.csv', 'pedido,producto,cantidad\nPED-100,PROD-A,10\n'),
      entregas,
      facturas,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0]).toMatchObject({
        archivo: 'pedidos.csv',
        fila: 1,
        campo: 'encabezado',
      });
    }
  });

  it('acepta los archivos de igualdad', () => {
    const result = parseVerificationCsv({ pedidos, entregas, facturas });
    expect(result.ok).toBe(true);
  });
});
