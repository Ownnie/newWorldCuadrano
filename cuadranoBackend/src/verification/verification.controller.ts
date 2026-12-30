import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { MAX_CSV_BYTES } from '../import/csv.js';
import { ImportService, type ImportFiles } from '../import/import.service.js';
import { VerificationService } from './verification.service.js';

@Controller('api/verifications')
export class VerificationController {
  constructor(
    private readonly verificationService: VerificationService,
    private readonly importService: ImportService,
  ) {}

  @Get()
  getVerifications() {
    return this.verificationService.getVerifications();
  }

  @Post()
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'pedidos', maxCount: 1 },
        { name: 'entregas', maxCount: 1 },
        { name: 'facturas', maxCount: 1 },
      ],
      { limits: { fileSize: MAX_CSV_BYTES, files: 3 } },
    ),
  )
  async createVerification(
    @Body('nombre') nombre: unknown,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @UploadedFiles() files: ImportFiles,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.importService.importVerification({
      nombre,
      idempotencyKey,
      files: files ?? {},
    });
    response.status(result.created ? 201 : 200);
    return result.verification;
  }

  @Get(':id')
  getVerificationbyId(@Param('id') id: string) {
    return this.verificationService.getVerificationById(id);
  }

  //GET /api/verifications/abc/cases?search=PED&status=OPEN&page=1
  @Get(':id/cases')
  getVerificationCases(
    @Param('id') id: string,
    @Query() query: { search?: string; status?: string },
    @Query('page') page?: string,
  ) {
    return this.verificationService.getVerificationCases(id, query, page);
  }
}
