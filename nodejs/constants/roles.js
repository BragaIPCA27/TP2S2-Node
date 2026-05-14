/**
 * Centralized User Roles for the application.
 */
export const ROLES = {
  GESTOR: 'GESTOR',
  FUNCIONARIO: 'FUNCIONARIO',
  ALUNO: 'ALUNO'
};

/**
 * Maps legacy role names to the unified ROLES.
 * Used for backward compatibility and normalization.
 */
export const NORMALIZE_ROLE = (role) => {
  if (!role) return ROLES.ALUNO;
  const normalized = String(role).toUpperCase().trim();
  
  if (normalized === 'ADMIN' || normalized === 'ADMINISTRADOR') {
    return ROLES.GESTOR;
  }
  
  return normalized;
};
