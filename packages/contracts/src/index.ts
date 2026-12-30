import { z } from 'zod';

export const closeCaseSchema = z.object({
  explanation: z.string().trim().min(
    10,
    'La explicación debe tener al menos 10 caracteres.'
  ),
  version: z.number().int().positive(),
});

export const reopenCaseSchema = z.object({
  version: z.number().int().positive(),
  explanation: z
    .string()
    .trim()
    .min(10, 'La explicación debe tener al menos 10 caracteres.')
    .optional(),
});

export const caseListItemSchema = z.object({
  id: z.string(),
  pedido_id: z.string(),
  producto_id: z.string(),
  cantidad_pedida: z.number().int().nullable(),
  cantidad_entregada: z.number().int().nullable(),
  cantidad_facturada: z.number().int().nullable(),
  motivo: z.string(),
  estado: z.enum(['OPEN', 'CLOSED']),
  version: z.number().int(),
});

export const caseListResponseSchema = z.object({
  items: z.array(caseListItemSchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
});

export type CaseListItem = z.infer<typeof caseListItemSchema>;
export type CaseListResponse = z.infer<typeof caseListResponseSchema>;

export const importIssueSchema = z.object({
  archivo: z.string(),
  fila: z.number().int(),
  campo: z.string(),
  motivo: z.string(),
});

export type CloseCaseInput = z.infer<typeof closeCaseSchema>;
export type ReopenCaseInput = z.infer<typeof reopenCaseSchema>;
export type ImportIssue = z.infer<typeof importIssueSchema>;