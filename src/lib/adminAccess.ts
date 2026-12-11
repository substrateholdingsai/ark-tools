export interface AdminAccessParams {
  platformRole?: string;
  email?: string | null;
  canManageDelegaciones?: boolean;
}

export function canOpenAdmin(params: AdminAccessParams): boolean {
  const { platformRole, email, canManageDelegaciones } = params;
  return (
    platformRole === 'super_admin' ||
    email?.toLowerCase() === 'horus.i2d@gmail.com' ||
    canManageDelegaciones === true
  );
}
