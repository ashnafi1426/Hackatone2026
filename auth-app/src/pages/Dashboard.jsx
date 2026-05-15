import { useAuth } from '../contexts/AuthContext';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import SalesOfficerDashboard from './SalesOfficerDashboard';
import ManagerDashboard from './ManagerDashboard';

export default function Dashboard() {
  const { user, token, isAuthenticated } = useAuth();
  useEffect(() => {
    console.log('Dashboard component mounted/updated:');
    console.log('   - User:', user);
    console.log('   - Token:', token ? token.substring(0, 20) + '...' : 'MISSING');
    console.log('   - Authenticated:', isAuthenticated);
    console.log('   - Role:', user?.role);
  }, [user, token, isAuthenticated]);

  // Show appropriate dashboard based on role
  if (user?.role === 'manager') {
    return <ManagerDashboard />;
  }

  // Default to Sales Officer Dashboard
  return <SalesOfficerDashboard />;
}
