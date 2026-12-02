// TimelineSection.tsx - 타임라인 섹션
// 일차별 장소 목록 표시, 편집 모드에서 장소 추가/삭제/메모/비용 입력 지원 (데이터 처리는 useTimeline)
// 일차 버튼 클릭 시 해당 날의 일정만 표시

import { useState } from "react";
import PlaceItemCard from "./PlaceItemCard";
import PlaceSearchBox from "./PlaceSearchBox";
import { useTimeline, type PlaceMarkerEvent } from "../hooks/useTimeline";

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

  // 서버 호출과 목록 상태 갱신은 useTimeline 훅에서 처리
  const {
    allItems,
    isLoading,
    handlePlaceAddedSuccess,
    handleDeleteItem,
    handleUpdateMemo,
    handleUpdateTime,
    handleAddExpense,
    handleDeleteExpense,
  } = useTimeline({ scheduleId, onPlaceAdded, onPlaceDeleted, onPlaceUpdated });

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
