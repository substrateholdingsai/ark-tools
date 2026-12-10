import type { Env } from '../index';
import { isEmailServiceConfigured, sendTransactionalEmail } from './email/emailService';
import { TOTAL_HERRAMIENTAS } from '../data/catalogo-herramientas';
import {
  DEMO_TENANT_ID,
  STAYPUFT_OPERATOR_ID,
  hasStayPuftHeader,
  verifyStayPuftKey,
} from './staypuft/staypuftConnector';

const SESSION_COOKIE = 'ark_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
const VERIFY_TTL_SECONDS = 60 * 60 * 24;
const RESET_TTL_SECONDS = 60 * 30;
const PASSWORD_ITERATIONS = 25_000;

export interface AuthPrincipal {
  id: string;
  email: string;
  fullName: string;
  platformRole: 'user' | 'super_admin';
}

export interface TenantMembership {
  id: string;
  name: string;
  slug: string;
  role: 'owner' | 'admin' | 'member';
}

function json(
  body: Record<string, unknown>,
  corsHeaders: Record<string, string>,
  status = 200,
  extraHeaders?: HeadersInit
): Response {
  const headers = new Headers(corsHeaders);
  new Headers(extraHeaders).forEach((value, key) => headers.set(key, value));
  return Response.json(body, { status, headers });
}

export function cookieHeader(token: string, env: Env): string {
  const secure = env.APP_URL?.startsWith('https://') ? '; Secure' : '';
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}${secure}`;
}

function clearCookieHeader(env: Env): string {
  const secure = env.APP_URL?.startsWith('https://') ? '; Secure' : '';
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

function getCookie(request: Request, name: string): string | null {
  const cookie = request.headers.get('Cookie');
  if (!cookie) return null;
  const pair = cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return pair ? pair.slice(name.length + 1) : null;
}

export function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PASSWORD_ITERATIONS },
    key,
    256
  );
  const saltHex = Array.from(salt, (byte) => byte.toString(16).padStart(2, '0')).join('');
  const hashHex = Array.from(new Uint8Array(bits), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('');
  return `pbkdf2_sha256$${PASSWORD_ITERATIONS}$${saltHex}$${hashHex}`;
}

export async function verifyPassword(password: string, encoded: string): Promise<boolean> {
  const [algorithm, iterationsText, saltHex, expectedHex] = encoded.split('$');
  const iterations = Number(iterationsText);
  if (
    algorithm !== 'pbkdf2_sha256' ||
    !Number.isSafeInteger(iterations) ||
    iterations < 5_000 ||
    iterations > 600_000 ||
    typeof saltHex !== 'string' ||
    !/^[0-9a-f]{32}$/.test(saltHex || '') ||
    typeof expectedHex !== 'string' ||
    !/^[0-9a-f]{64}$/.test(expectedHex || '')
  ) {
    return false;
  }

  const salt = Uint8Array.from(saltHex.match(/.{2}/g) || [], (byte) => parseInt(byte, 16));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    256
  );
  const actualHex = Array.from(new Uint8Array(bits), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('');
  let difference = actualHex.length ^ expectedHex.length;
  for (let i = 0; i < Math.min(actualHex.length, expectedHex.length); i += 1) {
    difference |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  }
  return difference === 0;
}

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

export function passwordIsValid(password: string): boolean {
  return password.length >= 12 && password.length <= 128;
}

/**
 * Enmascara un correo para mostrarlo sin revelar la dirección completa:
 * kilo@muse.ai -> k***@muse.ai
 */
export function maskEmail(email: string): string {
  const at = email.indexOf('@');
  if (at <= 0) return email;
  return email.slice(0, 1) + '***' + email.slice(at);
}

export async function rateLimit(
  env: Env,
  scope: string,
  value: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  if (!env.ARK_TOOLS_DB) return false;
  const key = await sha256(`${scope}:${value}`);
  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - windowSeconds;
  const result = await env.ARK_TOOLS_DB.prepare(
    `INSERT INTO auth_rate_limits (bucket_key, window_started_at, attempts)
       VALUES (?, ?, 1)
       ON CONFLICT(bucket_key) DO UPDATE SET
         attempts = CASE WHEN window_started_at <= ? THEN 1 ELSE attempts + 1 END,
         window_started_at = CASE WHEN window_started_at <= ? THEN ? ELSE window_started_at END
       RETURNING attempts`
  )
    .bind(key, now, windowStart, windowStart, now)
    .first<{ attempts: number }>();
  return (result?.attempts || 0) > limit;
}

async function rateLimited(
  request: Request,
  env: Env,
  scope: string,
  email: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const [ipLimited, emailLimited] = await Promise.all([
    rateLimit(env, `${scope}:ip`, ip, limit * 5, windowSeconds),
    rateLimit(env, `${scope}:email`, email, limit, windowSeconds),
  ]);
  return ipLimited || emailLimited;
}

async function sendAuthEmail(
  env: Env,
  to: string,
  subject: string,
  action: 'verify' | 'reset',
  token: string
): Promise<void> {
  if (!isEmailServiceConfigured(env)) {
    throw new Error('Auth email delivery is not configured');
  }
  const url = new URL('/', env.APP_URL);
  url.searchParams.set('auth', action);
  url.searchParams.set('token', token);
  const actionUrl = url.toString();
  const isVerify = action === 'verify';
  const actionLabel = isVerify ? 'Confirmar correo y crear contraseña' : 'Restablecer Contraseña';
  const headline = isVerify ? 'Bienvenido a ARK LEDGER' : 'Recuperación de Contraseña';
  const explanation = isVerify
    ? `Para crear tu contraseña y acceder a la suite de ${TOTAL_HERRAMIENTAS} herramientas fiscales, nómina y blindaje criptográfico, haz clic en el siguiente botón:`
    : 'Hemos recibido una solicitud para restablecer la contraseña de tu cuenta en ARK LEDGER. Para definir una nueva clave de acceso, haz clic en el siguiente botón:';

  const html = `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 580px; margin: 0 auto; padding: 24px; color: #1e293b; background-color: #ffffff;">
  <div style="text-align: center; margin-bottom: 24px; border-bottom: 2px solid #D4AF37; padding-bottom: 16px;">
    <h1 style="color: #0A192F; font-size: 26px; font-weight: 800; margin: 0; letter-spacing: -0.025em;">ARK LEDGER</h1>
    <p style="color: #64748b; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em; margin-top: 4px;">El Sistema Operativo de la Defensa Fiscal</p>
  </div>
  <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 28px; margin-bottom: 24px;">
    <h2 style="font-size: 18px; color: #0A192F; font-weight: 700; margin-top: 0; margin-bottom: 12px;">${headline}</h2>
    <p style="font-size: 15px; line-height: 24px; color: #334155;">
      ${explanation}
    </p>
    <div style="text-align: center; margin: 32px 0;">
      <a href="${actionUrl}" style="background-color: #0A192F; color: #ffffff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 14px; display: inline-block; box-shadow: 0 2px 4px rgba(10, 25, 47, 0.15); letter-spacing: 0.05em;">
        ${actionLabel}
      </a>
    </div>
    <div style="background-color: #ffffff; border: 1px dashed #cbd5e1; border-radius: 6px; padding: 12px; margin-top: 24px;">
      <p style="font-size: 12px; color: #64748b; margin: 0; line-height: 18px;">
        <strong>¿El botón no responde?</strong> Copia y pega este enlace directo en tu navegador:<br />
        <a href="${actionUrl}" style="color: #0A192F; word-break: break-all; font-family: monospace; font-size: 11px;">${actionUrl}</a>
      </p>
    </div>
    <p style="font-size: 12px; color: #94a3b8; line-height: 18px; margin-top: 20px; margin-bottom: 0;">
      Este enlace es válido por 24 horas y de un solo uso. Si no solicitaste esta acción, puedes ignorar este mensaje de forma segura.
    </p>
  </div>
  <div style="text-align: center; font-size: 12px; color: #94a3b8;">
    <p>ARK LEDGER © ${new Date().getFullYear()} — Plataforma de Cumplimiento y Defensa Fiscal<br />
    <a href="https://ledger.arksystems.site" style="color: #64748b; text-decoration: underline;">ledger.arksystems.site</a></p>
  </div>
</div>
`;

  const text = `ARK LEDGER — ${headline}

${explanation}

${actionLabel}:
${actionUrl}

Este enlace es válido durante 24 horas. Si no solicitaste esta acción, ignora este mensaje.

ARK LEDGER — Plataforma de Cumplimiento y Defensa Fiscal
https://ledger.arksystems.site`;

  const emailResult = await sendTransactionalEmail(env, {
    to,
    subject,
    text,
    html,
  });
  if (!emailResult.success) {
    console.error(
      '[Auth email] Email delivery failed via',
      emailResult.provider,
      emailResult.error
    );
    throw new Error('Auth email delivery failed');
  }
}

function registerSuccessMessage(email: string): string {
  return `Te enviamos un enlace a ${email}. Ábrelo en este navegador, sin otra sesión abierta: ahí crearás tu contraseña. Vence en 24 h y si pides otro, el anterior deja de servir. Si ya tenías cuenta, revisa tu correo: te enviamos cómo entrar.`;
}

async function sendAlreadyAccountEmail(env: Env, to: string, resetToken: string): Promise<void> {
  if (!isEmailServiceConfigured(env)) {
    throw new Error('Auth email delivery is not configured');
  }
  const url = new URL('/', env.APP_URL);
  url.searchParams.set('auth', 'reset');
  url.searchParams.set('token', resetToken);
  const resetUrl = url.toString();
  const enterUrl = env.APP_URL;
  const subject = 'Ya tienes una cuenta en ARK LEDGER';
  const html = `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 580px; margin: 0 auto; padding: 24px; color: #1e293b; background-color: #ffffff;">
  <div style="text-align: center; margin-bottom: 24px; border-bottom: 2px solid #D4AF37; padding-bottom: 16px;">
    <h1 style="color: #0A192F; font-size: 26px; font-weight: 800; margin: 0; letter-spacing: -0.025em;">ARK LEDGER</h1>
    <p style="color: #64748b; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em; margin-top: 4px;">El Sistema Operativo de la Defensa Fiscal</p>
  </div>
  <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 28px; margin-bottom: 24px;">
    <h2 style="font-size: 18px; color: #0A192F; font-weight: 700; margin-top: 0; margin-bottom: 12px;">Ya tienes una cuenta en ARK LEDGER</h2>
    <p style="font-size: 15px; line-height: 24px; color: #334155;">
      Ya existe una cuenta asociada a este correo. Puedes entrar directamente o, si no recuerdas tu
      contraseña, crear una nueva.
    </p>
    <div style="text-align: center; margin: 32px 0;">
      <a href="${enterUrl}" style="background-color: #0A192F; color: #ffffff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 14px; display: inline-block; box-shadow: 0 2px 4px rgba(10, 25, 47, 0.15); letter-spacing: 0.05em; margin-right: 10px;">
        Entrar a ARK LEDGER
      </a>
      <a href="${resetUrl}" style="background-color: #ffffff; color: #0A192F; padding: 14px 32px; border: 1px solid #0A192F; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 14px; display: inline-block;">
        Crear una contraseña nueva
      </a>
    </div>
    <div style="background-color: #ffffff; border: 1px dashed #cbd5e1; border-radius: 6px; padding: 12px; margin-top: 24px;">
      <p style="font-size: 12px; color: #64748b; margin: 0; line-height: 18px;">
        <strong>¿El botón no responde?</strong> Copia y pega estos enlaces directos en tu navegador:<br />
        <a href="${enterUrl}" style="color: #0A192F; word-break: break-all; font-family: monospace; font-size: 11px;">${enterUrl}</a><br />
        <a href="${resetUrl}" style="color: #0A192F; word-break: break-all; font-family: monospace; font-size: 11px;">${resetUrl}</a>
      </p>
    </div>
    <p style="font-size: 12px; color: #94a3b8; line-height: 18px; margin-top: 20px; margin-bottom: 0;">
      El enlace para crear contraseña vence en 30 minutos. Si no solicitaste esta acción, ignora este mensaje.
    </p>
  </div>
  <div style="text-align: center; font-size: 12px; color: #94a3b8;">
    <p>ARK LEDGER © ${new Date().getFullYear()} — Plataforma de Cumplimiento y Defensa Fiscal<br />
    <a href="https://ledger.arksystems.site" style="color: #64748b; text-decoration: underline;">ledger.arksystems.site</a></p>
  </div>
</div>
`;
  const text = `ARK LEDGER — ${subject}

Ya existe una cuenta asociada a este correo. Puedes entrar directamente o crear una nueva contraseña.

Entrar a ARK LEDGER:
${enterUrl}

Crear una contraseña nueva:
${resetUrl}

El enlace para crear contraseña vence en 30 minutos. Si no solicitaste esta acción, ignora este mensaje.

ARK LEDGER — Plataforma de Cumplimiento y Defensa Fiscal
https://ledger.arksystems.site`;

  const emailResult = await sendTransactionalEmail(env, { to, subject, text, html });
  if (!emailResult.success) {
    console.error(
      '[Auth email] Already-account email delivery failed via',
      emailResult.provider,
      emailResult.error
    );
    throw new Error('Auth email delivery failed');
  }
}

export async function createSession(
  env: Env,
  userId: string
): Promise<{ token: string; expiresAt: number }> {
  const token = randomToken();
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + SESSION_TTL_SECONDS;
  await env
    .ARK_TOOLS_DB!.prepare(
      `INSERT INTO auth_sessions (token_hash, user_id, expires_at, created_at)
     VALUES (?, ?, ?, ?)`
    )
    .bind(await sha256(token), userId, expiresAt, now)
    .run();
  return { token, expiresAt };
}

export async function getTenantMemberships(env: Env, userId: string): Promise<TenantMembership[]> {
  const { results } = await env
    .ARK_TOOLS_DB!.prepare(
      `SELECT t.id, t.name, COALESCE(t.slug, '') AS slug, m.role
       FROM tenant_memberships m
       JOIN tenants t ON t.id = m.tenant_id
       WHERE m.user_id = ?
       ORDER BY t.name`
    )
    .bind(userId)
    .all<TenantMembership>();
  return results || [];
}

export function publicSession(principal: AuthPrincipal, tenants: TenantMembership[]) {
  return {
    user: { id: principal.id, email: principal.email, fullName: principal.fullName },
    tenants,
    platformRole: principal.platformRole,
  };
}

async function issueActionToken(
  env: Env,
  userId: string,
  purpose: 'verify_email' | 'reset_password',
  ttlSeconds: number
): Promise<string> {
  const token = randomToken();
  const now = Math.floor(Date.now() / 1000);
  await env.ARK_TOOLS_DB!.batch([
    env
      .ARK_TOOLS_DB!.prepare(
        `UPDATE auth_tokens SET used_at = ? WHERE user_id = ? AND purpose = ? AND used_at IS NULL`
      )
      .bind(now, userId, purpose),
    env
      .ARK_TOOLS_DB!.prepare(
        `INSERT INTO auth_tokens (token_hash, user_id, purpose, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?)`
      )
      .bind(await sha256(token), userId, purpose, now + ttlSeconds, now),
  ]);
  return token;
}

async function handleRegister(request: Request, env: Env, cors: Record<string, string>) {
  const body = (await request.json()) as {
    email?: unknown;
    fullName?: unknown;
    tenantName?: unknown;
  } | null;
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const fullName =
    (typeof body?.fullName === 'string' ? body.fullName.trim().slice(0, 120) : '') ||
    email.split('@')[0] ||
    '';
  const tenantName =
    (typeof body?.tenantName === 'string' ? body.tenantName.trim().slice(0, 120) : '') ||
    `Despacho ${fullName}`;

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Ingresa un correo electrónico válido.' }, cors, 400);
  }
  if (await rateLimited(request, env, 'register', email, 5, 3600)) {
    return json({ error: 'Demasiados intentos. Intenta más tarde.' }, cors, 429);
  }
  if (!isEmailServiceConfigured(env)) {
    return json(
      { error: 'El registro aún no está disponible: falta configurar el envío de correo.' },
      cors,
      503
    );
  }

  const db = env.ARK_TOOLS_DB!;
  const existing = await db
    .prepare('SELECT id, email_verified_at FROM users WHERE lower(email) = ? LIMIT 1')
    .bind(email)
    .first<{ id: string; email_verified_at: number | null }>();

  if (existing?.email_verified_at) {
    try {
      const resetToken = await issueActionToken(
        env,
        existing.id,
        'reset_password',
        RESET_TTL_SECONDS
      );
      await sendAlreadyAccountEmail(env, email, resetToken);
    } catch (error) {
      console.error('[Auth register] Already-account email failed', error);
      return json({ error: 'No se pudo enviar el correo. Intenta nuevamente.' }, cors, 503);
    }
    return json({ success: true, message: registerSuccessMessage(email) }, cors, 202);
  }

  let userId: string;
  if (existing) {
    userId = existing.id;
  } else {
    userId = crypto.randomUUID();
    const tenantId = crypto.randomUUID();
    const now = Math.floor(Date.now() / 1000);
    await db.batch([
      db
        .prepare(
          `INSERT INTO users (id, email, full_name, created_at, updated_at)
         VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`
        )
        .bind(userId, email, fullName),
      db
        .prepare(
          'INSERT INTO tenants (id, name, slug, created_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)'
        )
        .bind(tenantId, tenantName, slugify(tenantName)),
      db
        .prepare(
          'INSERT INTO tenant_memberships (user_id, tenant_id, role, created_at) VALUES (?, ?, ?, ?)'
        )
        .bind(userId, tenantId, 'owner', now),
    ]);
  }

  const token = await issueActionToken(env, userId, 'verify_email', VERIFY_TTL_SECONDS);
  try {
    await sendAuthEmail(env, email, 'Verifica tu correo de ARK LEDGER', 'verify', token);
  } catch (error) {
    console.error('[Auth register] Verification email failed', error);
    return json(
      { error: 'No se pudo enviar el correo de verificación. Intenta nuevamente.' },
      cors,
      503
    );
  }
  return json(
    {
      success: true,
      message: registerSuccessMessage(email),
    },
    cors,
    202
  );
}

async function handleLogin(request: Request, env: Env, cors: Record<string, string>) {
  const body = (await request.json()) as { email?: unknown; password?: unknown } | null;
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!email || !password || password.length > 128) {
    return json({ error: 'Correo o contraseña incorrectos.' }, cors, 401);
  }
  if (await rateLimited(request, env, 'login', email, 10, 900)) {
    return json({ error: 'Demasiados intentos. Intenta más tarde.' }, cors, 429);
  }

  const row = await env
    .ARK_TOOLS_DB!.prepare(
      `SELECT id, email, full_name, password_hash, email_verified_at, platform_role
     FROM users WHERE lower(email) = ? LIMIT 1`
    )
    .bind(email)
    .first<{
      id: string;
      email: string;
      full_name: string | null;
      password_hash: string | null;
      email_verified_at: number | null;
      platform_role: 'user' | 'super_admin';
    }>();
  const dummyHash = `pbkdf2_sha256$${PASSWORD_ITERATIONS}$${'00'.repeat(16)}$${'00'.repeat(32)}`;
  const matches = await verifyPassword(password, row?.password_hash || dummyHash);
  if (!row || !matches) {
    return json(
      {
        error:
          'Correo o contraseña incorrectos. Si te registraste y aún no creas tu contraseña, usa «Reenviar confirmación».',
      },
      cors,
      401
    );
  }
  if (!row.email_verified_at) {
    return json({ error: 'Tu correo aún no está confirmado.' }, cors, 403);
  }

  const principal: AuthPrincipal = {
    id: row.id,
    email: row.email,
    fullName: row.full_name || '',
    platformRole: row.platform_role,
  };
  const tenants = await getTenantMemberships(env, principal.id);
  if (tenants.length === 0) {
    return json({ error: 'La cuenta no tiene un despacho activo. Contacta a soporte.' }, cors, 403);
  }
  const session = await createSession(env, principal.id);
  return json(publicSession(principal, tenants), cors, 200, {
    'Set-Cookie': cookieHeader(session.token, env),
    'Cache-Control': 'no-store',
  });
}

async function handleVerifyEmail(request: Request, env: Env, cors: Record<string, string>) {
  const body = (await request.json()) as { token?: unknown; password?: unknown } | null;
  const token = typeof body?.token === 'string' ? body.token : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!/^[0-9a-f]{64}$/.test(token) || !passwordIsValid(password)) {
    return json(
      { error: 'El enlace no es válido o expiró, o la contraseña no cumple los requisitos.' },
      cors,
      400
    );
  }
  const now = Math.floor(Date.now() / 1000);
  const db = env.ARK_TOOLS_DB!;
  const tokenHash = await sha256(token);
  const passwordHash = await hashPassword(password);
  const claimedToken = await db
    .prepare(
      `UPDATE auth_tokens SET used_at = ?
       WHERE token_hash = ? AND purpose = 'verify_email' AND used_at IS NULL AND expires_at > ?
       RETURNING user_id`
    )
    .bind(now, tokenHash, now)
    .first<{ user_id: string }>();
  if (!claimedToken)
    return json({ error: 'El enlace de verificación no es válido o expiró.' }, cors, 400);

  const row = await db
    .prepare(
      `UPDATE users SET password_hash = ?, email_verified_at = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND email_verified_at IS NULL
       RETURNING id, email, full_name, platform_role`
    )
    .bind(passwordHash, now, claimedToken.user_id)
    .first<{
      id: string;
      email: string;
      full_name: string | null;
      platform_role: 'user' | 'super_admin';
    }>();
  if (!row) return json({ error: 'La cuenta asociada no está disponible.' }, cors, 400);
  let tenants = await getTenantMemberships(env, row.id);
  if (tenants.length === 0) {
    const tenantName = `Despacho ${row.full_name || row.email.split('@')[0]}`.slice(0, 120);
    const tenantId = crypto.randomUUID();
    await db.batch([
      db
        .prepare(
          'INSERT INTO tenants (id, name, slug, created_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)'
        )
        .bind(tenantId, tenantName, slugify(tenantName)),
      db
        .prepare(
          'INSERT INTO tenant_memberships (user_id, tenant_id, role, created_at) VALUES (?, ?, ?, ?)'
        )
        .bind(row.id, tenantId, 'owner', now),
    ]);
    tenants = await getTenantMemberships(env, row.id);
    if (tenants.length === 0) {
      return json({ error: 'No se pudo crear el despacho asociado a la cuenta.' }, cors, 500);
    }
  }
  const session = await createSession(env, row.id);
  const principal: AuthPrincipal = {
    id: row.id,
    email: row.email,
    fullName: row.full_name || '',
    platformRole: row.platform_role,
  };
  return json(publicSession(principal, tenants), cors, 200, {
    'Set-Cookie': cookieHeader(session.token, env),
    'Cache-Control': 'no-store',
  });
}

async function handleVerifyEmailStatus(
  request: Request,
  env: Env,
  cors: Record<string, string>
): Promise<Response> {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  if (await rateLimit(env, 'verify-status:ip', ip, 30, 3600)) {
    return json({ error: 'Demasiados intentos. Intenta más tarde.' }, cors, 429);
  }
  const body = (await request.json()) as { token?: unknown } | null;
  const token = typeof body?.token === 'string' ? body.token : '';
  if (!/^[0-9a-f]{64}$/.test(token)) {
    return json({ status: 'invalid' }, cors, 200);
  }
  const now = Math.floor(Date.now() / 1000);
  const db = env.ARK_TOOLS_DB!;
  const tokenHash = await sha256(token);
  const tokenRow = await db
    .prepare(
      `SELECT user_id, used_at, expires_at FROM auth_tokens WHERE token_hash = ? AND purpose = 'verify_email' LIMIT 1`
    )
    .bind(tokenHash)
    .first<{ user_id: string; used_at: number | null; expires_at: number }>();
  if (!tokenRow) return json({ status: 'invalid' }, cors, 200);
  if (tokenRow.used_at !== null) return json({ status: 'used' }, cors, 200);
  if (tokenRow.expires_at <= now) return json({ status: 'expired' }, cors, 200);
  const user = await db
    .prepare(`SELECT email, email_verified_at FROM users WHERE id = ? LIMIT 1`)
    .bind(tokenRow.user_id)
    .first<{ email: string; email_verified_at: number | null }>();
  if (!user) return json({ status: 'invalid' }, cors, 200);
  if (user.email_verified_at !== null) return json({ status: 'already_verified' }, cors, 200);
  return json({ status: 'valid', email: maskEmail(user.email) }, cors, 200);
}

async function handleRequestPasswordReset(
  request: Request,
  env: Env,
  cors: Record<string, string>
) {
  const body = (await request.json()) as { email?: unknown } | null;
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Ingresa un correo electrónico válido.' }, cors, 400);
  }
  if (await rateLimited(request, env, 'reset', email, 3, 3600)) {
    return json({ error: 'Demasiados intentos. Intenta más tarde.' }, cors, 429);
  }
  if (!isEmailServiceConfigured(env)) {
    return json(
      { error: 'La recuperación aún no está disponible: falta configurar el envío de correo.' },
      cors,
      503
    );
  }
  const user = await env
    .ARK_TOOLS_DB!.prepare('SELECT id, email_verified_at FROM users WHERE lower(email) = ? LIMIT 1')
    .bind(email)
    .first<{ id: string; email_verified_at: number | null }>();
  if (user) {
    const token = await issueActionToken(
      env,
      user.id,
      user.email_verified_at ? 'reset_password' : 'verify_email',
      user.email_verified_at ? RESET_TTL_SECONDS : VERIFY_TTL_SECONDS
    );
    try {
      await sendAuthEmail(
        env,
        email,
        user.email_verified_at
          ? 'Restablece tu contraseña de ARK LEDGER'
          : 'Crea tu contraseña de ARK LEDGER',
        user.email_verified_at ? 'reset' : 'verify',
        token
      );
    } catch (error) {
      console.error('[Auth reset] Reset email failed', error);
      return json({ error: 'No se pudo enviar el correo. Intenta nuevamente.' }, cors, 503);
    }
  }
  return json(
    {
      success: true,
      message:
        'Si hay una cuenta con ese correo, te enviamos un enlace para crear o restablecer tu contraseña.',
    },
    cors,
    202
  );
}

async function handleResendVerification(
  request: Request,
  env: Env,
  cors: Record<string, string>
): Promise<Response> {
  const body = (await request.json()) as { email?: unknown } | null;
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Ingresa un correo electrónico válido.' }, cors, 400);
  }
  if (await rateLimited(request, env, 'resend-verify', email, 3, 3600)) {
    return json({ error: 'Demasiados intentos. Intenta más tarde.' }, cors, 429);
  }
  if (!isEmailServiceConfigured(env)) {
    return json(
      { error: 'El reenvío aún no está disponible: falta configurar el envío de correo.' },
      cors,
      503
    );
  }
  const user = await env
    .ARK_TOOLS_DB!.prepare('SELECT id, email_verified_at FROM users WHERE lower(email) = ? LIMIT 1')
    .bind(email)
    .first<{ id: string; email_verified_at: number | null }>();
  if (user && !user.email_verified_at) {
    const token = await issueActionToken(env, user.id, 'verify_email', VERIFY_TTL_SECONDS);
    try {
      await sendAuthEmail(env, email, 'Verifica tu correo de ARK LEDGER', 'verify', token);
    } catch (error) {
      console.error('[Auth resend] Verification email failed', error);
      return json({ error: 'No se pudo enviar el correo. Intenta nuevamente.' }, cors, 503);
    }
  }
  return json(
    {
      success: true,
      message:
        'Si hay una cuenta pendiente de confirmar con ese correo, te enviamos un enlace nuevo.',
    },
    cors,
    202
  );
}

async function handleResetPassword(request: Request, env: Env, cors: Record<string, string>) {
  const body = (await request.json()) as { token?: unknown; password?: unknown } | null;
  const token = typeof body?.token === 'string' ? body.token : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!/^[0-9a-f]{64}$/.test(token)) {
    return json({ error: 'El enlace de recuperación no es válido o expiró.' }, cors, 400);
  }
  if (!passwordIsValid(password)) {
    return json({ error: 'La contraseña debe tener entre 12 y 128 caracteres.' }, cors, 400);
  }
  const db = env.ARK_TOOLS_DB!;
  const tokenHash = await sha256(token);
  const now = Math.floor(Date.now() / 1000);
  const passwordHash = await hashPassword(password);
  const claimedToken = await db
    .prepare(
      `UPDATE auth_tokens SET used_at = ?
       WHERE token_hash = ? AND purpose = 'reset_password' AND used_at IS NULL AND expires_at > ?
       RETURNING user_id`
    )
    .bind(now, tokenHash, now)
    .first<{ user_id: string }>();
  if (!claimedToken)
    return json({ error: 'El enlace de recuperación no es válido o expiró.' }, cors, 400);
  await db.batch([
    db
      .prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .bind(passwordHash, claimedToken.user_id),
    db
      .prepare('UPDATE auth_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')
      .bind(now, claimedToken.user_id),
  ]);
  return json(
    { success: true, message: 'Contraseña actualizada. Ya puedes iniciar sesión.' },
    cors
  );
}

export async function authenticateRequest(
  request: Request,
  env: Env
): Promise<AuthPrincipal | null> {
  if (hasStayPuftHeader(request)) {
    const check = verifyStayPuftKey(request, env);
    if (!check.authorized) return null;
    return {
      id: STAYPUFT_OPERATOR_ID,
      email: 'staypuft@arksystems.internal',
      fullName: 'StayPuft Operator',
      platformRole: 'super_admin',
    };
  }
  if (!env.ARK_TOOLS_DB) return null;
  const token = getCookie(request, SESSION_COOKIE);
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  const now = Math.floor(Date.now() / 1000);
  const row = await env.ARK_TOOLS_DB.prepare(
    `SELECT u.id, u.email, COALESCE(u.full_name, '') AS fullName,
            u.platform_role AS platformRole
     FROM auth_sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ?
       AND u.email_verified_at IS NOT NULL LIMIT 1`
  )
    .bind(await sha256(token), now)
    .first<AuthPrincipal>();
  return row || null;
}

export async function requireTenantMembership(
  env: Env,
  principal: AuthPrincipal,
  tenantId: string
): Promise<TenantMembership | null> {
  if (principal.id === STAYPUFT_OPERATOR_ID && principal.platformRole === 'super_admin') {
    if (tenantId === 'ark' || tenantId === 'canaco_merida' || tenantId === DEMO_TENANT_ID) {
      return {
        id: tenantId,
        name: tenantId,
        slug: tenantId,
        role: 'owner',
      };
    }
    if (!env.ARK_TOOLS_DB) return null;
    const tRow = await env.ARK_TOOLS_DB.prepare(
      `SELECT id, name, COALESCE(slug, '') AS slug FROM tenants WHERE id = ? LIMIT 1`
    )
      .bind(tenantId)
      .first<{ id: string; name: string; slug: string }>();
    return tRow ? { ...tRow, role: 'owner' } : null;
  }
  if (!env.ARK_TOOLS_DB) return null;
  return env.ARK_TOOLS_DB.prepare(
    `SELECT t.id, t.name, COALESCE(t.slug, '') AS slug, m.role
     FROM tenant_memberships m JOIN tenants t ON t.id = m.tenant_id
     WHERE m.user_id = ? AND m.tenant_id = ? LIMIT 1`
  )
    .bind(principal.id, tenantId)
    .first<TenantMembership>();
}

export async function handleAuthApiRequest(
  request: Request,
  env: Env,
  cors: Record<string, string>,
  principal: AuthPrincipal | null
): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname;
  if (!path.startsWith('/api/auth/')) return null;
  if (path === '/api/auth/sync') {
    return json(
      { error: 'Este endpoint fue deshabilitado; usa la autenticación segura.' },
      cors,
      410
    );
  }
  if (!env.ARK_TOOLS_DB) return json({ error: 'Base de datos no disponible.' }, cors, 503);

  try {
    if (path === '/api/auth/register' && request.method === 'POST') {
      return await handleRegister(request, env, cors);
    }
    if (path === '/api/auth/login' && request.method === 'POST') {
      return await handleLogin(request, env, cors);
    }
    if (path === '/api/auth/verify-email' && request.method === 'POST') {
      return await handleVerifyEmail(request, env, cors);
    }
    if (path === '/api/auth/verify-email/status' && request.method === 'POST') {
      return await handleVerifyEmailStatus(request, env, cors);
    }
    if (path === '/api/auth/resend-verification' && request.method === 'POST') {
      return await handleResendVerification(request, env, cors);
    }
    if (path === '/api/auth/request-password-reset' && request.method === 'POST') {
      return await handleRequestPasswordReset(request, env, cors);
    }
    if (path === '/api/auth/reset-password' && request.method === 'POST') {
      return await handleResetPassword(request, env, cors);
    }
    if (path === '/api/auth/session' && request.method === 'GET') {
      if (!principal) {
        return json({ error: 'No hay sesión activa.' }, cors, 401, { 'Cache-Control': 'no-store' });
      }
      return json(
        publicSession(principal, await getTenantMemberships(env, principal.id)),
        cors,
        200,
        { 'Cache-Control': 'no-store' }
      );
    }
    if (path === '/api/auth/logout' && request.method === 'POST') {
      const token = getCookie(request, SESSION_COOKIE);
      if (token && /^[0-9a-f]{64}$/.test(token)) {
        await env.ARK_TOOLS_DB.prepare(
          'UPDATE auth_sessions SET revoked_at = ? WHERE token_hash = ?'
        )
          .bind(Math.floor(Date.now() / 1000), await sha256(token))
          .run();
      }
      return json({ success: true }, cors, 200, {
        'Set-Cookie': clearCookieHeader(env),
        'Cache-Control': 'no-store',
      });
    }
    if (path === '/api/auth/tenants' && request.method === 'POST') {
      if (!principal) return json({ error: 'No hay sesión activa.' }, cors, 401);
      if (await rateLimit(env, 'tenants:create', principal.id, 5, 3600)) {
        return json(
          { error: 'Demasiados intentos de creación de despacho. Intenta más tarde.' },
          cors,
          429
        );
      }
      if (principal.platformRole !== 'super_admin') {
        const existingTenants = await getTenantMemberships(env, principal.id);
        if (existingTenants.length >= 5) {
          return json(
            {
              error:
                'Has alcanzado el límite máximo de 5 despachos por cuenta. Contacta a soporte para ampliar tu límite.',
            },
            cors,
            403
          );
        }
      }
      const body = (await request.json()) as { name?: string };
      const name = body.name?.trim().slice(0, 120) || '';
      if (!name) return json({ error: 'El nombre del despacho es obligatorio.' }, cors, 400);
      const tenant: TenantMembership = {
        id: crypto.randomUUID(),
        name,
        slug: slugify(name),
        role: 'owner',
      };
      const now = Math.floor(Date.now() / 1000);
      await env.ARK_TOOLS_DB.batch([
        env.ARK_TOOLS_DB.prepare(
          'INSERT INTO tenants (id, name, slug, created_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)'
        ).bind(tenant.id, tenant.name, tenant.slug),
        env.ARK_TOOLS_DB.prepare(
          'INSERT INTO tenant_memberships (user_id, tenant_id, role, created_at) VALUES (?, ?, ?, ?)'
        ).bind(principal.id, tenant.id, 'owner', now),
      ]);
      return json({ success: true, tenant }, cors, 201);
    }
    return json({ error: 'Ruta de autenticación no encontrada.' }, cors, 404);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return json({ error: 'El cuerpo de la solicitud no es JSON válido.' }, cors, 400);
    }
    const message = error instanceof Error ? error.message : String(error);
    console.error('[Auth API] Request failed', message, error);
    return json(
      { error: `No se pudo completar la solicitud de autenticación: ${message}` },
      cors,
      500
    );
  }
}
