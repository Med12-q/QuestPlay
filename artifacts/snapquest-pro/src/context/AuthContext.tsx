import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useGetMe, useLogin, useRegister, useLogout, getGetMeQueryKey } from "@workspace/api-client-react";

interface User {
  id: number;
  username: string;
  displayName: string;
  email: string;
  bio?: string | null;
  avatarUrl?: string | null;
  websiteUrl?: string | null;
  isVerified: boolean;
  postsCount: number;
  followersCount: number;
  followingCount: number;
  createdAt: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (data: { username: string; displayName: string; email: string; password: string; bio?: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { data: me, isLoading, error } = useGetMe({
    query: { queryKey: getGetMeQueryKey(), retry: false }
  });

  const loginMutation = useLogin();
  const registerMutation = useRegister();
  const logoutMutation = useLogout();

  const user = error ? null : (me as User | undefined) ?? null;

  const login = async (username: string, password: string) => {
    await loginMutation.mutateAsync({ data: { username, password } });
    await queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
  };

  const register = async (data: { username: string; displayName: string; email: string; password: string; bio?: string }) => {
    await registerMutation.mutateAsync({ data });
    await queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
  };

  const logout = async () => {
    await logoutMutation.mutateAsync();
    queryClient.clear();
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
