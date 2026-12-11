import { describe, expect, it } from 'vitest';
import { HERRAMIENTAS_UI } from '@/data/herramientas-ui';
import { SECTORES, sectorDeCliente, prioridadEn } from './index';

describe('sectores', () => {
  it('SECTORES tiene general y medicina', () => {
    expect(SECTORES.general).toBeDefined();
    expect(SECTORES.medicina).toBeDefined();
  });

  it('todo id de herramienta en un perfil existe en HERRAMIENTAS_UI', () => {
    for (const perfil of Object.values(SECTORES)) {
      for (const id of Object.keys(perfil.prioridades)) {
        expect(HERRAMIENTAS_UI).toHaveProperty(id);
      }
    }
  });

  it('medicina asigna prioridad a las 23 herramientas', () => {
    expect(Object.keys(SECTORES.medicina.prioridades)).toHaveLength(23);
    for (const p of Object.values(SECTORES.medicina.prioridades)) {
      expect(['alta', 'media', 'baja']).toContain(p);
    }
  });

  it('sectorDeCliente', () => {
    expect(sectorDeCliente(null)).toBe('general');
    expect(sectorDeCliente({ sector: 'medicina' })).toBe('medicina');
    expect(sectorDeCliente({ sector: 'xyz' })).toBe('general');
  });

  it('prioridadEn retencion-clinicas condicional', () => {
    expect(prioridadEn('medicina', 'retencion-clinicas', { entidad: 'YUC' })).toBe('alta');
    expect(prioridadEn('medicina', 'retencion-clinicas', { entidad: 'CDMX' })).toBe('baja');
    expect(prioridadEn('medicina', 'retencion-clinicas', {})).toBe('baja');
  });
});
