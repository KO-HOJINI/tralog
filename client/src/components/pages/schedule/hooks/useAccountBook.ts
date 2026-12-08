// useAccountBook.ts - 가계부 데이터 커스텀 훅
// 지출 목록과 여행 인원 로드, 지출 추가/삭제를 서버에 저장하고 목록 상태에 반영
// AccountBookSection 컴포넌트는 화면 표시만 담당
//
// ※ AI 도움 - 컴포넌트에서 훅으로 서버 호출 분리, isMounted 패턴 (언마운트 후 setState 호출 방지)
//   이유: 지난학기 감점(컴포넌트에 fetch 핸들러 과밀)을 고치고 싶었는데, 훅으로 옮기는 방법을 몰라 도움받음

import { useState, useEffect } from "react";
import { getSchedule } from "../../../../api/schedules";
import { createExpense, deleteExpense } from "../../../../api/expenses";
import type { Expense } from "../../../../api/types";
import { errorMessage } from "../../../../api/client";

export interface AccountItem {
  id: string;
  category: string;
  detail: string;
  amount: number;
  day_number?: number;
}

// 서버 지출 데이터를 화면용 항목으로 변환
const toAccountItem = (e: Expense): AccountItem => ({
  id: e._id,
  category: e.category,
  detail: e.detail,
  amount: e.amount,
  day_number: e.day ?? undefined,
});

export function useAccountBook(scheduleId: string, canEdit: boolean) {
  const [expenses, setExpenses] = useState<AccountItem[]>([]); // 지출 내역 목록
  const [isLoading, setIsLoading] = useState<boolean>(true); // 로딩 여부
  // 여행 인원 = 일행 수 + 본인 1명 (일정 응답의 companions로 계산)
  const [companionCount, setCompanionCount] = useState<number>(1);

  // 지출 내역 로드
  useEffect(() => {
    let isMounted = true;
    const fetchExpenses = async () => {
      if (!scheduleId) return;
      setIsLoading(true);
      try {
        const data = await getSchedule(scheduleId);
        if (isMounted) {
          setExpenses(data.expenses.map(toAccountItem));
          setCompanionCount(data.companions.length + 1);
        }
      } catch (err) {
        console.error("가계부 로딩 오류:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    void fetchExpenses();
    return () => {
      isMounted = false;
    };
  }, [scheduleId]);

  // 지출 추가 - 서버 저장 후 목록에 반영
  const handleAddExpense = async (
    category: string,
    detail: string,
    amount: number,
    dayNumber: number | null,
  ) => {
    try {
      const saved = await createExpense(scheduleId, {
        category,
        detail,
        amount,
        day: dayNumber,
      });
      setExpenses((prev) => [...prev, toAccountItem(saved)]);
    } catch (err) {
      alert(`지출을 추가하지 못했습니다: ${errorMessage(err)}`);
    }
  };

  // 지출 삭제 (읽기 일행은 버튼이 없지만 한 번 더 막음)
  const handleDeleteExpense = async (id: string) => {
    if (!canEdit) return;
    try {
      await deleteExpense(id);
      setExpenses((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      alert(`지출을 삭제하지 못했습니다: ${errorMessage(err)}`);
    }
  };

  return { expenses, isLoading, companionCount, handleAddExpense, handleDeleteExpense };
}
