import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api';
import { jwtDecode } from 'jwt-decode';

interface User {
  id: string;
  email: string;
  full_name: string;
  role: string;
  profile_picture?: string;
  specialization?: string;
  doctor_id?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  updateUser: (data: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const storedToken = localStorage.getItem('token');
    if (!storedToken) {
      setLoading(false);
      return;
    }
    try {
      const decoded: any = jwtDecode(storedToken);
      if (decoded.exp * 1000 < Date.now()) {
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
        setLoading(false);
        return;
      }
      api.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
      const res = await api.get('/auth/me');
      const userData = res.data;
      setUser({
        id: userData.id || userData._id,
        email: userData.email,
        full_name: userData.full_name,
        role: userData.role,
        profile_picture: userData.profile_picture,
        specialization: userData.specialization,
        doctor_id: userData.doctor_id,
      });
      setToken(storedToken);
    } catch {
      localStorage.removeItem('token');
      setToken(null);
      setUser(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    const { access_token, user: userData } = res.data;
    localStorage.setItem('token', access_token);
    api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
    setToken(access_token);
    setUser({
      id: userData.id || userData._id,
      email: userData.email,
      full_name: userData.full_name,
      role: userData.role,
      profile_picture: userData.profile_picture,
      specialization: userData.specialization,
      doctor_id: userData.doctor_id,
    });
  };

  const register = async (data: any) => {
    const res = await api.post('/auth/register', data);
    const { access_token, user: userData } = res.data;
    localStorage.setItem('token', access_token);
    api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
    setToken(access_token);
    setUser({
      id: userData.id || userData._id,
      email: userData.email,
      full_name: userData.full_name,
      role: userData.role,
      profile_picture: userData.profile_picture,
      specialization: userData.specialization,
      doctor_id: userData.doctor_id,
    });
  };

  const logout = () => {
    localStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
    setToken(null);
    setUser(null);
  };

  const updateUser = (data: Partial<User>) => {
    setUser(prev => prev ? { ...prev, ...data } : null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};
