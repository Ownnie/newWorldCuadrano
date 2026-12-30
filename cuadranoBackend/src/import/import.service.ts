import { createHash } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { AccionCaso, EstadoCaso } from '../generated/prisma/enums.js';
import { prisma } from '../lib/prisma.js';
import { reconcile } from '../reconciliation/reconcile.js';
import {
  MAX_CSV_BYTES,
  parseVerificationCsv,
  type ImportIssue,
} from './csv.js';

const DEMO_OPERATOR = 'operador-demo';
const MAX_NAME_LENGTH = 120;
const MAX_KEY_LENGTH = 128;

export type UploadedCsv = {
  originalname: string;
  buffer: Buffer;
  size: number;
};

export type ImportFiles = {
  pedidos?: UploadedCsv[];
  entregas?: UploadedCsv[];
  facturas?: UploadedCsv[];
};

const publicVerificationSelect = {
  id: true,
  creada_en: true,
  nombre: true,
  archivo_pedidos: true,
  archivo_entregas: true,
  archivo_facturas: true,
} as const;

function fingerprint(
  nombre: string,
  pedidos: Buffer,
  entregas: Buffer,
  facturas: Buffer,
) {
  return createHash('sha256')
    .update(nombre)
    .update('\0')
    .update(pedidos)
    .update('\0')
    .update(entregas)
    .update('\0')
    .update(facturas)
    .digest('hex');
}

function requiredFile(
  files: UploadedCsv[] | undefined,
  archivo: string,
  errors: ImportIssue[],
) {
  const file = files?.[0];
  if (!file) {
    errors.push({
      archivo,
      fila: 1,
      campo: 'archivo',
      motivo: 'El archivo es obligatorio.',
    });
    return null;
  }
  if (file.size > MAX_CSV_BYTES || file.buffer.byteLength > MAX_CSV_BYTES) {
    errors.push({
      archivo: file.originalname || archivo,
      fila: 1,
      campo: 'archivo',
      motivo: `El archivo supera el límite de ${MAX_CSV_BYTES} bytes.`,
    });
    return null;
  }
  return file;
}

function isUniqueConflict(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'
  );
}

@Injectable()
export class ImportService {
  async importVerification(input: {
    nombre: unknown;
    idempotencyKey: string | undefined;
    files: ImportFiles;
  }) {
    const errors: ImportIssue[] = [];
    const nombre = typeof input.nombre === 'string' ? input.nombre.trim() : '';
    if (!nombre) {
      errors.push({
        archivo: 'formulario',
        fila: 1,
        campo: 'nombre',
        motivo: 'El nombre es obligatorio.',
      });
    } else if (nombre.length > MAX_NAME_LENGTH) {
      errors.push({
        archivo: 'formulario',
        fila: 1,
        campo: 'nombre',
        motivo: `El nombre no puede superar ${MAX_NAME_LENGTH} caracteres.`,
      });
    }

    const clave = input.idempotencyKey?.trim() ?? '';
    if (!clave) {
      errors.push({
        archivo: 'formulario',
        fila: 1,
        campo: 'idempotency-key',
        motivo: 'La clave de idempotencia es obligatoria.',
      });
    } else if (clave.length > MAX_KEY_LENGTH) {
      errors.push({
        archivo: 'formulario',
        fila: 1,
        campo: 'idempotency-key',
        motivo: `La clave de idempotencia no puede superar ${MAX_KEY_LENGTH} caracteres.`,
      });
    }

    const pedidos = requiredFile(input.files.pedidos, 'pedidos', errors);
    const entregas = requiredFile(input.files.entregas, 'entregas', errors);
    const facturas = requiredFile(input.files.facturas, 'facturas', errors);

    if (errors.length > 0 || !pedidos || !entregas || !facturas) {
      throw new BadRequestException({
        message: 'La importación tiene errores.',
        errors,
      });
    }

    const parsed = parseVerificationCsv({
      pedidos: {
        archivo: pedidos.originalname || 'pedidos.csv',
        buffer: pedidos.buffer,
      },
      entregas: {
        archivo: entregas.originalname || 'entregas.csv',
        buffer: entregas.buffer,
      },
      facturas: {
        archivo: facturas.originalname || 'facturas.csv',
        buffer: facturas.buffer,
      },
    });

    if (!parsed.ok) {
      throw new BadRequestException({
        message: 'La importación tiene errores.',
        errors: parsed.errors,
      });
    }

    const huella = fingerprint(
      nombre,
      pedidos.buffer,
      entregas.buffer,
      facturas.buffer,
    );

    const existing = await this.findByKey(clave);
    if (existing) {
      return this.replayOrConflict(existing, huella);
    }

    const cases = reconcile({
      pedidos: parsed.data.pedidos,
      entregas: parsed.data.entregas,
      facturas: parsed.data.facturas,
    });

    try {
      const created = await prisma.$transaction(async (tx) => {
        return tx.verificaciones.create({
          data: {
            nombre,
            archivo_pedidos: pedidos.originalname || 'pedidos.csv',
            archivo_entregas: entregas.originalname || 'entregas.csv',
            archivo_facturas: facturas.originalname || 'facturas.csv',
            clave_idempotencia: clave,
            huella_contenido: huella,
            lineas_pedido: {
              create: parsed.data.pedidos,
            },
            lineas_entrega: {
              create: parsed.data.entregas,
            },
            lineas_factura: {
              create: parsed.data.facturas,
            },
            casos_diferencia: {
              create: cases.map((item) => ({
                pedido_id: item.pedido_id,
                producto_id: item.producto_id,
                cantidad_pedida: item.cantidad_pedida,
                cantidad_entregada: item.cantidad_entregada,
                cantidad_facturada: item.cantidad_facturada,
                motivo: item.motivo,
                estado: EstadoCaso.OPEN,
                eventos: {
                  create: {
                    accion: AccionCaso.CREATED,
                    estado_anterior: null,
                    estado_nuevo: EstadoCaso.OPEN,
                    responsable: DEMO_OPERATOR,
                  },
                },
              })),
            },
          },
          select: publicVerificationSelect,
        });
      });

      return { verification: created, created: true };
    } catch (error) {
      if (!isUniqueConflict(error)) {
        throw error;
      }

      const raced = await this.findByKey(clave);
      if (!raced) {
        throw error;
      }
      return this.replayOrConflict(raced, huella);
    }
  }

  private async findByKey(clave: string) {
    return prisma.verificaciones.findUnique({
      where: { clave_idempotencia: clave },
      select: {
        ...publicVerificationSelect,
        huella_contenido: true,
      },
    });
  }

  private replayOrConflict(
    existing: {
      id: string;
      creada_en: Date;
      nombre: string;
      archivo_pedidos: string;
      archivo_entregas: string;
      archivo_facturas: string;
      huella_contenido: string | null;
    },
    huella: string,
  ) {
    if (existing.huella_contenido !== huella) {
      throw new ConflictException(
        'La clave de idempotencia ya se usó con otro contenido.',
      );
    }

    return {
      verification: {
        id: existing.id,
        creada_en: existing.creada_en,
        nombre: existing.nombre,
        archivo_pedidos: existing.archivo_pedidos,
        archivo_entregas: existing.archivo_entregas,
        archivo_facturas: existing.archivo_facturas,
      },
      created: false,
    };
  }
}
