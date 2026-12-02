// TimelineSection.tsx - 타임라인 섹션
// 일차별 장소 목록 표시, 편집 모드에서 장소 추가/삭제/메모/비용 입력 지원
// 일차 버튼 클릭 시 해당 날의 일정만 표시

import { useState, useEffect } from "react";
import PlaceItemCard from "./PlaceItemCard";
import PlaceSearchBox from "./PlaceSearchBox";
import { getSchedule } from "../../../../api/schedules";
import { deletePlace, updatePlace } from "../../../../api/places";
import { createExpense, deleteExpense } from "../../../../api/expenses";
import { errorMessage } from "../../../../api/client";

export interface TimelineExpense {
  id: string;
  detail: string;
  amount: number;
  category: string;
}

export interface TimelineItem {
  id: string;
  time: string;
  place: string;
  day_number: number;
  memo?: string;
  expenses?: TimelineExpense[];
  lat?: number;
  lng?: number;
}

interface PlaceMarkerEvent {
  id: string;
  place_name: string;
  day_number: number;
  visit_time: string;
  lat: number;
  lng: number;
}

interface TimelineSectionProps {
  scheduleId: string;
  isEditing: boolean;
  startDate?: string;
  endDate?: string;
  region?: string;
  onPlaceAdded?: (place: PlaceMarkerEvent) => void;
  onPlaceDeleted?: (placeId: string) => void;
  onPlaceUpdated?: (placeId: string, visitTime: string) => void;
}

export default function TimelineSection({
  scheduleId,
  isEditing,
  startDate,
  endDate,
  region,
  onPlaceAdded,
  onPlaceDeleted,
  onPlaceUpdated,
}: TimelineSectionProps) {
  const [day, setDay] = useState<number>(1); // 현재 보고 있는 Day 번호
  const [allItems, setAllItems] = useState<TimelineItem[]>([]); // 전체 Day의 타임라인 항목
  const [isLoading, setIsLoading] = useState(true); // 로딩 여부

  // 시작일/종료일로 총 여행 일수 계산
  let totalDays = 1;
  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diff =
      Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    totalDays = Math.max(diff, 1);
  }

  const currentDay = day > totalDays ? totalDays : day;

  // 첫 렌더링 시 장소 목록 로드
  useEffect(() => {
    let isMounted = true;
    const fetchPlaces = async () => {
      if (!scheduleId) return;
      setIsLoading(true);
      try {
        const data = await getSchedule(scheduleId);

        // 카드에서 추가한 비용은 가계부에 detail=장소명, day=장소의 일차로 저장된다.
        // 재진입 시 "장소명 + 일차"로 매칭해 카드 비용 태그를 복원한다.
        // (place_id가 없어 이름으로 매칭하므로, 일차까지 비교해 다른 날 동명 장소의 오매칭을 줄임)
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
            // 이름이 같고, 일차가 같거나(또는 일차 미지정인 옛 데이터) 인 비용만 이 장소에 표시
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

  // 장소 추가 성공 - 목록에 바로 반영하고 지도에도 전달
  const handlePlaceAddedSuccess = (newItem: TimelineItem) => {
    setAllItems((prev) => [...prev, newItem]);
    if (onPlaceAdded) {
      onPlaceAdded({
        id: newItem.id,
        place_name: newItem.place,
        visit_time: newItem.time,
        day_number: newItem.day_number,
        lat: newItem.lat!,
        lng: newItem.lng!,
      });
    }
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
      const expenseId = saved._id;

      setAllItems((prev) =>
        prev.map((item) =>
          item.id === placeId
            ? {
                ...item,
                expenses: [
                  ...(item.expenses || []),
                  { id: expenseId, detail, amount, category },
                ],
              }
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

  // 두 장소 사이 네이버 지도 길찾기 URL을 만들어 새 탭으로 열기
  // ※ AI 도움 - 네이버 지도 길찾기 딥링크의 파라미터 포맷("경도,위도,장소명,," 형태)과
  //   경로 URL 구조(/p/directions/.../transit)는 공식 문서가 없어 AI 도움으로 작성.
  //   좌표가 비정상(국내 경도 범위 120~135 밖)이면 "-,-,장소명"으로 대체.
  const handleOpenDirections = (start: TimelineItem, end: TimelineItem) => {
    const getRoutingParam = (item: TimelineItem) => {
      const name = encodeURIComponent(item.place);
      if (item.lng && item.lat && item.lng > 120 && item.lng < 135) {
        return `${item.lng},${item.lat},${name},,`;
      }
      return `-,-,${name},,`;
    };

    const url = `https://map.naver.com/p/directions/${getRoutingParam(start)}/${getRoutingParam(end)}/-/transit`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  // 현재 선택된 일차의 장소만 시간 순으로 정렬
  const filteredItems = allItems
    .filter((item) => item.day_number === currentDay)
    .sort((a, b) => a.time.localeCompare(b.time));

  return (
    <div className="p-5 h-full flex flex-col gap-4 overflow-hidden">
      {/* 일차 선택 버튼 */}
      <div className="flex gap-2 shrink-0 select-none overflow-x-auto pb-1">
        {Array.from({ length: totalDays }, (_, i) => i + 1).map((d) => (
          <button
            key={d}
            onClick={() => setDay(d)}
            className={`px-4 py-1.5 text-xs font-bold rounded-full transition-all whitespace-nowrap border ${
              currentDay === d ? "btn-ghost" : "btn-white"
            }`}
          >
            {d}일차
          </button>
        ))}
      </div>

      {/* 장소 목록 (타임라인 형태) */}
      <div className="flex-1 overflow-y-auto scrollbar">
        <div className="relative min-h-full px-2 py-2">
          {/* 세로 타임라인 선 */}
          <div className="absolute left-5 top-2 bottom-2 w-0.5 bg-slate-200 rounded-full" />

          <div className="flex flex-col gap-1 relative z-10">
            {isLoading ? (
              <div className="flex justify-center py-10">
                <span className="loading loading-spinner loading-md text-primary" />
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="text-center text-xs text-slate-400 py-10">
                {currentDay}일차에 등록된 장소가 없어요. 아래에서 추가해보세요!
              </div>
            ) : (
              filteredItems.map((item, index) => {
                const nextItem = filteredItems[index + 1];
                return (
                  <div key={item.id} className="flex flex-col">
                    <PlaceItemCard
                      id={item.id}
                      time={item.time}
                      place={item.place}
                      index={index + 1}
                      isEditing={isEditing}
                      memo={item.memo}
                      expenses={item.expenses || []}
                      onDelete={handleDeleteItem}
                      onUpdateMemo={handleUpdateMemo}
                      onUpdateTime={handleUpdateTime}
                      onAddExpense={handleAddExpense}
                      onDeleteExpense={handleDeleteExpense}
                    />

                    {/* 다음 장소가 있으면 길찾기 버튼 노출 */}
                    {nextItem && (
                      <div className="relative flex justify-start items-center pl-10 py-1 z-20 mt-1 mb-1">
                        <button
                          onClick={() => handleOpenDirections(item, nextItem)}
                          className="btn-secondary flex items-center gap-2 px-2.5 py-1.5"
                        >
                          <span className="text-body-caption text-white font-bold">
                            길찾기
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* 편집 모드에서만 장소 검색/추가 폼 노출 */}
      {isEditing && (
        <PlaceSearchBox
          scheduleId={scheduleId}
          currentDay={currentDay}
          region={region}
          onSuccess={handlePlaceAddedSuccess}
        />
      )}
    </div>
  );
}
