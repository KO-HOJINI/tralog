// useCompanion.ts - 일행 관리 커스텀 훅
// 일행 목록 로드, 추가, 삭제 담당
// CompanionSection 컴포넌트의 데이터 로직 분리
//
// ※ AI 도움 - isMounted 패턴 + useCallback으로 언마운트 후 setState 호출 방지

import { useState, useEffect, useCallback } from "react";
import {
  addCompanion as addCompanionApi,
  getSchedule,
  removeCompanion as removeCompanionApi,
} from "../../../../api/schedules";
import { errorMessage } from "../../../../api/client";

export interface Companion {
  id: string; // 회원 _id (일행 해제에 사용)
  username: string; // 로그인 아이디 (화면 표시 · 초대에 사용)
  name: string;
  role: "read" | "edit";
}

export function useCompanion(scheduleId: string, currentUsername: string) {
  const [companions, setCompanions] = useState<Companion[]>([]); // 일행 목록
  const [isLoading, setIsLoading] = useState(true); // 로딩 여부
  const [message, setMessage] = useState(""); // 안내/에러 메시지

  // 일행 목록 로드 - scheduleId 바뀔 때만 함수 재생성 (※ AI 도움)
  const fetchCompanions = useCallback(
    async (isMounted: () => boolean) => {
      try {
        const data = await getSchedule(scheduleId);

        if (isMounted()) {
          setCompanions(
            data.companions.map((c) => ({
              id: c.user._id,
              username: c.user.username,
              name: c.user.name,
              role: c.role,
            })),
          );
        }
      } catch (err) {
        console.error("일행 로딩 오류:", err);
      } finally {
        if (isMounted()) {
          setIsLoading(false);
        }
      }
    },
    [scheduleId],
  );

  useEffect(() => {
    let isMounted = true;
    const loadData = () => {
      void fetchCompanions(() => isMounted);
    };
    loadData();
    return () => {
      isMounted = false;
    };
  }, [fetchCompanions]);

  // 일행 추가 - 중복/본인 여부 확인 후 서버에 저장
  const addCompanion = async (targetId: string, role: string) => {
    setMessage("");
    if (!targetId.trim()) return false;

    if (targetId === currentUsername) {
      setMessage("⚠️ 본인은 일행으로 추가할 수 없습니다.");
      return false;
    }
    if (companions.some((c) => c.username === targetId)) {
      setMessage("⚠️ 이미 추가된 일행입니다.");
      return false;
    }

    try {
      const added = await addCompanionApi(scheduleId, targetId, role as "read" | "edit");
      setCompanions((prev) => [
        ...prev,
        {
          id: added.user._id,
          username: added.user.username,
          name: added.user.name,
          role: added.role,
        },
      ]);
      setMessage("✅ 일행이 추가되었습니다.");
      return true;
    } catch (err) {
      setMessage(`❌ ${errorMessage(err)}`);
      return false;
    }
  };

  // 일행 제거
  const removeCompanion = async (targetId: string) => {
    try {
      await removeCompanionApi(scheduleId, targetId);
      setCompanions((prev) => prev.filter((c) => c.id !== targetId));
    } catch (err) {
      alert(`일행을 해제하지 못했습니다: ${errorMessage(err)}`);
    }
  };

  return { companions, isLoading, message, addCompanion, removeCompanion };
}
