import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { prisma } from "../lib/prisma.js";
import { EstadoCaso } from '../generated/prisma/enums.js';
import { CaseListResponse } from '@cuadrano/contracts';

@Injectable()
export class VerificationService {
    async getVerifications() {
        return prisma.verificaciones.findMany({
            omit: { clave_idempotencia: true, huella_contenido: true },
            orderBy: [{ creada_en: 'desc' }, { id: 'asc' }],
        });
    }

    async getVerificationById(id: string) {
        const verification = await prisma.verificaciones.findUnique({
            where: { id },
            omit: { clave_idempotencia: true, huella_contenido: true },
            include: {
                lineas_pedido: true,
                lineas_entrega: true,
                lineas_factura: true,
                casos_diferencia: true,
            },
        });

        if (!verification) {
            throw new NotFoundException('Verificación no encontrada');
        }

        return verification;
    }

    async getVerificationCases(
        id: string,
        query: { search?: string; status?: string },
        pageInput?: string | number,
    ): Promise<CaseListResponse> {
        if (!id) {
            throw new BadRequestException('ID de verificación requerido');
        }

        const page = pageInput === undefined || pageInput === '' ? 1 : Number(pageInput);
        if (!Number.isInteger(page) || page < 1) {
            throw new BadRequestException('Página debe ser un entero mayor a 0');
        }

        const search = query.search?.trim();
        const status = query.status?.trim();
        if (status && status !== 'OPEN' && status !== 'CLOSED') {
            throw new BadRequestException('Estado inválido');
        }

        const verification = await prisma.verificaciones.findUnique({
            where: { id },
            select: { id: true },
        });
        if (!verification) {
            throw new NotFoundException('Verificación no encontrada');
        }

        const pageSize = 20;
        const offset = (page - 1) * pageSize;
        const where = {
            verificaciones_id: id,
            ...(search ? { pedido_id: { contains: search } } : {}),
            ...(status ? { estado: status as EstadoCaso } : {}),
        };

        const [items, total] = await Promise.all([
            prisma.casos_diferencia.findMany({
                where,
                orderBy: [{ creada_en: 'desc' }, { id: 'asc' }],
                skip: offset,
                take: pageSize,
            }),
            prisma.casos_diferencia.count({ where }),
        ]);

        return {
            items,
            page,
            pageSize,
            total,
        };
    }
}
