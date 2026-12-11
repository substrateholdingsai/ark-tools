import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { firmarApiAuth } from './mifielAuth';

describe('mifielAuth — APIAuth HMAC-SHA1 (referencia Mifiel)', () => {
  const APP_ID = 'test-app';
  const SECRET = 'test-secret';
  const FECHA = 'Thu, 11 Dec 2026 04:00:00 GMT';
  const PATH = '/api/v1/documents/abc';

  it('header APIAuth con base64(HMAC-SHA1) sobre la canónica exacta', async () => {
    const canonica = 'GET,application/json,,' + PATH + ',' + FECHA;
    const esperado = `APIAuth ${APP_ID}:${createHmac('sha1', SECRET).update(canonica).digest('base64')}`;
    const header = await firmarApiAuth({
      appId: APP_ID,
      secret: SECRET,
      method: 'GET',
      contentType: 'application/json',
      path: PATH,
      date: FECHA,
    });
    expect(header).toBe(esperado);
    expect(header.startsWith(`APIAuth ${APP_ID}:`)).toBe(true);
  });
});
