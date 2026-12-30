import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CasesService } from './cases.service.js';

@Controller('api/cases')
export class CasesController {
    constructor (private readonly casesService: CasesService) {}

    @Get(':id')
    getCaseById(@Param('id') id: string){
        return this.casesService.getCaseById(id);
    }

    @Post(':id/close')
    closeCase(@Param('id') id: string, @Body() body: unknown) {
        return this.casesService.closeCase(id, body);
    }

    @Post(':id/reopen')
    reopenCase(@Param('id') id: string, @Body() body: unknown) {
        return this.casesService.reopenCase(id, body);
    }
}
