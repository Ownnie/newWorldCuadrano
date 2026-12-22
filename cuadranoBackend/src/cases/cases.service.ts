import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '../lib/prisma.js';

@Injectable()
export class CasesService {
    async getCaseById(id: string) {
        const caso = await prisma.casos_diferencia.findUnique({
            where: { id },
            include: {
                eventos: {
                    orderBy: [{ creado_en: 'asc' }, { id: 'asc' }],
                },
            },
        });

        if (!caso) {
            throw new NotFoundException('Caso no encontrado');
        }

        return caso;
    }
}
