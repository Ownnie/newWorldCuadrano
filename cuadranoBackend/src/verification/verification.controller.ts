import { Controller } from '@nestjs/common';
import { Get, Param, Body } from '@nestjs/common';
import { VerificationService } from './verification.service.js';

@Controller('verification')
export class VerificationController {

    constructor(private readonly verificationService: VerificationService) {}

  @Get()
  getVerifications() {
    return this.verificationService.getVerifications();
  }

  @Get(':id')
  getVerification(@Param('id') id: string) {
    return this.verificationService.getVerificationById(id);
  }
}