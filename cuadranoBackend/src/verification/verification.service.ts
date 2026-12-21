import { Injectable } from '@nestjs/common';
import { prisma } from "../lib/prisma";
import { Prisma } from "@prisma/client";

@Injectable()
export class VerificationService {
    async getVerifications() {
        return prisma.ve
    }
}
