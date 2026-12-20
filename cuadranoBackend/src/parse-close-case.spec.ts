import { parseCloseCase } from './parse-close-case.js';

describe('parseCloseCase', () => {
  it('rechaza una explicación corta', () => {
    expect(() => parseCloseCase({ explanation: 'corta', version: 1 })).toThrow(
      'La explicación debe tener al menos 10 caracteres.',
    );
  });

  it('devuelve la explicación ya recortada', () => {
    expect(
      parseCloseCase({ explanation: '  1234567890  ', version: 1 }),
    ).toEqual({
      explanation: '1234567890',
      version: 1,
    });
  });
});
