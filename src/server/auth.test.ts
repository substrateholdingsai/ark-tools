import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleAuthApiRequest } from './auth';
import type { Env } from '../index';

const corsHeaders = {
  'Access-Control-Allow-Origin': 'https://ledger.arksystems.site',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-tenant-id',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

function createVerificationDb() {
  let tokenClaimed = false;
  const user = {
    id: 'user-1',
    email: 'user@example.com',
    full_name: 'Test User',
    platform_role: 'user' as const,
  };
  const tenant = {
    id: 'tenant-1',
    name: 'Test Tenant',
    slug: 'test-tenant',
    role: 'owner' as const,
  };

  const db = {
    prepare: vi.fn((query: string) => {
      const statement = {
        bind: vi.fn().mockReturnThis(),
        first: vi.fn(async () => {
          if (query.includes('UPDATE auth_tokens SET used_at')) {
            if (tokenClaimed) return null;
            tokenClaimed = true;
            return { user_id: user.id };
          }
          if (query.includes('UPDATE users SET password_hash')) {
            return user;
          }
          if (query.includes('SELECT id, email, full_name, platform_role FROM users')) {
            return user;
          }
          return null;
        }),
        all: vi.fn(async () => ({ results: [tenant] })),
        run: vi.fn(async () => ({ success: true })),
      };
      return statement;
    }),
    batch: vi.fn(async () => []),
  };

  return db;
}

describe('Native auth API', () => {
  it('disables the legacy client-controlled identity endpoint', async () => {
    const response = await handleAuthApiRequest(
      new Request('https://ledger.arksystems.site/api/auth/sync', { method: 'POST' }),
      {} as Env,
      corsHeaders,
      null
    );

    expect(response?.status).toBe(410);
  });

  it('claims an email verification token once, even when requests race', async () => {
    const db = createVerificationDb();
    const env = {
      ARK_TOOLS_DB: db,
      APP_URL: 'https://ledger.arksystems.site',
    } as unknown as Env;
    const token = 'a'.repeat(64);
    const makeRequest = () =>
      new Request('https://ledger.arksystems.site/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password: 'a-secure-password-123' }),
      });

    const responses = await Promise.all([
      handleAuthApiRequest(makeRequest(), env, corsHeaders, null),
      handleAuthApiRequest(makeRequest(), env, corsHeaders, null),
    ]);

    expect(responses.map((response) => response?.status).sort()).toEqual([200, 400]);
    const accepted = responses.find((response) => response?.status === 200);
    expect(accepted?.headers.get('Set-Cookie')).toContain('HttpOnly');
    expect(accepted?.headers.get('Set-Cookie')).toContain('Secure');
    const body = await accepted?.json();
    expect(body).toMatchObject({
      user: { email: 'user@example.com' },
      tenants: [{ id: 'tenant-1', role: 'owner' }],
    });
    expect(JSON.stringify(body)).not.toContain(token);
  });

  it('does not set a password during registration for an existing unverified account', async () => {
    const queries: string[] = [];
    const db = {
      prepare: vi.fn((query: string) => {
        queries.push(query);
        return {
          bind: vi.fn().mockReturnThis(),
          first: vi.fn(async () => {
            if (query.includes('INSERT INTO auth_rate_limits')) return { attempts: 1 };
            if (query.includes('SELECT id, email_verified_at')) {
              return { id: 'legacy-user', email_verified_at: null };
            }
            return null;
          }),
          all: vi.fn(async () => ({ results: [] })),
          run: vi.fn(async () => ({ success: true })),
        };
      }),
      batch: vi.fn(async () => []),
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 200 })));
    const response = await handleAuthApiRequest(
      new Request('https://ledger.arksystems.site/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'legacy@example.com',
          password: 'attacker-chosen-password',
        }),
      }),
      {
        ARK_TOOLS_DB: db,
        APP_URL: 'https://ledger.arksystems.site',
        RESEND_API_KEY: 'test-key',
        AUTH_EMAIL_FROM: 'ARK LEDGER <no-reply@example.com>',
      } as unknown as Env,
      corsHeaders,
      null
    );

    expect(response?.status).toBe(202);
    expect(queries.some((query) => /UPDATE users SET password_hash/i.test(query))).toBe(false);
    expect(queries.some((query) => /INSERT INTO users/i.test(query))).toBe(false);
  });

  it('returns 400 for malformed authentication JSON', async () => {
    const response = await handleAuthApiRequest(
      new Request('https://ledger.arksystems.site/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{',
      }),
      { ARK_TOOLS_DB: {} } as unknown as Env,
      corsHeaders,
      null
    );

    expect(response?.status).toBe(400);
  });
});

function maskEmail(email: string): string {
  const at = email.indexOf('@');
  return email.slice(0, 1) + '***' + email.slice(at);
}

const NOW = Math.floor(Date.now() / 1000);
const FAR_FUTURE = NOW + 86_400 * 365;
const FAR_PAST = NOW - 86_400 * 365;

function createAuthDb({
  users = [],
  tokens = [],
  rateLimited = false,
}: {
  users?: Array<{
    id: string;
    email: string;
    email_verified_at: number | null;
    password_hash?: string | null;
    full_name?: string | null;
    platform_role?: 'user' | 'super_admin';
  }>;
  tokens?: Array<{ user_id: string; purpose: string; used_at: number | null; expires_at: number }>;
  rateLimited?: boolean;
}) {
  const usersByEmail = new Map(users.map((u) => [u.email.toLowerCase(), u]));
  const usersById = new Map(users.map((u) => [u.id, u]));
  const queries: string[] = [];
  const bound: any[][] = [];
  const db = {
    prepare: vi.fn((query: string) => {
      queries.push(query);
      const statement = {
        bind: vi.fn(function (this: any, ...args: any[]) {
          bound.push(args);
          return this;
        }),
        first: vi.fn(async () => {
          const args = bound[bound.length - 1] || [];
          if (query.includes('INSERT INTO auth_rate_limits')) {
            return rateLimited ? { attempts: 31 } : { attempts: 1 };
          }
          if (query.includes('SELECT id, email_verified_at FROM users WHERE lower(email)')) {
            const u = usersByEmail.get(String(args[0] ?? '').toLowerCase());
            return u ? { id: u.id, email_verified_at: u.email_verified_at } : null;
          }
          if (
            query.includes(
              'SELECT id, email, full_name, password_hash, email_verified_at, platform_role FROM users WHERE lower(email)'
            )
          ) {
            const u = usersByEmail.get(String(args[0] ?? '').toLowerCase());
            if (!u) return null;
            return {
              id: u.id,
              email: u.email,
              full_name: u.full_name ?? null,
              password_hash: u.password_hash ?? null,
              email_verified_at: u.email_verified_at,
              platform_role: (u.platform_role ?? 'user') as 'user' | 'super_admin',
            };
          }
          if (
            query.includes('FROM auth_tokens WHERE token_hash') &&
            query.includes("purpose = 'verify_email'")
          ) {
            const t = tokens[0];
            if (!t) return null;
            return { user_id: t.user_id, used_at: t.used_at, expires_at: t.expires_at };
          }
          if (query.includes('FROM users WHERE id = ?')) {
            const u = usersById.get(String(args[0] ?? ''));
            if (!u) return null;
            return { email: u.email, email_verified_at: u.email_verified_at };
          }
          return null;
        }),
        all: vi.fn(async () => ({ results: [] })),
        run: vi.fn(async () => ({ success: true })),
      };
      return statement;
    }),
    batch: vi.fn(async () => []),
  };
  return { db, queries, bound };
}

function emailBody(fetchMock: ReturnType<typeof vi.fn>): {
  subject: string;
  html: string;
  text: string;
} {
  const call = fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
  const init = call?.[1] as RequestInit | undefined;
  const body = JSON.parse(String(init?.body ?? '{}'));
  return { subject: body.subject, html: body.html ?? '', text: body.text ?? '' };
}

describe('verify-email/status', () => {
  it('devuelve valid con correo enmascarado para token válido y no marca used_at', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const { db, queries } = createAuthDb({
      users: [{ id: 'u-1', email: 'kilo@muse.ai', email_verified_at: null }],
      tokens: [{ user_id: 'u-1', purpose: 'verify_email', used_at: null, expires_at: FAR_FUTURE }],
    });
    const env = { ARK_TOOLS_DB: db, APP_URL: 'https://ledger.arksystems.site' } as unknown as Env;

    const response = await handleAuthApiRequest(
      new Request('https://ledger.arksystems.site/api/auth/verify-email/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: 'b'.repeat(64) }),
      }),
      env,
      corsHeaders,
      null
    );

    const body = (await response?.json()) as { status: string; email?: string };
    expect(response?.status).toBe(200);
    expect(body.status).toBe('valid');
    expect(body.email).toBe('k***@muse.ai');
    expect(queries.every((q) => !q.includes('UPDATE auth_tokens'))).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('devuelve expired para token vencido', async () => {
    const { db } = createAuthDb({
      users: [{ id: 'u-1', email: 'kilo@muse.ai', email_verified_at: null }],
      tokens: [{ user_id: 'u-1', purpose: 'verify_email', used_at: null, expires_at: FAR_PAST }],
    });
    const env = { ARK_TOOLS_DB: db, APP_URL: 'https://ledger.arksystems.site' } as unknown as Env;
    const response = await handleAuthApiRequest(
      new Request('https://ledger.arksystems.site/api/auth/verify-email/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: 'b'.repeat(64) }),
      }),
      env,
      corsHeaders,
      null
    );
    const body = (await response?.json()) as { status: string };
    expect(response?.status).toBe(200);
    expect(body.status).toBe('expired');
  });

  it('devuelve used para token ya usado o reemplazado', async () => {
    const { db } = createAuthDb({
      users: [{ id: 'u-1', email: 'kilo@muse.ai', email_verified_at: null }],
      tokens: [{ user_id: 'u-1', purpose: 'verify_email', used_at: NOW, expires_at: FAR_FUTURE }],
    });
    const env = { ARK_TOOLS_DB: db, APP_URL: 'https://ledger.arksystems.site' } as unknown as Env;
    const response = await handleAuthApiRequest(
      new Request('https://ledger.arksystems.site/api/auth/verify-email/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: 'b'.repeat(64) }),
      }),
      env,
      corsHeaders,
      null
    );
    const body = (await response?.json()) as { status: string };
    expect(response?.status).toBe(200);
    expect(body.status).toBe('used');
  });

  it('devuelve already_verified cuando la cuenta ya está confirmada', async () => {
    const { db } = createAuthDb({
      users: [{ id: 'u-1', email: 'kilo@muse.ai', email_verified_at: NOW }],
      tokens: [{ user_id: 'u-1', purpose: 'verify_email', used_at: null, expires_at: FAR_FUTURE }],
    });
    const env = { ARK_TOOLS_DB: db, APP_URL: 'https://ledger.arksystems.site' } as unknown as Env;
    const response = await handleAuthApiRequest(
      new Request('https://ledger.arksystems.site/api/auth/verify-email/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: 'b'.repeat(64) }),
      }),
      env,
      corsHeaders,
      null
    );
    const body = (await response?.json()) as { status: string };
    expect(response?.status).toBe(200);
    expect(body.status).toBe('already_verified');
  });

  it('devuelve invalid para token con formato incorrecto y para token inexistente', async () => {
    const { db, queries } = createAuthDb({ users: [], tokens: [] });
    const env = { ARK_TOOLS_DB: db, APP_URL: 'https://ledger.arksystems.site' } as unknown as Env;

    const badFormat = await handleAuthApiRequest(
      new Request('https://ledger.arksystems.site/api/auth/verify-email/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: 'no-hex' }),
      }),
      env,
      corsHeaders,
      null
    );
    expect((await badFormat?.json()) as { status: string }).toMatchObject({ status: 'invalid' });

    const unknown = await handleAuthApiRequest(
      new Request('https://ledger.arksystems.site/api/auth/verify-email/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: 'a'.repeat(64) }),
      }),
      env,
      corsHeaders,
      null
    );
    expect((await unknown?.json()) as { status: string }).toMatchObject({ status: 'invalid' });
    expect(queries.every((q) => !q.includes('UPDATE auth_tokens'))).toBe(true);
  });
});

describe('resend-verification', () => {
  it('cuenta sin confirmar: nuevo token verify_email + correo; respuesta genérica 202', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const { db } = createAuthDb({
      users: [{ id: 'u-1', email: 'kilo@muse.ai', email_verified_at: null }],
    });
    const env = {
      ARK_TOOLS_DB: db,
      APP_URL: 'https://ledger.arksystems.site',
      RESEND_API_KEY: 'test-key',
      AUTH_EMAIL_FROM: 'ARK LEDGER <no-reply@example.com>',
    } as unknown as Env;

    const response = await handleAuthApiRequest(
      new Request('https://ledger.arksystems.site/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'KILO@muse.ai' }),
      }),
      env,
      corsHeaders,
      null
    );

    expect(response?.status).toBe(202);
    expect((await response?.json()) as { message: string }).toMatchObject({
      message:
        'Si hay una cuenta pendiente de confirmar con ese correo, te enviamos un enlace nuevo.',
    });
    const { subject, html } = emailBody(fetchMock);
    expect(subject).toContain('Verifica tu correo');
    expect(html).toContain('auth=verify');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('cuenta confirmada: no envía verificación, respuesta idéntica 202, no crea usuarios ni despachos', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const { db } = createAuthDb({
      users: [{ id: 'u-1', email: 'kilo@muse.ai', email_verified_at: NOW }],
    });
    const env = {
      ARK_TOOLS_DB: db,
      APP_URL: 'https://ledger.arksystems.site',
      RESEND_API_KEY: 'test-key',
      AUTH_EMAIL_FROM: 'ARK LEDGER <no-reply@example.com>',
    } as unknown as Env;

    const response = await handleAuthApiRequest(
      new Request('https://ledger.arksystems.site/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'kilo@muse.ai' }),
      }),
      env,
      corsHeaders,
      null
    );

    expect(response?.status).toBe(202);
    expect((await response?.json()) as { message: string }).toMatchObject({
      message:
        'Si hay una cuenta pendiente de confirmar con ese correo, te enviamos un enlace nuevo.',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('correo inexistente: no envía, respuesta idéntica 202', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const { db } = createAuthDb({ users: [] });
    const env = {
      ARK_TOOLS_DB: db,
      APP_URL: 'https://ledger.arksystems.site',
      RESEND_API_KEY: 'test-key',
      AUTH_EMAIL_FROM: 'ARK LEDGER <no-reply@example.com>',
    } as unknown as Env;

    const response = await handleAuthApiRequest(
      new Request('https://ledger.arksystems.site/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'nadie@muse.ai' }),
      }),
      env,
      corsHeaders,
      null
    );

    expect(response?.status).toBe(202);
    expect((await response?.json()) as { message: string }).toMatchObject({
      message:
        'Si hay una cuenta pendiente de confirmar con ese correo, te enviamos un enlace nuevo.',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('request-password-reset (sin confirmar)', () => {
  it('cuenta sin confirmar: emite verify_email y envía correo de crear contraseña', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const { db } = createAuthDb({
      users: [{ id: 'u-1', email: 'kilo@muse.ai', email_verified_at: null }],
    });
    const env = {
      ARK_TOOLS_DB: db,
      APP_URL: 'https://ledger.arksystems.site',
      RESEND_API_KEY: 'test-key',
      AUTH_EMAIL_FROM: 'ARK LEDGER <no-reply@example.com>',
    } as unknown as Env;

    const response = await handleAuthApiRequest(
      new Request('https://ledger.arksystems.site/api/auth/request-password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'kilo@muse.ai' }),
      }),
      env,
      corsHeaders,
      null
    );

    expect(response?.status).toBe(202);
    expect((await response?.json()) as { message: string }).toMatchObject({
      message:
        'Si hay una cuenta con ese correo, te enviamos un enlace para crear o restablecer tu contraseña.',
    });
    const { subject, html } = emailBody(fetchMock);
    expect(subject).toContain('Crea tu contraseña de ARK LEDGER');
    expect(html).toContain('auth=verify');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('correo inexistente: no envía nada, respuesta idéntica', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const { db } = createAuthDb({ users: [] });
    const env = {
      ARK_TOOLS_DB: db,
      APP_URL: 'https://ledger.arksystems.site',
      RESEND_API_KEY: 'test-key',
      AUTH_EMAIL_FROM: 'ARK LEDGER <no-reply@example.com>',
    } as unknown as Env;

    const response = await handleAuthApiRequest(
      new Request('https://ledger.arksystems.site/api/auth/request-password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'nadie@muse.ai' }),
      }),
      env,
      corsHeaders,
      null
    );

    expect(response?.status).toBe(202);
    expect((await response?.json()) as { message: string }).toMatchObject({
      message:
        'Si hay una cuenta con ese correo, te enviamos un enlace para crear o restablecer tu contraseña.',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('login separation', () => {
  it('contraseña incorrecta, correo inexistente y cuenta sin contraseña → mismo 401 y mismo texto', async () => {
    const { db: db1 } = createAuthDb({
      users: [{ id: 'u-1', email: 'kilo@muse.ai', email_verified_at: NOW, password_hash: null }],
    });
    const env = { ARK_TOOLS_DB: db1, APP_URL: 'https://ledger.arksystems.site' } as unknown as Env;
    const make = (email: string, password: string) =>
      handleAuthApiRequest(
        new Request('https://ledger.arksystems.site/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        }),
        env,
        corsHeaders,
        null
      );

    const wrong = await make('kilo@muse.ai', 'wrong-password');
    expect(wrong?.status).toBe(401);
    expect((await wrong?.json()) as { error: string }).toMatchObject({
      error:
        'Correo o contraseña incorrectos. Si te registraste y aún no creas tu contraseña, usa «Reenviar confirmación».',
    });

    const nonexistent = await make('nadie@muse.ai', 'password');
    expect(nonexistent?.status).toBe(401);
    expect((await nonexistent?.json()) as { error: string }).toMatchObject({
      error:
        'Correo o contraseña incorrectos. Si te registraste y aún no creas tu contraseña, usa «Reenviar confirmación».',
    });

    const noPassword = await make('kilo@muse.ai', 'password');
    expect(noPassword?.status).toBe(401);
    expect((await noPassword?.json()) as { error: string }).toMatchObject({
      error:
        'Correo o contraseña incorrectos. Si te registraste y aún no creas tu contraseña, usa «Reenviar confirmación».',
    });
  });

  it('contraseña correcta pero correo sin confirmar → 403 con texto propio', async () => {
    const { db } = createAuthDb({
      users: [
        {
          id: 'u-1',
          email: 'kilo@muse.ai',
          email_verified_at: null,
          password_hash: 'x'.repeat(64),
        },
      ],
    });
    const env = { ARK_TOOLS_DB: db, APP_URL: 'https://ledger.arksystems.site' } as unknown as Env;
    // password_hash 'x'*64 won't verify; force match by not relying on hash — use a row whose hash verifies.
    // Simpler: make matches true by giving a password_hash that verifyPassword accepts is complex;
    // instead we test the branch ordering by mocking verifyPassword via crypto is not stubbed.
    // Use a real hash of the password.
    const { hashPassword } = await import('./auth');
    const hash = await hashPassword('Secret12345678');
    const { db: db2 } = createAuthDb({
      users: [{ id: 'u-2', email: 'kilo@muse.ai', email_verified_at: null, password_hash: hash }],
    });
    const env2 = { ARK_TOOLS_DB: db2, APP_URL: 'https://ledger.arksystems.site' } as unknown as Env;
    const response = await handleAuthApiRequest(
      new Request('https://ledger.arksystems.site/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'kilo@muse.ai', password: 'Secret12345678' }),
      }),
      env2,
      corsHeaders,
      null
    );
    expect(response?.status).toBe(403);
    expect((await response?.json()) as { error: string }).toMatchObject({
      error: 'Tu correo aún no está confirmado.',
    });
  });
});

describe('register: nuevo y existente (correo enmascarado + mensaje genérico)', () => {
  it('correo ya confirmado: misma respuesta 202, envía "Ya tienes una cuenta" (no verificación)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const { db } = createAuthDb({
      users: [{ id: 'u-1', email: 'kilo@muse.ai', email_verified_at: NOW }],
    });
    const env = {
      ARK_TOOLS_DB: db,
      APP_URL: 'https://ledger.arksystems.site',
      RESEND_API_KEY: 'test-key',
      AUTH_EMAIL_FROM: 'ARK LEDGER <no-reply@example.com>',
    } as unknown as Env;

    const response = await handleAuthApiRequest(
      new Request('https://ledger.arksystems.site/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'kilo@muse.ai', fullName: 'Juan', tenantName: 'Despacho X' }),
      }),
      env,
      corsHeaders,
      null
    );

    expect(response?.status).toBe(202);
    const body = (await response?.json()) as { message: string };
    expect(body.message).toContain('Te enviamos un enlace a');
    expect(body.message).toContain('kilo@muse.ai');
    const { subject, html, text } = emailBody(fetchMock);
    expect(subject).toContain('Ya tienes una cuenta');
    expect(html).not.toContain('auth=verify');
    expect(text).not.toContain('auth=verify');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('correo nuevo: envía verificación con TOTAL_HERRAMIENTAS y sin "22 herramientas"', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const { db } = createAuthDb({ users: [] });
    const env = {
      ARK_TOOLS_DB: db,
      APP_URL: 'https://ledger.arksystems.site',
      RESEND_API_KEY: 'test-key',
      AUTH_EMAIL_FROM: 'ARK LEDGER <no-reply@example.com>',
    } as unknown as Env;

    const response = await handleAuthApiRequest(
      new Request('https://ledger.arksystems.site/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'nuevo@muse.ai', fullName: 'Nuevo' }),
      }),
      env,
      corsHeaders,
      null
    );

    expect(response?.status).toBe(202);
    const { subject, html, text } = emailBody(fetchMock);
    expect(subject).toContain('Verifica tu correo de ARK LEDGER');
    expect(html).toContain(`suite de ${TOTAL_HERRAMIENTAS} herramientas`);
    expect(html).not.toContain('22 herramientas');
    expect(text).toContain(`suite de ${TOTAL_HERRAMIENTAS} herramientas`);
    expect(text).not.toContain('22 herramientas');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
