import { useEffect, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { api } from '../app/api/api';
import { useAppDispatch } from '../app/hooks/hooks';

const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const dispatch = useAppDispatch();

  const searchParams = new URLSearchParams(location.search);
  const urlToken = searchParams.get('token');
  if (urlToken) {
    localStorage.removeItem('assetflow_scope');
    localStorage.removeItem('assetflow_branch_id');
    localStorage.removeItem('assetflow_warehouse_id');
    localStorage.setItem('assetflow_token', urlToken);
  }

  useEffect(() => {
    if (urlToken) {
      dispatch(api.util.resetApiState());
    }
  }, [urlToken, dispatch]);

  const token = localStorage.getItem('assetflow_token');

  const isAuthenticated = Boolean(token);
  const isAuthPage = location.pathname.startsWith('/auth');

  if (urlToken) {
    return <Navigate to='/' replace />;
  }

  if (!isAuthenticated && !isAuthPage) {
    return <Navigate to='/auth/login' replace state={{ from: location }} />;
  }

  if (isAuthenticated && isAuthPage) {
    return <Navigate to='/' replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
