// client.ts - 모든 API 요청이 거치는 공통 함수
// 쿠키(JWT)를 함께 보내고, 실패하면 서버의 { title, message }로 ApiError를 던짐
// 401(로그인 만료)이면 로그인 화면으로 이동
//
// ※ AI 도움 - 파일 전체 (제네릭 request<T>, ApiError 클래스, credentials: "include", 401 처리)
//   이유: 지난학기 화면마다 흩어진 fetch를 이번 학기 서버에 맞춰 한 곳으로 모으고 싶었는데,
//   쿠키를 함께 보내는 방법과 TypeScript로 응답 타입을 지정하는 방법을 몰라 도움받음

import { API_BASE_URL } from "../config/api";

export const SESSION_KEY = "tralog_current_user";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function request<T>(
  method: "GET" | "POST" | "PUT" | "DELETE",
  path: string,
  body?: unknown,
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "include",
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // 로그인 요청 자체의 401(비밀번호 틀림)은 화면에서 처리
    if (response.status === 401 && path !== "/api/auth/login") {
      localStorage.removeItem(SESSION_KEY);
      window.location.hash = "login";
      window.location.reload();
    }
    throw new ApiError(response.status, data.message || "요청을 처리하지 못했습니다.");
  }
  return data as T;
}

// 화면에 보여줄 에러 문구
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "서버에 연결할 수 없습니다. 서버가 켜져 있는지 확인해 주세요.";
}
