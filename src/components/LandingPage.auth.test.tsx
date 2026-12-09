import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LandingPage } from './LandingPage';

// Todos los mocks se declaran antes de cualquier vi.mock para evitar problemas de izado (TDZ).
const mockSignIn = vi.fn();
const mockVerifyEmail = vi.fn();
const mockRegister = vi.fn();
const mockRequestPasswordReset = vi.fn();
const mockResetPassword = vi.fn();
const mockSignOut = vi.fn();
const mockVerifyEmailStatus = vi.fn();
const mockResendVerification = vi.fn();

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    isSignedIn: false,
    user: null,
    register: mockRegister,
    signIn: mockSignIn,
    verifyEmail: mockVerifyEmail,
    requestPasswordReset: mockRequestPasswordReset,
    resetPassword: mockResetPassword,
    signOut: mockSignOut,
  }),
}));

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    auth: {
      verifyEmailStatus: mockVerifyEmailStatus,
      resendVerification: mockResendVerification,
      verifyEmail: vi.fn(),
      requestPasswordReset: vi.fn(),
      resetPassword: vi.fn(),
      register: vi.fn(),
      signIn: vi.fn(),
    },
  },
}));

import { apiClient } from '@/lib/apiClient';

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
});
