import { parse } from 'csv-parse/sync';

export const MAX_CSV_BYTES = 1_048_576;
export const MAX_CSV_ROWS = 5_000;

export type ImportIssue = {
  archivo: string;
  fila: number;
  campo: string;
  motivo: string;
};

export type CsvFileInput = {
  archivo: string;
  buffer: Buffer;
};

export type ParsedOrderLine = {
  pedido_id: string;
  producto_id: string;
  cantidad: number;
  fila_csv: number;
};

export type ParsedDeliveryLine = ParsedOrderLine & {
  entrega_id: string;
};

export type ParsedInvoiceLine = ParsedOrderLine & {
  factura_id: string;
};

export type ParsedImport = {
  pedidos: ParsedOrderLine[];
  entregas: ParsedDeliveryLine[];
  facturas: ParsedInvoiceLine[];
};

type CsvKind = 'pedidos' | 'entregas' | 'facturas';

type ParsedRecord = {
  record: string[];
  info: { lines: number };
};

const HEADERS: Record<CsvKind, readonly string[]> = {
  pedidos: ['pedido_id', 'producto_id', 'cantidad'],
  entregas: ['entrega_id', 'pedido_id', 'producto_id', 'cantidad'],
  facturas: ['factura_id', 'pedido_id', 'producto_id', 'cantidad'],
};

const POSITIVE_INTEGER = /^[1-9]\d*$/;

function issue(
  archivo: string,
  fila: number,
  campo: string,
  motivo: string,
): ImportIssue {
  return { archivo, fila, campo, motivo };
}

function isParsedRecord(value: unknown): value is ParsedRecord {
  if (!value || typeof value !== 'object') return false;
  const item = value as { record?: unknown; info?: { lines?: unknown } };
  return (
    Array.isArray(item.record) &&
    item.record.every((cell) => typeof cell === 'string') &&
    typeof item.info?.lines === 'number'
  );
}

function parseRecords(archivo: string, buffer: Buffer): ParsedRecord[] | ImportIssue[] {
  if (buffer.byteLength > MAX_CSV_BYTES) {
    return [
      issue(
        archivo,
        1,
        'archivo',
        `El archivo supera el límite de ${MAX_CSV_BYTES} bytes.`,
      ),
    ];
  }

  try {
    const parsed: unknown = parse(buffer, {
      bom: true,
      info: true,
      relax_column_count: true,
      skip_empty_lines: true,
    });
    if (!Array.isArray(parsed) || !parsed.every(isParsedRecord)) {
      return [issue(archivo, 1, 'archivo', 'El archivo no es un CSV válido.')];
    }
    return parsed;
  } catch {
    return [issue(archivo, 1, 'archivo', 'El archivo no es un CSV válido.')];
  }
}

function readId(
  archivo: string,
  fila: number,
  campo: string,
  raw: string | undefined,
  errors: ImportIssue[],
) {
  const value = (raw ?? '').trim();
  if (!value) {
    errors.push(issue(archivo, fila, campo, 'El identificador no puede quedar vacío.'));
    return null;
  }
  return value;
}

function readQuantity(
  archivo: string,
  fila: number,
  raw: string | undefined,
  errors: ImportIssue[],
) {
  const value = (raw ?? '').trim();
  if (!POSITIVE_INTEGER.test(value)) {
    errors.push(issue(archivo, fila, 'cantidad', 'La cantidad debe ser un entero positivo.'));
    return null;
  }
  return Number(value);
}

function parseFile<T extends ParsedOrderLine>(
  kind: CsvKind,
  file: CsvFileInput,
  buildLine: (values: Record<string, string>, fila: number, errors: ImportIssue[]) => T | null,
): { lines: T[]; errors: ImportIssue[] } {
  const parsed = parseRecords(file.archivo, file.buffer);
  if (!Array.isArray(parsed) || parsed.some((item) => 'motivo' in item)) {
    return { lines: [], errors: parsed as ImportIssue[] };
  }

  const records = parsed as ParsedRecord[];
  const errors: ImportIssue[] = [];
  const expected = HEADERS[kind];

  if (records.length === 0) {
    return {
      lines: [],
      errors: [issue(file.archivo, 1, 'encabezado', 'Falta el encabezado del archivo.')],
    };
  }

  const header = records[0];
  const headerValues = header.record.map((value) => value.trim());
  if (
    headerValues.length !== expected.length ||
    expected.some((name, index) => headerValues[index] !== name)
  ) {
    errors.push(
      issue(
        file.archivo,
        header.info.lines,
        'encabezado',
        `El encabezado debe ser ${expected.join(',')}.`,
      ),
    );
    return { lines: [], errors };
  }

  const dataRows = records.slice(1);
  if (dataRows.length > MAX_CSV_ROWS) {
    return {
      lines: [],
      errors: [
        issue(
          file.archivo,
          1,
          'archivo',
          `El archivo supera el límite de ${MAX_CSV_ROWS} filas.`,
        ),
      ],
    };
  }

  const lines: T[] = [];
  const seen = new Map<string, { cantidad: number; fila: number }>();

  for (const row of dataRows) {
    const fila = row.info.lines;
    if (row.record.length !== expected.length) {
      errors.push(
        issue(
          file.archivo,
          fila,
          'fila',
          `La fila debe tener ${expected.length} columnas.`,
        ),
      );
      continue;
    }

    const values: Record<string, string> = {};
    expected.forEach((name, index) => {
      values[name] = row.record[index] ?? '';
    });

    const line = buildLine(values, fila, errors);
    if (!line) continue;

    const identity = `${line.pedido_id}\0${line.producto_id}`;
    const previous = seen.get(identity);
    if (previous) {
      const sameQuantity = previous.cantidad === line.cantidad;
      errors.push(
        issue(
          file.archivo,
          fila,
          'producto_id',
          sameQuantity
            ? 'Duplicado idéntico: el pedido y el producto ya aparecen en este archivo.'
            : 'Duplicado incompatible: el pedido y el producto ya aparecen con otra cantidad.',
        ),
      );
      continue;
    }

    seen.set(identity, { cantidad: line.cantidad, fila });
    lines.push(line);
  }

  return { lines, errors };
}

function buildOrderLine(
  archivo: string,
  values: Record<string, string>,
  fila: number,
  errors: ImportIssue[],
): ParsedOrderLine | null {
  const before = errors.length;
  const pedido_id = readId(archivo, fila, 'pedido_id', values.pedido_id, errors);
  const producto_id = readId(archivo, fila, 'producto_id', values.producto_id, errors);
  const cantidad = readQuantity(archivo, fila, values.cantidad, errors);
  if (errors.length > before || pedido_id === null || producto_id === null || cantidad === null) {
    return null;
  }
  return { pedido_id, producto_id, cantidad, fila_csv: fila };
}

export function parseVerificationCsv(files: {
  pedidos: CsvFileInput;
  entregas: CsvFileInput;
  facturas: CsvFileInput;
}): { ok: true; data: ParsedImport } | { ok: false; errors: ImportIssue[] } {
  const pedidos = parseFile('pedidos', files.pedidos, (values, fila, errors) =>
    buildOrderLine(files.pedidos.archivo, values, fila, errors),
  );
  const entregas = parseFile('entregas', files.entregas, (values, fila, errors) => {
    const before = errors.length;
    const entrega_id = readId(files.entregas.archivo, fila, 'entrega_id', values.entrega_id, errors);
    const base = buildOrderLine(files.entregas.archivo, values, fila, errors);
    if (errors.length > before || entrega_id === null || base === null) return null;
    return { ...base, entrega_id };
  });
  const facturas = parseFile('facturas', files.facturas, (values, fila, errors) => {
    const before = errors.length;
    const factura_id = readId(files.facturas.archivo, fila, 'factura_id', values.factura_id, errors);
    const base = buildOrderLine(files.facturas.archivo, values, fila, errors);
    if (errors.length > before || factura_id === null || base === null) return null;
    return { ...base, factura_id };
  });

  const errors = [...pedidos.errors, ...entregas.errors, ...facturas.errors];
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      pedidos: pedidos.lines,
      entregas: entregas.lines,
      facturas: facturas.lines,
    },
  };
}
