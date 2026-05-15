// Role definitions
export const ROLES = {
  ADMIN: 'admin',
  HR: 'hr',
  APPROVER: 'approver',
};

// Permission definitions
export const PERMISSIONS = {
  // Employee permissions
  ADD_EMPLOYEE: 'add_employee',
  VIEW_EMPLOYEE: 'view_employee',
  EDIT_EMPLOYEE: 'edit_employee',
  DELETE_EMPLOYEE: 'delete_employee',
  
  // Payroll permissions
  GENERATE_PAYROLL: 'generate_payroll',
  VIEW_PAYROLL: 'view_payroll',
  APPROVE_PAYROLL: 'approve_payroll',
  TRIGGER_TRANSFER: 'trigger_transfer',
};

// Role-Permission mapping
export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: [
    PERMISSIONS.ADD_EMPLOYEE,
    PERMISSIONS.VIEW_EMPLOYEE,
    PERMISSIONS.EDIT_EMPLOYEE,
    PERMISSIONS.DELETE_EMPLOYEE,
    PERMISSIONS.VIEW_PAYROLL,
    PERMISSIONS.APPROVE_PAYROLL,
    PERMISSIONS.TRIGGER_TRANSFER,
  ],
  [ROLES.HR]: [
    PERMISSIONS.ADD_EMPLOYEE,
    PERMISSIONS.VIEW_EMPLOYEE,
    PERMISSIONS.EDIT_EMPLOYEE,
    PERMISSIONS.GENERATE_PAYROLL,
    PERMISSIONS.VIEW_PAYROLL,
  ],
  [ROLES.APPROVER]: [
    PERMISSIONS.VIEW_PAYROLL,
    PERMISSIONS.APPROVE_PAYROLL,
  ],
};
