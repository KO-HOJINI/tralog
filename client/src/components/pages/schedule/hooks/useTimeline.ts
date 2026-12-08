// useTimeline.ts - 타임라인 데이터 커스텀 훅
// 장소 목록 로드, 장소 삭제/메모/시간 수정, 카드 비용 추가/삭제를 서버에 저장하고 목록 상태에 반영
// TimelineSection 컴포넌트는 화면 표시만 담당
//
// ※ AI 도움 - 컴포넌트에서 훅으로 서버 호출 분리, isMounted 패턴 (언마운트 후 setState 호출 방지)
//   이유: 지난학기 감점(컴포넌트에 fetch 핸들러 과밀)을 고치고 싶었는데, 훅으로 옮기는 방법과
//   화면을 떠난 뒤 응답이 오면 생기는 경고를 막는 방법을 몰라 도움받음

import { useState, useEffect } from "react";
import type { TimelineItem, TimelineExpense } from "../timeline/TimelineSection";
import { getSchedule } from "../../../../api/schedules";
import { deletePlace, updatePlace } from "../../../../api/places";
import { createExpense, deleteExpense } from "../../../../api/expenses";
import { errorMessage } from "../../../../api/client";

// 지도에 넘기는 장소 정보 (NaverMapContainer의 마커용)
export interface PlaceMarkerEvent {
  id: string;
  place_name: string;
  day_number: number;
  visit_time: string;
  lat: number;
  lng: number;
}

interface UseTimelineProps {
  scheduleId: string;
  onPlaceAdded?: (place: PlaceMarkerEvent) => void;
  onPlaceDeleted?: (placeId: string) => void;
  onPlaceUpdated?: (placeId: string, visitTime: string) => void;
}

export function useTimeline({
  scheduleId,
  onPlaceAdded,
  onPlaceDeleted,
  onPlaceUpdated,
}: UseTimelineProps) {
  const [allItems, setAllItems] = useState<TimelineItem[]>([]); // 전체 일차의 타임라인 항목
  const [isLoading, setIsLoading] = useState<boolean>(true); // 로딩 여부

  // 첫 렌더링 시 장소 목록 로드
  useEffect(() => {
    let isMounted = true;
    const fetchPlaces = async () => {
      if (!scheduleId) return;
      setIsLoading(true);
      try {
        const data = await getSchedule(scheduleId);

        // 카드에서 추가한 비용은 가계부에 detail=장소명, day=장소의 일차로 저장된다.
        // 다시 들어올 때 "장소명 + 일차"로 맞춰 카드 비용 태그를 복원한다.
        // ※ AI 도움 - 비용 태그 복원
        //   이유: 다시 들어와도 장소 카드에 비용이 보이게 하고 싶었는데, 가계부 데이터로 되살리는 방법을 몰라 도움받음
        const apiExpenses: (TimelineExpense & { day_number?: number })[] =
          data.expenses.map((e) => ({
            id: e._id,
            detail: e.detail,
            amount: e.amount,
            category: e.category || "기타",
            day_number: e.day ?? undefined,
          }));

        const mapped: TimelineItem[] = data.places.map((p) => ({
          id: p._id,
          time: p.visitTime,
          place: p.placeName,
          day_number: p.day,
          memo: p.memo,
          // 이름이 같고, 일차가 같거나 일차 미지정인 비용만 이 장소에 표시
          expenses: apiExpenses.filter(
            (e) =>
              e.detail === p.placeName &&
              (e.day_number == null || e.day_number === p.day),
          ),
          lat: p.lat ? Number(p.lat) : undefined,
          lng: p.lng ? Number(p.lng) : undefined,
        }));

        if (isMounted) setAllItems(mapped);
      } catch (err) {
        console.error("타임라인 로딩 실패:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void fetchPlaces();
    return () => {
      isMounted = false;
    };
  }, [scheduleId]);

  // 장소 추가 성공 - 목록에 바로 반영하고 지도에도 전달 (저장은 PlaceSearchBox에서)
  const handlePlaceAddedSuccess = (newItem: TimelineItem) => {
    setAllItems((prev) => [...prev, newItem]);
    onPlaceAdded?.({
      id: newItem.id,
      place_name: newItem.place,
      visit_time: newItem.time,
      day_number: newItem.day_number,
      lat: newItem.lat!,
      lng: newItem.lng!,
    });
  };

  // 장소 삭제
  const handleDeleteItem = async (id: string) => {
    try {
      await deletePlace(id);
      setAllItems((prev) => prev.filter((item) => item.id !== id));
      onPlaceDeleted?.(id); // 지도 마커도 함께 제거
    } catch (err) {
      alert(`장소를 삭제하지 못했습니다: ${errorMessage(err)}`);
    }
  };

  // 메모 수정
  const handleUpdateMemo = async (id: string, memo: string) => {
    try {
      await updatePlace(id, { memo });
      setAllItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, memo } : item)),
      );
    } catch (err) {
      alert(`메모를 저장하지 못했습니다: ${errorMessage(err)}`);
    }
  };

  // 방문 시간 수정
  const handleUpdateTime = async (id: string, newTime: string) => {
    try {
      await updatePlace(id, { visitTime: newTime });
      setAllItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, time: newTime } : item,
        ),
      );
      onPlaceUpdated?.(id, newTime); // 지도 마커 순서/번호도 함께 갱신
    } catch (err) {
      alert(`시간을 바꾸지 못했습니다: ${errorMessage(err)}`);
    }
  };

  // 비용 추가 - 가계부에 저장하고 해당 장소 카드에도 반영
  const handleAddExpense = async (
    placeId: string,
    detail: string,
    amount: number,
    category: string,
  ) => {
    // 비용은 해당 장소가 속한 일차로 가계부에 분류
    const dayNumber =
      allItems.find((item) => item.id === placeId)?.day_number ?? null;
    try {
      const saved = await createExpense(scheduleId, {
        category,
        detail,
        amount,
        day: dayNumber,
      });
      const newExpense: TimelineExpense = { id: saved._id, detail, amount, category };
      setAllItems((prev) =>
        prev.map((item) =>
          item.id === placeId
            ? { ...item, expenses: [...(item.expenses || []), newExpense] }
            : item,
        ),
      );
    } catch (err) {
      alert(`비용을 추가하지 못했습니다: ${errorMessage(err)}`);
    }
  };

  // 비용 삭제 - 카드에서 지운 비용을 가계부에서도 제거
  const handleDeleteExpense = async (placeId: string, expenseId: string) => {
    try {
      await deleteExpense(expenseId);
      setAllItems((prev) =>
        prev.map((item) =>
          item.id === placeId
            ? {
                ...item,
                expenses: (item.expenses || []).filter(
                  (e) => e.id !== expenseId,
                ),
              }
            : item,
        ),
      );
    } catch (err) {
      alert(`비용을 삭제하지 못했습니다: ${errorMessage(err)}`);
    }
  };

  return {
    allItems,
    isLoading,
    handlePlaceAddedSuccess,
    handleDeleteItem,
    handleUpdateMemo,
    handleUpdateTime,
    handleAddExpense,
    handleDeleteExpense,
  };
}
