// auth.ts - 회원가입 · 로그인 · 로그아웃

import { request, SESSION_KEY } from "./client";
import type { User, UserSession } from "./types";

export interface RegisterInput {
  username: string;
  password: string;
  name: string;
  birth: string;
  email: string;
}

export function register(input: RegisterInput) {
  return request<{ message: string; user: User }>("POST", "/api/auth/register", input);
}

// 로그인 성공 시 서버가 쿠키에 토큰을 넣고, 화면 표시용 정보만 localStorage에 저장
export async function login(username: string, password: string): Promise<UserSession> {
  const data = await request<{ message: string; user: User }>("POST", "/api/auth/login", {
    username,
    password,
  });
  const session: UserSession = {
    id: data.user.id,
    username: data.user.username,
    name: data.user.name,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function logout(): Promise<void> {
  localStorage.removeItem(SESSION_KEY);
  await request("POST", "/api/auth/logout").catch(() => undefined);
}

export function getSession(): UserSession | null {
  const sessionData = localStorage.getItem(SESSION_KEY);
  return sessionData ? (JSON.parse(sessionData) as UserSession) : null;
}
