import { Controller } from '@nestjs/common';
import { Get, Param, Query } from '@nestjs/common';
import { VerificationService } from './verification.service.js';

@Controller('api/verifications')
export class VerificationController {

  constructor(private readonly verificationService: VerificationService) {}

  @Get()
  getVerifications() {
    return this.verificationService.getVerifications();
  }

  @Get(':id')
  getVerificationbyId(@Param('id') id: string) {
    return this.verificationService.getVerificationById(id);
  }

  //GET /api/verifications/abc/cases?search=PED&status=OPEN&page=1
  @Get(':id/cases')
  getVerificationCases(@Param('id') id: string, @Query() query: { search?: string; status?: string }, @Query('page') page?: string){
    return this.verificationService.getVerificationCases(id, query, page);
  }
}