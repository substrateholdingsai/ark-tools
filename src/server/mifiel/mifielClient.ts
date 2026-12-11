import { firmarApiAuth } from './mifielAuth';

export class MifielError extends Error {
  readonly name = 'MifielError';
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export interface MifielFirmante {
  nombre: string;
  email: string;
  tax_id: string;
}

export interface MifielCrearDocumento {
  original_hash: string;
  name: string;
  signatories: MifielFirmante[];
  callback_url: string;
}

export interface MifielSignature {
  email: string;
  signed: boolean;
  signed_at: string | null;
  tax_id: string | null;
}

export interface MifielDocument {
  id: string;
  original_hash: string;
  signed: boolean;
  signed_by_all: boolean;
  signed_at: string | null;
  status: string;
  signatures: MifielSignature[];
}

const TIEMPO_ESPERA_MS = 15_000;

export class MifielClient {
  constructor(
    private readonly baseUrl: string,
    private readonly appId: string,
    private readonly secret: string
  ) {}

  private async authHeaders(method: string, contentType: string, path: string): Promise<Headers> {
    const date = new Date().toUTCString();
    const authorization = await firmarApiAuth({
      appId: this.appId,
      secret: this.secret,
      method,
      contentType,
      path,
      date,
    });
    const headers = new Headers();
    headers.set('Authorization', authorization);
    headers.set('Date', date);
    headers.set('Content-Type', contentType);
    headers.set('Content-MD5', '');
    return headers;
  }

  private async request<T>(url: string, method: string, body?: unknown): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIEMPO_ESPERA_MS);
    try {
      const esGet = method === 'GET';
      const headers = await this.authHeaders(
        method,
        esGet ? 'application/json' : 'application/json',
        new URL(url).pathname
      );
      if (!esGet) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(url, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new MifielError(`Mifiel respondi\u00f3 ${res.status}: ${res.statusText}`, res.status);
      }
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('xml')) {
        return (await res.text()) as unknown as T;
      }
      if (contentType.includes('octet-stream') || contentType.includes('pdf')) {
        return (await res.arrayBuffer()) as unknown as T;
      }
      return (await res.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }

  async crearDocumentoPorHuella(input: MifielCrearDocumento): Promise<MifielDocument> {
    return this.request<MifielDocument>(`${this.baseUrl}/documents`, 'POST', input);
  }

  async obtenerDocumento(documentId: string): Promise<MifielDocument> {
    return this.request<MifielDocument>(
      `${this.baseUrl}/documents/${encodeURIComponent(documentId)}`,
      'GET'
    );
  }

  async descargarXml(documentId: string): Promise<string> {
    return this.request<string>(
      `${this.baseUrl}/documents/${encodeURIComponent(documentId)}/xml`,
      'GET'
    );
  }

  async descargarFirmado(
    documentId: string
  ): Promise<{ buffer: ArrayBuffer; status: number; contentType: string }> {
    const url = `${this.baseUrl}/documents/${encodeURIComponent(documentId)}/file_signed`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIEMPO_ESPERA_MS);
    try {
      const headers = await this.authHeaders(
        'GET',
        'application/json',
        `/documents/${encodeURIComponent(documentId)}/file_signed`
      );
      const res = await fetch(url, { method: 'GET', headers, signal: controller.signal });
      if (!res.ok) {
        throw new MifielError(`Mifiel respondi\u00f3 ${res.status}`, res.status);
      }
      const buffer = await res.arrayBuffer();
      return {
        buffer,
        status: res.status,
        contentType: res.headers.get('content-type') || 'application/octet-stream',
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
