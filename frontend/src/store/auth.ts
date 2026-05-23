import { create } from 'zustand';
import { api } from '../api/client';

export type UserRole = 'admin' | 'manager' | 'staff';

export interface User {
  id: string;
  username: string;
  fullName: string;
  email: string;
  role: UserRole;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  fetchMe: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,

  login: async (username, password) => {
    const { user } = await api<{ user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    set({ user });
  },

  logout: async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    set({ user: null });
  },

  fetchMe: async () => {
    try {
      const { user } = await api<{ user: User }>('/auth/me');
      set({ user, loading: false });
    } catch {
      set({ user: null, loading: false });
    }
  },
}));
