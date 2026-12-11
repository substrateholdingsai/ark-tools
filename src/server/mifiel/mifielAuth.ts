export interface FirmaApiAuthInput {
  appId: string;
  secret: string;
  method: string;
  contentType: string;
  path: string;
  date: string;
}

export async function firmarApiAuth(input: FirmaApiAuthInput): Promise<string> {
  const { appId, secret, method, contentType, path, date } = input;
  const canonica = [method, contentType, '', path, date].join(',');
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const firma = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(canonica));
  const bytes = new Uint8Array(firma);
  const base64 = btoa(String.fromCharCode(...bytes));
  return `APIAuth ${appId}:${base64}`;
}
