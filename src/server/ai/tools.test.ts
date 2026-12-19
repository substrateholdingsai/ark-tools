import { describe, it, expect, vi } from 'vitest';
import { executeAiTool, AI_TOOLS_CATALOG } from './tools';
import { SinValorVigenteError } from '../../data/valores-vigentes/porFecha';
import * as finiquitosModule from '../../tools/finiquitos';
import { ESTADOS } from '../../tools/isn/data/estados';
import type { Env } from '../../index';

describe('Workers AI — Tools Catalog & Executor', () => {
  it('tiene definidas las herramientas esenciales con sus esquemas', () => {
    const toolNames = AI_TOOLS_CATALOG.map((t) => t.name);
    expect(toolNames).toContain('consultar_progreso_guia');
    expect(toolNames).toContain('consultar_auditoria_ledger');
    expect(toolNames).toContain('consultar_watchlist_activos');
    expect(toolNames).toContain('obtener_info_despacho');

    for (const tool of AI_TOOLS_CATALOG) {
      expect(tool.description).toBeTruthy();
      expect(tool.parameters.type).toBe('object');
    }
  });

  it('retorna error amigable si D1 no está configurado', async () => {
    const mockEnv = {} as Env;
    const res = await executeAiTool('consultar_progreso_guia', {}, mockEnv, 'tenant_123');
    expect(res.success).toBe(false);
    expect(res.error).toContain('D1');
  });

  it('retorna error para herramientas inexistentes', async () => {
    const mockDb = {
      prepare: vi.fn(),
    } as unknown as D1Database;
    const mockEnv = { ARK_TOOLS_DB: mockDb } as Env;

    const res = await executeAiTool('herramienta_fantasma', {}, mockEnv, 'tenant_123');
    expect(res.success).toBe(false);
    expect(res.error).toContain('Herramienta desconocida');
  });

  it('ejecuta consultar_progreso_guia vinculando siempre el tenant_id', async () => {
    const mockAll = vi.fn().mockResolvedValue({
      results: [{ step_id: 1, draft_text: 'Borrador test', updated_at: '2026-10-15' }],
    });
    const mockBind = vi.fn().mockReturnValue({ all: mockAll });
    const mockPrepare = vi.fn().mockReturnValue({ bind: mockBind });

    const mockDb = { prepare: mockPrepare } as unknown as D1Database;
    const mockEnv = { ARK_TOOLS_DB: mockDb } as Env;

    const res = await executeAiTool('consultar_progreso_guia', {}, mockEnv, 'tenant_abc');

    expect(res.success).toBe(true);
    expect(mockPrepare).toHaveBeenCalledWith(
      expect.stringContaining('FROM guia_progress WHERE tenant_id = ?')
    );
    expect(mockBind).toHaveBeenCalledWith('tenant_abc');
    expect(res.data).toEqual([
      { step_id: 1, draft_text: 'Borrador test', updated_at: '2026-10-15' },
    ]);
  });

  it('ejecuta consultar_auditoria_ledger con caso_id y límite', async () => {
    const mockAll = vi.fn().mockResolvedValue({
      results: [{ id: 1, caso_id: 'CASO-01', estado: 'BLOQUEADO' }],
    });
    const mockBind = vi.fn().mockReturnValue({ all: mockAll });
    const mockPrepare = vi.fn().mockReturnValue({ bind: mockBind });

    const mockDb = { prepare: mockPrepare } as unknown as D1Database;
    const mockEnv = { ARK_TOOLS_DB: mockDb } as Env;

    const res = await executeAiTool(
      'consultar_auditoria_ledger',
      { caso_id: 'CASO-01', limit: 5 },
      mockEnv,
      'tenant_test'
    );

    expect(res.success).toBe(true);
    expect(mockPrepare).toHaveBeenCalledWith(
      expect.stringContaining('FROM arkangel_ledger WHERE tenant_id = ? AND caso_id = ?')
    );
    expect(mockBind).toHaveBeenCalledWith('tenant_test', 'CASO-01', 5);
  });

  it('ejecuta calcular_finiquito_lft sin requerir conexión a D1', async () => {
    const mockEnv = {} as Env; // sin DB

    const res = await executeAiTool(
      'calcular_finiquito_lft',
      {
        tipoBaja: 'finiquito',
        fechaIngreso: '2025-01-01',
        fechaBaja: '2025-12-31',
        salarioDiario: 500,
        sdi: 525,
      },
      mockEnv,
      'tenant_test'
    );

    expect(res.success).toBe(true);
    expect(res.data).toBeDefined();
    const data = (res.data as any).result.details;
    expect(data.totalFiniquito).toBeGreaterThan(0);
    expect(data.importeAguinaldo).toBe(7500); // 15 días * $500
  });

  it('ejecuta calcular_resico sin requerir conexión a D1', async () => {
    const mockEnv = {} as Env;

    const res = await executeAiTool(
      'calcular_resico',
      {
        tipoPersona: 'fisica',
        ingresosCobrados: 50000,
        ingresosAcumuladosPrevios: 0,
        retencionISR: 500,
        ivaCobrado: 8000,
        ivaAcreditable: 3000,
        mes: 3,
      },
      mockEnv,
      'tenant_test'
    );

    expect(res.success).toBe(true);
    expect(res.data).toBeDefined();
    const data = (res.data as any).result.details;
    expect(data.tipoPersona).toBe('fisica');
    expect(data.tasaISRPct).toBe(1.1); // hasta 50,000 -> 1.1% = 550
    expect(data.isrCausado).toBe(550);
    expect(data.isrNetoPagar).toBe(50); // 550 - 500
    expect(data.ivaNetoPagar).toBe(5000); // 8000 - 3000
    expect(data.totalImpuestosPagar).toBe(5050);
  });

  // v109 punto 3: tasaIVA y retención de IVA por MCP.
  it('calc_resico acepta tasaIVA "exento": no acredita IVA (Art. 5 Fr. I LIVA)', async () => {
    const res = await executeAiTool(
      'calc_resico',
      {
        tipoPersona: 'fisica',
        ingresosCobrados: 20000,
        ivaAcreditable: 1600,
        tasaIVA: 'exento',
        mes: 1,
      },
      {} as Env,
      'tenant_test'
    );
    expect(res.success).toBe(true);
    const data = (res.data as any).result.details;
    expect(data.ivaAcreditable).toBe(0);
    expect(data.ivaNetoPagar).toBe(0);
    expect(data.tasaIVAPct).toBe(0);
  });

  it('calc_resico con tasaIVA 16 usa la tasa general y resta la retención de IVA de la PF', async () => {
    const res = await executeAiTool(
      'calc_resico',
      {
        tipoPersona: 'fisica',
        ingresosCobrados: 20000,
        ivaCobrado: 3200,
        ivaAcreditable: 1000,
        retencionIVA: 2133.33,
        tasaIVA: 16,
        mes: 1,
      },
      {} as Env,
      'tenant_test'
    );
    expect(res.success).toBe(true);
    const data = (res.data as any).result.details;
    expect(data.tasaIVAPct).toBe(16);
    expect(data.retencionIVAAcreditada).toBe(2133.33);
    expect(data.ivaNetoPagar).toBe(66.67); // 3200 - 1000 - 2133.33
  });

  it('calc_resico rechaza una tasaIVA fuera de 16, 0 o "exento"', async () => {
    const res = await executeAiTool(
      'calc_resico',
      { tipoPersona: 'fisica', ingresosCobrados: 20000, tasaIVA: 8, mes: 1 },
      {} as Env,
      'tenant_test'
    );
    expect(res.success).toBe(false);
    expect(res.error).toContain('tasaIVA');
  });

  it('el esquema de calc_resico expone tasaIVA y retencionIVA', () => {
    const tool = AI_TOOLS_CATALOG.find((t) => t.name === 'calc_resico')!;
    const props = tool.parameters.properties as Record<string, { enum?: unknown[] }>;
    expect(props.tasaIVA?.enum).toEqual([16, 0, 'exento']);
    expect(props.retencionIVA).toBeDefined();
  });

  it('ejecuta consultar_leads_crm retornando métricas y prospectos filtrados', async () => {
    const mockDb = {
      prepare: vi.fn((query: string) => ({
        bind: vi.fn().mockReturnThis(),
        first: vi.fn(async () => {
          if (query.includes('COUNT(*) AS total')) return { total: 45 };
          return null;
        }),
        all: vi.fn(async () => {
          if (query.includes('GROUP BY status')) {
            return {
              results: [
                { status: 'Nuevo', count: 30 },
                { status: 'WhatsApp_enviado', count: 15 },
              ],
            };
          }
          if (query.includes('GROUP BY ciudad')) {
            return {
              results: [
                { ciudad: 'Merida', count: 25 },
                { ciudad: 'Metropolitana', count: 20 },
              ],
            };
          }
          if (query.includes('FROM leads_ark_tools')) {
            return {
              results: [
                {
                  id: 'lead-101',
                  web: 'https://despachomerida.mx',
                  whatsapp: '9991234567',
                  contacto_nombre: 'CP Garcia',
                  ciudad: 'Merida',
                  status: 'Nuevo',
                },
              ],
            };
          }
          return { results: [] };
        }),
      })),
    } as unknown as D1Database;

    const mockEnv = { ARK_TOOLS_DB: mockDb } as Env;

    const res = await executeAiTool(
      'consultar_leads_crm',
      { ciudad: 'Merida', status: 'Nuevo', con_whatsapp: true, limit: 5 },
      mockEnv,
      'ark'
    );

    expect(res.success).toBe(true);
    expect(res.data).toBeDefined();
    const data = res.data as any;
    expect(data.total_leads).toBe(45);
    expect(data.por_status).toHaveLength(2);
    expect(data.por_ciudad).toHaveLength(2);
    expect(data.prospectos).toHaveLength(1);
    expect(data.prospectos[0].id).toBe('lead-101');
    expect(data.prospectos[0].whatsapp_link).toBe('https://wa.me/529991234567');
    expect(data.filtros_aplicados.ciudad).toBe('Merida');
    expect(data.filtros_aplicados.con_whatsapp).toBe(true);
  });

  it('ejecuta consultar_alertas_regulatorias consultando sentinela_events en D1', async () => {
    const mockDb = {
      prepare: vi.fn().mockImplementation((_query: string) => ({
        bind: vi.fn().mockImplementation((..._binds: any[]) => ({
          all: vi.fn().mockResolvedValue({
            results: [
              {
                id: 'reg_dof_123',
                channel: 'fiscal',
                source: 'Diario Oficial de la Federación',
                source_url: 'https://dof.gob.mx/test',
                severity: 'critico',
                title: 'Reforma Fiscal DOF 2026',
                summary: 'Actualización urgente de tasas',
                effective_date: '2026-11-01',
                laws_affected: JSON.stringify(['CFF Art. 29-A']),
                action_required: 'Revisar sistemas',
                created_at: '2026-10-31 12:00:00',
                read_status: 0,
              },
            ],
          }),
        })),
      })),
    } as unknown as D1Database;

    const mockEnv = { ARK_TOOLS_DB: mockDb } as Env;

    const res = await executeAiTool(
      'consultar_alertas_regulatorias',
      { canal: 'fiscal', severidad: 'critico', limite: 5 },
      mockEnv,
      'ark'
    );

    expect(res.success).toBe(true);
    expect(res.data).toBeDefined();
    const data = res.data as any;
    expect(data.total).toBe(1);
    expect(data.filtro_canal).toBe('fiscal');
    expect(data.filtro_severidad).toBe('critico');
    expect(data.alertas[0].id).toBe('reg_dof_123');
    expect(data.alertas[0].leyes_afectadas).toEqual(['CFF Art. 29-A']);
    expect(data.alertas[0].titulo).toBe('Reforma Fiscal DOF 2026');
  });

  it('calc_isn publicado en AI_TOOLS_CATALOG declara los inputs oficiales', () => {
    const isn = AI_TOOLS_CATALOG.find((t) => t.name === 'calc_isn');
    expect(isn).toBeDefined();
    const props = isn!.parameters.properties as Record<string, unknown>;
    const expected = [
      'baseGravable',
      'tasa',
      'estadoId',
      'ejercicio',
      'numEmpleados',
      'esMicroPequena2026',
      'esGobiernoEstatal',
      'aplica27A',
    ];
    for (const key of expected) {
      expect(props).toHaveProperty(key);
    }
    expect(isn!.parameters.required).toContain('baseGravable');
    expect(isn!.parameters.required).toContain('tasa');
  });

  it('Modalidad 40 requiere los seis campos canónicos y no aplica defaults silenciosos', async () => {
    const tool = AI_TOOLS_CATALOG.find((item) => item.name === 'calc_modalidad40');
    expect(tool?.parameters.required).toEqual([
      'ultimoSbc',
      'sbcDeseado',
      'semanasPrevias',
      'mesesAportacion',
      'edadJubilacion',
      'asignacionFamiliar',
    ]);

    const missing = await executeAiTool('calcular_modalidad_40', {}, {} as Env, 'tenant_test');
    expect(missing.success).toBe(false);
    expect(missing.error).toContain('Faltan campos requeridos');

    const valid = await executeAiTool(
      'calcular_modalidad_40',
      {
        ultimoSbc: 600,
        sbcDeseado: 2932.75,
        semanasPrevias: 1250,
        mesesAportacion: 24,
        edadJubilacion: 65,
        asignacionFamiliar: true,
      },
      {} as Env,
      'tenant_test'
    );
    expect(valid.success).toBe(true);
    expect(
      (valid.data as { result: { details: { limites: { sbcEfectivo: number } } } }).result.details
        .limites.sbcEfectivo
    ).toBe(717.31);
  });

  describe('calc_isn estadoId validation', () => {
    it('rejects "Narnia" with no result', async () => {
      const res = await executeAiTool(
        'calc_isn',
        { baseGravable: 500000, tasa: 3.75, estadoId: 'Narnia', ejercicio: 2026 },
        {} as Env,
        'tenant_test'
      );
      expect(res.success).toBe(false);
      expect(res.data).toBeUndefined();
      expect(res.error).toContain('Narnia');
      expect(res.mcpError?.field).toBe('estadoId');
    });

    it('accepts each of the 32 Mexican states', async () => {
      for (const estado of ESTADOS) {
        const res = await executeAiTool(
          'calc_isn',
          { baseGravable: 1000, tasa: estado.tasa, estadoId: estado.id, ejercicio: 2026 },
          {} as Env,
          'tenant_test'
        );
        expect(res.success).toBe(true);
      }
    });

    it('rejects empty, null and whitespace estadoId', async () => {
      for (const value of ['', '   ', null]) {
        const res = await executeAiTool(
          'calc_isn',
          { baseGravable: 1000, tasa: 3, estadoId: value, ejercicio: 2026 },
          {} as Env,
          'tenant_test'
        );
        expect(res.success).toBe(false);
      }
    });

    it('rejects misspelled and foreign codes', async () => {
      for (const value of ['Yucatan', 'YUCATÁN', 'Yuc', 'CA', 'TX']) {
        const res = await executeAiTool(
          'calc_isn',
          { baseGravable: 1000, tasa: 3, estadoId: value, ejercicio: 2026 },
          {} as Env,
          'tenant_test'
        );
        expect(res.success).toBe(false);
      }
    });
  });

  it('responde con aviso claro cuando falta un valor oficial del catálogo', async () => {
    const mockEnv = {} as Env;
    const spy = vi.spyOn(finiquitosModule, 'calcularFiniquito').mockImplementation(() => {
      throw new SinValorVigenteError('SMG_GENERAL', '2025-06-30');
    });
    try {
      const res = await executeAiTool(
        'calcular_finiquito_lft',
        {
          tipoBaja: 'finiquito',
          fechaIngreso: '2024-01-01',
          fechaBaja: '2025-06-30',
          salarioDiario: 500,
          sdi: 525,
        },
        mockEnv,
        'tenant_test'
      );
      expect(res.success).toBe(false);
      expect(res.error).toContain('Falta el valor oficial de SMG_GENERAL para 2025-06-30');
      expect(res.error).toContain('Ledger no calcula con valores vencidos');
      expect(res.error).toContain(
        'el cálculo vuelve a funcionar en cuanto se cargue el valor publicado'
      );
      expect(res.mcpError?.code).toBe('MISSING_FISCAL_VALUE');
      expect(res.mcpError?.message).toContain('SMG_GENERAL');
      expect(res.mcpError?.message).toContain('2025-06-30');
    } finally {
      spy.mockRestore();
    }
  });
});
