import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { closeCaseSchema, reopenCaseSchema } from '@cuadrano/contracts';
import { prisma } from '../lib/prisma.js';

const DEMO_OPERATOR = 'operador-demo';

const caseDetailInclude = {
    eventos: {
        orderBy: [{ creado_en: 'asc' as const }, { id: 'asc' as const }],
    },
};

@Injectable()
export class CasesService {
    async getCaseById(id: string) {
        const caso = await prisma.casos_diferencia.findUnique({
            where: { id },
            include: caseDetailInclude,
        });

        if (!caso) {
            throw new NotFoundException('Caso no encontrado');
        }

        return caso;
    }

    async closeCase(id: string, body: unknown) {
        const parsed = closeCaseSchema.safeParse(body);
        if (!parsed.success) {
            throw new BadRequestException(parsed.error.issues[0]?.message ?? 'Datos inválidos.');
        }

        return this.transitionCase({
            id,
            expectedVersion: parsed.data.version,
            from: 'OPEN',
            to: 'CLOSED',
            action: 'CLOSED',
            explanation: parsed.data.explanation,
            invalidTransitionMessage: 'Solo se puede cerrar un caso abierto.',
        });
    }

    async reopenCase(id: string, body: unknown) {
        const parsed = reopenCaseSchema.safeParse(body);
        if (!parsed.success) {
            throw new BadRequestException(parsed.error.issues[0]?.message ?? 'Datos inválidos.');
        }

        return this.transitionCase({
            id,
            expectedVersion: parsed.data.version,
            from: 'CLOSED',
            to: 'OPEN',
            action: 'REOPENED',
            explanation: parsed.data.explanation ?? null,
            invalidTransitionMessage: 'Solo se puede reabrir un caso cerrado.',
        });
    }

    private async transitionCase(input: {
        id: string;
        expectedVersion: number;
        from: 'OPEN' | 'CLOSED';
        to: 'OPEN' | 'CLOSED';
        action: 'CLOSED' | 'REOPENED';
        explanation: string | null;
        invalidTransitionMessage: string;
    }) {
        return prisma.$transaction(async (tx) => {
            const caso = await tx.casos_diferencia.findUnique({
                where: { id: input.id },
            });

            if (!caso) {
                throw new NotFoundException('Caso no encontrado');
            }

            if (caso.version !== input.expectedVersion) {
                throw new ConflictException('La versión del caso está desactualizada.');
            }

            if (caso.estado !== input.from) {
                throw new ConflictException(input.invalidTransitionMessage);
            }

            const updated = await tx.casos_diferencia.updateMany({
                where: {
                    id: input.id,
                    version: input.expectedVersion,
                    estado: input.from,
                },
                data: {
                    estado: input.to,
                    version: { increment: 1 },
                },
            });

            if (updated.count !== 1) {
                throw new ConflictException('La versión del caso está desactualizada.');
            }

            await tx.eventos_caso.create({
                data: {
                    caso_id: input.id,
                    accion: input.action,
                    estado_anterior: input.from,
                    estado_nuevo: input.to,
                    explicacion: input.explanation,
                    responsable: DEMO_OPERATOR,
                },
            });

            return tx.casos_diferencia.findUniqueOrThrow({
                where: { id: input.id },
                include: caseDetailInclude,
            });
        });
    }
}
