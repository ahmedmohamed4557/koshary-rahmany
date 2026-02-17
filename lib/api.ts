import { getApiUrl } from './query-client';
import { fetch } from 'expo/fetch';
import AsyncStorage from '@react-native-async-storage/async-storage';

async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem('auth_token');
}

async function authFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const baseUrl = getApiUrl();
  const token = await getToken();
  const url = new URL(path, baseUrl).toString();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return fetch(url, { ...options, headers });
}

export const api = {
  async get<T = any>(path: string): Promise<T> {
    const res = await authFetch(path);
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Request failed' }));
      throw new Error(err.message);
    }
    return res.json();
  },

  async post<T = any>(path: string, body?: any): Promise<T> {
    const res = await authFetch(path, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Request failed' }));
      throw new Error(err.message);
    }
    return res.json();
  },

  async put<T = any>(path: string, body?: any): Promise<T> {
    const res = await authFetch(path, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Request failed' }));
      throw new Error(err.message);
    }
    return res.json();
  },

  async delete<T = any>(path: string): Promise<T> {
    const res = await authFetch(path, { method: 'DELETE' });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Request failed' }));
      throw new Error(err.message);
    }
    return res.json();
  },
};
