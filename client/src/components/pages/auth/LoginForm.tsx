// LoginForm.tsx - 로그인 폼
// 아이디/비밀번호 입력 후 서버에 POST 요청
// 서버 에러 메시지를 해당 입력 칸 옆에 표시

import { useState } from "react";
import { login } from "../../../api/auth";
import { ApiError, errorMessage } from "../../../api/client";

interface LoginFormProps {
  onLoginSuccess: () => void;
  onToggleRegister: () => void;
}

export default function LoginForm({
  onLoginSuccess,
  onToggleRegister,
}: LoginFormProps) {
  const [id, setId] = useState<string>(""); // 아이디 입력값
  const [password, setPassword] = useState<string>(""); // 비밀번호 입력값
  const [idError, setIdError] = useState<string>(""); // 아이디 입력 에러 메시지
  const [passwordError, setPasswordError] = useState<string>(""); // 비밀번호 입력 에러 메시지
  const [isLoading, setIsLoading] = useState<boolean>(false); // 로그인 요청 진행 중 여부

  // 로그인 제출 - 입력값 검증 후 서버 인증 요청
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIdError("");
    setPasswordError("");

    // 빈 칸 검사
    let isValid = true;
    if (!id.trim()) {
      setIdError("아이디를 입력해 주세요.");
      isValid = false;
    }
    if (!password.trim()) {
      setPasswordError("비밀번호를 입력해 주세요.");
      isValid = false;
    }
    if (!isValid) return;

    setIsLoading(true);
    try {
      // 로그인 성공 - 서버가 쿠키에 토큰을 넣고, 표시용 정보는 localStorage에 저장됨
      await login(id, password);
      onLoginSuccess();
    } catch (error) {
      // 비밀번호가 틀리면 비밀번호 칸, 그 밖의 오류는 아이디 칸에 표시
      if (error instanceof ApiError && error.message.includes("비밀번호")) {
        setPasswordError(error.message);
      } else if (error instanceof ApiError) {
        setIdError(error.message);
      } else {
        alert(errorMessage(error));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleLoginSubmit}
      className="flex flex-col gap-6 animate-fadeIn"
    >
      {/* 아이디 입력 */}
      <div className="form-control w-full">
        <label className="label py-1 flex justify-between items-center select-none">
          <span className="text-sm font-bold text-slate-900">아이디</span>
          {idError && (
            <span className="text-xs text-red-500 font-medium">{idError}</span>
          )}
        </label>
        <input
          type="text"
          placeholder="아이디를 입력해주세요"
          autoComplete="username"
          value={id}
          onChange={(e) => setId(e.target.value)}
          className={`w-full h-12 px-4 text-sm focus:outline-none input-custom ${
            idError ? "border-red-500!" : ""
          }`}
        />
      </div>

      {/* 비밀번호 입력 */}
      <div className="form-control w-full">
        <label className="label py-1 flex justify-between items-center select-none">
          <span className="text-sm font-bold text-slate-900">비밀번호</span>
          {passwordError && (
            <span className="text-xs text-red-500 font-medium">
              {passwordError}
            </span>
          )}
        </label>
        <input
          type="password"
          placeholder="비밀번호를 입력해주세요"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={`w-full h-12 px-4 text-sm focus:outline-none input-custom ${
            passwordError ? "border-red-500!" : ""
          }`}
        />
      </div>

      {/* 버튼 영역 */}
      <div className="flex gap-6 mt-2 w-full">
        <button
          type="button"
          onClick={onToggleRegister}
          disabled={isLoading}
          className="btn-dark flex-1 h-12"
        >
          <h3 className="text-white">회원가입</h3>
        </button>
        <button
          type="submit"
          disabled={isLoading}
          className="btn-primary flex-1 h-12"
        >
          {isLoading ? (
            <span className="loading loading-spinner loading-md text-white" />
          ) : (
            <h3 className="text-white">로그인</h3>
          )}
        </button>
      </div>
    </form>
  );
}
