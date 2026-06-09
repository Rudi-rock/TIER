import { useState, useCallback } from 'react';

export function useAuth() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const { apiClient } = await import('../services/api');
      const response = await apiClient.login(email, password);
      
      if (response.error) {
        setError(response.error);
        return false;
      }

      apiClient.setToken(response.accessToken!);
      localStorage.setItem('user', JSON.stringify(response.user));
      setUser(response.user);
      return true;
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (email: string, password: string, fullName: string) => {
    setLoading(true);
    setError(null);
    try {
      const { apiClient } = await import('../services/api');
      const response = await apiClient.register(email, password, fullName);
      
      if (response.error) {
        setError(response.error);
        return false;
      }

      apiClient.setToken(response.accessToken!);
      localStorage.setItem('user', JSON.stringify(response.user));
      setUser(response.user);
      return true;
    } catch (err: any) {
      setError(err.response?.data?.error || 'Registration failed');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    setUser(null);
  }, []);

  return { user, loading, error, login, register, logout };
}

export function useFetch<T>(fetchFn: () => Promise<any>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchFn();
      if (response.error) {
        setError(response.error);
      } else {
        setData(response.data || response);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, [fetchFn]);

  return { data, loading, error, load };
}
