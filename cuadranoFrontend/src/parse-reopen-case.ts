import { reopenCaseSchema } from '@cuadrano/contracts';
import type { ReopenCaseInput } from '@cuadrano/contracts';

export function parseReopenCase(input: unknown): ReopenCaseInput {
  const parsed = reopenCaseSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Datos inválidos.');
  }
  return parsed.data;
}
