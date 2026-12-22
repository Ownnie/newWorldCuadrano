import { Controller } from '@nestjs/common';
import { Get, Param } from '@nestjs/common';
import { CasesService } from './cases.service.js';

@Controller('api/cases')
export class CasesController {
    constructor (private readonly casesService: CasesService) {}

    @Get(':id')
    getCaseById(@Param('id') id: string){
        return this.casesService.getCaseById(id);
    }
}
