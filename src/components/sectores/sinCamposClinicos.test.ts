import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const DIRS = ['src/components/sectores', 'src/config/sectores'];
const FORBIDDEN = [
  'diagnóstic',
  'padecimiento',
  'tratamiento',
  'alergi',
  'procedimiento',
  'paciente',
];

function files(dir: string): string[] {
  return readdirSync(dir)
    .filter((f) => !f.endsWith('.test.ts') && !f.endsWith('.test.tsx'))
    .map((f) => join(dir, f));
}

describe('sin campos clínicos', () => {
  it('no menciona campos clínicos', () => {
    const all: string[] = [];
    for (const d of DIRS) {
      for (const f of files(d)) {
        all.push(readFileSync(f, 'utf8').toLowerCase());
      }
    }
    for (const word of FORBIDDEN) {
      for (const content of all) {
        expect(content).not.toContain(word.toLowerCase());
      }
    }
  });
});
