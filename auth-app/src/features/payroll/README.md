# Payroll Management System

## Role-Based Access Control

### 👑 Admin
- Add employees
- View payroll
- Approve payroll
- Trigger transfer

### 🧑‍💼 HR
- Add employees
- Generate payroll

### ✔️ Approver/Manager
- Only approve payroll

## Folder Structure

```
features/payroll/
├── components/          # Payroll-specific components
│   ├── admin/          # Admin-only components
│   ├── hr/             # HR-only components
│   ├── approver/       # Approver-only components
│   └── shared/         # Shared payroll components
├── hooks/              # Custom hooks for payroll operations
├── services/           # API services
├── store/              # State management
├── utils/              # Utility functions
└── validation/         # Validation schemas

features/employees/
├── components/         # Employee management components
├── hooks/             # Employee-related hooks
├── services/          # Employee API services
└── validation/        # Employee validation schemas

features/rbac/          # Role-Based Access Control
├── components/        # RBAC components (ProtectedRoute, RoleGuard)
├── hooks/            # useRole, usePermissions
├── constants/        # Role definitions and permissions
└── utils/            # Permission checking utilities
```
