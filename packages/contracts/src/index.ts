import { z } from 'zod';

export const closeCaseSchema = z.object({
  explanation: z.string().trim().min(
    10,
    'La explicación debe tener al menos 10 caracteres.'
  ),
  version: z.number().int().positive(),
});

export type CloseCaseInput = z.infer<typeof closeCaseSchema>;