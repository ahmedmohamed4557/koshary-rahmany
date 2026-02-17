import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiUrl } from './query-client';
import { fetch } from 'expo/fetch';
import type { User } from '@shared/schema';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isDbConnected: boolean;
  selectedBranchId: number | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setSelectedBranchId: (id: number | null) => void;
  setDbConnected: (connected: boolean) => void;
  checkDbStatus: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDbConnected, setIsDbConnected] = useState(false);
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null);

  useEffect(() => {
    loadStoredAuth();
  }, []);

  async function loadStoredAuth() {
    try {
      const [storedToken, storedUser, storedBranch] = await Promise.all([
        AsyncStorage.getItem('auth_token'),
        AsyncStorage.getItem('auth_user'),
        AsyncStorage.getItem('selected_branch'),
      ]);
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        if (storedBranch) setSelectedBranchId(parseInt(storedBranch));
      }
      await checkDbStatus();
    } catch (err) {
      console.error('Failed to load auth:', err);
    } finally {
      setIsLoading(false);
    }
  }

  async function checkDbStatus(): Promise<boolean> {
    try {
      const baseUrl = getApiUrl();
      const res = await fetch(new URL('/api/db/status', baseUrl).toString());
      const data = await res.json();
      setIsDbConnected(data.connected);
      return data.connected;
    } catch {
      setIsDbConnected(false);
      return false;
    }
  }

  async function login(username: string, password: string) {
    const baseUrl = getApiUrl();
    const res = await fetch(new URL('/api/auth/login', baseUrl).toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || 'Login failed');
    }

    const data = await res.json();
    setToken(data.token);
    setUser(data.user);
    if (data.user.BranchID) {
      setSelectedBranchId(data.user.BranchID);
      await AsyncStorage.setItem('selected_branch', data.user.BranchID.toString());
    }
    await Promise.all([
      AsyncStorage.setItem('auth_token', data.token),
      AsyncStorage.setItem('auth_user', JSON.stringify(data.user)),
    ]);
  }

  async function logout() {
    setToken(null);
    setUser(null);
    setSelectedBranchId(null);
    await Promise.all([
      AsyncStorage.removeItem('auth_token'),
      AsyncStorage.removeItem('auth_user'),
      AsyncStorage.removeItem('selected_branch'),
    ]);
  }

  function handleSetSelectedBranch(id: number | null) {
    setSelectedBranchId(id);
    if (id) AsyncStorage.setItem('selected_branch', id.toString());
    else AsyncStorage.removeItem('selected_branch');
  }

  const value = useMemo(() => ({
    user,
    token,
    isLoading,
    isDbConnected,
    selectedBranchId,
    login,
    logout,
    setSelectedBranchId: handleSetSelectedBranch,
    setDbConnected: setIsDbConnected,
    checkDbStatus,
  }), [user, token, isLoading, isDbConnected, selectedBranchId]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
