import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LandingPage, PENDING_AUTH_KEY } from './LandingPage';

const mocks = vi.hoisted(() => ({
  register: vi.fn(),
  signIn: vi.fn(),
  verifyEmail: vi.fn(),
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
  signOut: vi.fn(),
  verifyEmailStatus: vi.fn(),
  resendVerification: vi.fn(),
}));

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    isSignedIn: false,
    user: null,
    register: mocks.register,
    signIn: mocks.signIn,
    verifyEmail: mocks.verifyEmail,
    requestPasswordReset: mocks.requestPasswordReset,
    resetPassword: mocks.resetPassword,
    signOut: mocks.signOut,
  }),
}));

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    auth: {
      verifyEmailStatus: mocks.verifyEmailStatus,
      resendVerification: mocks.resendVerification,
      verifyEmail: vi.fn(),
      requestPasswordReset: vi.fn(),
      resetPassword: vi.fn(),
      register: vi.fn(),
      signIn: vi.fn(),
    },
  },
}));

const mockVerifyEmailStatus = mocks.verifyEmailStatus;

function setUrl(path: string) {
  window.history.replaceState({}, '', path);
}

function clearSession() {
  sessionStorage.clear();
  vi.clearAllMocks();
}

describe('LandingPage — enlace de confirmación', () => {
  beforeEach(() => {
    clearSession();
    (mockVerifyEmailStatus as any).mockResolvedValue({
      status: 'valid',
      email: 'k***@muse.ai',
    });
  });

  it('con /?auth=verify&token= y estado valid muestra "Verificar Correo" y campo de contraseña', async () => {
    setUrl('/?auth=verify&token=' + 'b'.repeat(64));
    render(<LandingPage />);

    await waitFor(() => {
      expect(screen.getByText('Verificar Correo')).toBeInTheDocument();
      expect(screen.getByLabelText(/Crea una Contraseña \*/)).toBeInTheDocument();
      expect(mockVerifyEmailStatus).toHaveBeenCalledWith('b'.repeat(64));
    });
  });

  it('con /verify-email?token= y estado valid hace lo mismo', async () => {
    setUrl('/verify-email?token=' + 'c'.repeat(64));
    render(<LandingPage />);

    await waitFor(() => {
      expect(screen.getByText('Verificar Correo')).toBeInTheDocument();
      expect(screen.getByLabelText(/Crea una Contraseña \*/)).toBeInTheDocument();
    });
  });

  it('tras cerrar el modal y volver a montar, el modal reaparece con el mismo token (sessionStorage)', async () => {
    setUrl('/?auth=verify&token=' + 'd'.repeat(64));
    render(<LandingPage />);
    await waitFor(() => {
      expect(screen.getByText('Verificar Correo')).toBeInTheDocument();
    });

    const close = screen.getByTitle(/cerrar/i) ?? screen.getByText(/✕/);
    fireEvent.click(close);
    await waitFor(() => {
      expect(screen.queryByText('Verificar Correo')).not.toBeInTheDocument();
    });

    // Volver a montar en la misma pestaña: sessionStorage persiste
    render(<LandingPage />);
    await waitFor(() => {
      expect(screen.getByText('Verificar Correo')).toBeInTheDocument();
      expect(screen.getByLabelText(/Crea una Contraseña \*/)).toBeInTheDocument();
    });
  });

  it('con estado expired muestra el motivo y botón de reenvío, sin campo de contraseña', async () => {
    (mockVerifyEmailStatus as any).mockResolvedValueOnce({
      status: 'expired',
      email: 'k***@muse.ai',
    });
    setUrl('/?auth=verify&token=' + 'e'.repeat(64));
    render(<LandingPage />);

    await waitFor(() => {
      expect(screen.getByText(/El enlace venció/)).toBeInTheDocument();
      expect(screen.getByText(/Reenviar correo de confirmación/)).toBeInTheDocument();
    });
    expect(screen.queryByLabelText(/Crea una Contraseña \*/)).not.toBeInTheDocument();
  });

  it('con estado used muestra el motivo y botón de reenvío, sin campo de contraseña', async () => {
    (mockVerifyEmailStatus as any).mockResolvedValueOnce({ status: 'used', email: 'k***@muse.ai' });
    setUrl('/?auth=verify&token=' + 'f'.repeat(64));
    render(<LandingPage />);

    await waitFor(() => {
      expect(screen.getByText(/ya se usó/)).toBeInTheDocument();
      expect(screen.getByText(/Reenviar correo de confirmación/)).toBeInTheDocument();
    });
    expect(screen.queryByLabelText(/Crea una Contraseña \*/)).not.toBeInTheDocument();
  });

  it('con estado already_verified, "Entrar" deja el modal abierto en modo login y borra la acción pendiente', async () => {
    (mockVerifyEmailStatus as any).mockResolvedValueOnce({
      status: 'already_verified',
      email: 'k***@muse.ai',
    });
    setUrl('/?auth=verify&token=' + '7'.repeat(64));
    render(<LandingPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /ENTRAR AL SISTEMA/ })).toBeInTheDocument();
      expect(sessionStorage.getItem(PENDING_AUTH_KEY)).toBeNull();
    });
  });

  it('con sessionStorage corrupto se monta sin lanzar error y sin modal', async () => {
    sessionStorage.setItem(PENDING_AUTH_KEY, '{roto');
    setUrl('/');
    expect(() => render(<LandingPage />)).not.toThrow();

    expect(screen.getByText(/Suite fiscal y laboral para despachos en México/)).toBeInTheDocument();
    expect(screen.queryByText('Verificar Correo')).not.toBeInTheDocument();
    expect(screen.queryByText('Crear Nueva Contraseña')).not.toBeInTheDocument();
  });
});

describe('LandingPage — enlace de restablecimiento', () => {
  const resetToken = '9'.repeat(64);

  beforeEach(() => {
    clearSession();
    mocks.verifyEmailStatus.mockResolvedValue({ status: 'valid', email: 'k***@muse.ai' });
    mocks.resetPassword.mockResolvedValue('Tu contraseña se actualizó correctamente.');
  });

  async function renderReset(url: string) {
    setUrl(url);
    render(<LandingPage />);
    await waitFor(() => {
      expect(screen.getByText('Crear Nueva Contraseña')).toBeInTheDocument();
      expect(screen.getByLabelText(/Nueva Contraseña \*/)).toBeInTheDocument();
    });
  }

  async function submitNewPassword(password = 'una-clave-larga-123') {
    fireEvent.change(screen.getByLabelText(/Nueva Contraseña \*/), {
      target: { value: password },
    });
    fireEvent.click(screen.getByRole('button', { name: /ACTUALIZAR CONTRASEÑA/ }));
  }

  it('con /?auth=reset&token= entrega ESE token a resetPassword y no consulta verifyEmailStatus', async () => {
    await renderReset('/?auth=reset&token=' + resetToken);
    await submitNewPassword();

    await waitFor(() => {
      expect(mocks.resetPassword).toHaveBeenCalledWith(resetToken, 'una-clave-larga-123');
    });
    expect(mocks.verifyEmailStatus).not.toHaveBeenCalled();
  });

  it('con /reset-password?token= entrega ESE token a resetPassword y no consulta verifyEmailStatus', async () => {
    await renderReset('/reset-password?token=' + resetToken);
    await submitNewPassword();

    await waitFor(() => {
      expect(mocks.resetPassword).toHaveBeenCalledWith(resetToken, 'una-clave-larga-123');
    });
    expect(mocks.verifyEmailStatus).not.toHaveBeenCalled();
  });

  it('tras un reset exitoso borra ark.auth.pending-action.v1 de sessionStorage', async () => {
    await renderReset('/?auth=reset&token=' + resetToken);
    await submitNewPassword();

    await waitFor(() => {
      expect(mocks.resetPassword).toHaveBeenCalledWith(resetToken, 'una-clave-larga-123');
      expect(sessionStorage.getItem(PENDING_AUTH_KEY)).toBeNull();
    });
  });

  it('si resetPassword responde enlace no válido borra la acción pendiente y ofrece volver a recuperar', async () => {
    mocks.resetPassword.mockRejectedValueOnce(
      new Error('El enlace de recuperación no es válido o expiró.')
    );
    await renderReset('/?auth=reset&token=' + resetToken);
    await submitNewPassword();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: '¿Olvidaste tu contraseña?' })).toBeInTheDocument();
      expect(sessionStorage.getItem(PENDING_AUTH_KEY)).toBeNull();
    });
  });
});

describe('LandingPage — login con correo sin confirmar', () => {
  beforeEach(() => {
    clearSession();
  });

  it('login 403 muestra "Reenviar confirmación" que llama resendVerification con el correo escrito', async () => {
    mocks.signIn.mockRejectedValueOnce(
      Object.assign(new Error('Tu correo aún no está confirmado.'), { status: 403 })
    );
    mocks.resendVerification.mockResolvedValueOnce({
      message: 'Te enviamos un nuevo correo de confirmación.',
    });
    setUrl('/');
    render(<LandingPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Sesión' }));
    fireEvent.change(screen.getByPlaceholderText('ejemplo@despacho.com'), {
      target: { value: 'pendiente@despacho.mx' },
    });
    fireEvent.change(screen.getByLabelText(/Contraseña \*/), {
      target: { value: 'una-clave-larga-123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /ENTRAR AL SISTEMA/ }));

    await waitFor(() => {
      expect(screen.getByText('Tu correo aún no está confirmado.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Reenviar confirmación' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Reenviar confirmación' }));

    await waitFor(() => {
      expect(mocks.resendVerification).toHaveBeenCalledWith('pendiente@despacho.mx');
    });
  });
});
describe('LandingPage — reenvío visible (v70)', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    mocks.verifyEmailStatus.mockResolvedValue({ status: 'valid', email: 'k***@muse.ai' });
  });

  it('modo resend exitoso muestra bloque role=status y oculta formulario', async () => {
    mocks.resendVerification.mockResolvedValueOnce({
      message: 'Te enviamos un nuevo correo de confirmación.',
    });
    window.history.replaceState({}, '', '/');
    render(<LandingPage />);
    fireEvent.click(screen.getByRole('button', { name: /Iniciar Ses/ }));
    fireEvent.change(screen.getByPlaceholderText('ejemplo@despacho.com'), {
      target: { value: 'pendiente@despacho.mx' },
    });
    fireEvent.click(screen.getByRole('button', { name: /No confirmaste tu correo/ }));
    fireEvent.click(screen.getByRole('button', { name: /REENVIAR CONFIRMACIÓN/ }));
    await waitFor(() => {
      const status = screen.getByRole('status');
      expect(status).toHaveTextContent('Listo');
      expect(status).toHaveTextContent('Te enviamos un nuevo correo de confirmación.');
      expect(status).toHaveTextContent('pendiente@despacho.mx');
      expect(status).toHaveTextContent(
        'Revisa tu bandeja y la carpeta de spam. Si pides otro, el anterior deja de servir.'
      );
    });
    expect(screen.getByRole('button', { name: 'Volver a entrar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reenviar en 60s/ })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /REENVIAR CONFIRMACIÓN/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reenviar en 60s/ }));
    expect(mocks.resendVerification).toHaveBeenCalledTimes(1);
  });

  it('rechazo 429 muestra error y mantiene formulario', async () => {
    mocks.resendVerification.mockRejectedValueOnce(new Error('Too many'));
    window.history.replaceState({}, '', '/');
    render(<LandingPage />);
    fireEvent.click(screen.getByRole('button', { name: /Iniciar Ses/ }));
    fireEvent.change(screen.getByPlaceholderText('ejemplo@despacho.com'), {
      target: { value: 'pendiente@despacho.mx' },
    });
    fireEvent.click(screen.getByRole('button', { name: /No confirmaste tu correo/ }));
    fireEvent.click(screen.getByRole('button', { name: /REENVIAR CONFIRMACIÓN/ }));
    await waitFor(() => {
      expect(screen.getByText('Too many')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /REENVIAR CONFIRMACIÓN/ })).toBeInTheDocument();
  });

  it('reenvío desde bloque vencido muestra bloque status', async () => {
    mocks.verifyEmailStatus.mockResolvedValueOnce({ status: 'expired', email: 'k***@muse.ai' });
    mocks.resendVerification.mockResolvedValueOnce({
      message: 'Te enviamos un nuevo correo de confirmación.',
    });
    window.history.replaceState({}, '', '/?auth=verify&token=' + 'e'.repeat(64));
    render(<LandingPage />);
    await waitFor(() => {
      expect(screen.getByText(/El enlace venci/)).toBeInTheDocument();
    });
    fireEvent.change(screen.getByLabelText(/Correo electr/i), {
      target: { value: 'pendiente@despacho.mx' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Reenviar correo de confirmaci/ }));
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Listo');
    });
  });

  it('reenvío desde login 403 muestra bloque status', async () => {
    mocks.signIn.mockRejectedValueOnce(
      Object.assign(new Error('Tu correo aún no está confirmado.'), { status: 403 })
    );
    mocks.resendVerification.mockResolvedValueOnce({
      message: 'Te enviamos un nuevo correo de confirmación.',
    });
    window.history.replaceState({}, '', '/');
    render(<LandingPage />);
    fireEvent.click(screen.getByRole('button', { name: /Iniciar Ses/ }));
    fireEvent.change(screen.getByPlaceholderText('ejemplo@despacho.com'), {
      target: { value: 'pendiente@despacho.mx' },
    });
    fireEvent.change(screen.getByLabelText(/Contrase/), {
      target: { value: 'una-clave-larga-123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /ENTRAR AL SISTEMA/ }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Reenviar confirmación' })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reenviar confirmación' }));
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Listo');
    });
  });
});
