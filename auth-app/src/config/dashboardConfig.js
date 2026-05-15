/**
 * Dashboard Configuration
 * Role-specific navigation, KPI definitions, and section mappings
 */

export const dashboardConfig = {
  manager: {
    avatar: 'MG',
    title: 'Manager dashboard',
    roleLabel: 'manager access',
    navigation: [
      {
        section: 'Main',
        items: [
          { id: 'dashboard', label: 'Dashboard', icon: 'ti-layout-dashboard' },
          { id: 'approvals', label: 'Approvals', icon: 'ti-clipboard-check' },
          { id: 'all-sales', label: 'All sales', icon: 'ti-receipt' }
        ]
      },
      {
        section: 'Inventory',
        items: [
          { id: 'products', label: 'Products', icon: 'ti-box' },
          { id: 'stock-movements', label: 'Stock movements', icon: 'ti-arrows-up-down' }
        ]
      },
      {
        section: 'Reports',
        items: [
          { id: 'analytics', label: 'Analytics', icon: 'ti-chart-line' },
          { id: 'export-reports', label: 'Export reports', icon: 'ti-file-export' }
        ]
      },
      {
        section: '',
        items: [
          { id: 'team-activity', label: 'Team activity', icon: 'ti-users' }
        ]
      }
    ],
    hasApprovals: true,
    hasPendingSales: true,
    hasTeamActivity: true,
    hasAnalytics: true,
    hasExportReports: true
  },
  sales_officer: {
    avatar: 'SO',
    title: 'Sales officer dashboard',
    roleLabel: 'Sales Officer',
    navigation: [
      {
        section: 'Main',
        items: [
          { id: 'dashboard', label: 'Dashboard', icon: 'ti-layout-dashboard' },
          { id: 'create-sale', label: 'New sale', icon: 'ti-shopping-cart' },
          { id: 'my-sales', label: 'My sales', icon: 'ti-receipt' }
        ]
      },
      {
        section: 'Inventory',
        items: [
          { id: 'products', label: 'Products', icon: 'ti-box' },
          { id: 'stock-movements', label: 'Stock movements', icon: 'ti-arrows-up-down' }
        ]
      },
      {
        section: 'Reports',
        items: [
          { id: 'reports', label: 'Export reports', icon: 'ti-file-export' }
        ]
      }
    ],
    hasApprovals: false,
    hasPendingSales: false,
    hasTeamActivity: false,
    hasAnalytics: false,
    hasExportReports: false
  }
};

export const getConfig = (role) => {
  return dashboardConfig[role] || dashboardConfig.sales_officer;
};
