import { closeCaseSchema } from '@cuadrano/contracts';
import type { CloseCaseInput } from '@cuadrano/contracts';

export function parseCloseCase(input: unknown): CloseCaseInput {
  const parsed = closeCaseSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Datos inválidos.');
  }
  return parsed.data;
}