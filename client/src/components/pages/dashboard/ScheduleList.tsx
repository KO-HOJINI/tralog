// ScheduleList.tsx - 대시보드 우측 여행 일정 목록
// 진행 중인 일정을 불러와 D-Day 계산 후 카드로 표시
// 종료된 일정(endDate가 오늘보다 과거)은 목록에서 제외
// "+ 새 일정 추가" 클릭 시 지역 선택 모달 표시, 확인하면 일정 생성
// 제목, 지역 검색창 포함 (데이터 처리는 useScheduleList)

import { useState } from "react";
import ScheduleCard from "./ScheduleCard";
import NewScheduleModal from "./NewScheduleModal";
import { useScheduleList } from "./hooks/useScheduleList";

interface ScheduleListProps {
  userId: string;
  onNavigate: (page: string, scheduleId?: string) => void;
}

export default function ScheduleList({
  userId,
  onNavigate,
}: ScheduleListProps) {
  const [showModal, setShowModal] = useState<boolean>(false); // 새 일정 모달 표시 여부
  const [searchText, setSearchText] = useState<string>(""); // 검색창 입력값

  // 서버 호출과 목록 가공은 useScheduleList 훅에서 처리
  const { schedules, isLoading, isCreating, keyword, setKeyword, handleCreate } =
    useScheduleList(userId, onNavigate);

  // 모달 확인 - 새 일정 생성에 성공하면 모달 닫기
  const handleCreateConfirm = async (region: string, title: string) => {
    const success = await handleCreate(region, title);
    if (success) setShowModal(false);
  };

  // 검색 - 입력값을 검색어로 확정하면 훅이 목록을 다시 불러옴
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setKeyword(searchText.trim());
  };

  return (
    <div className="flex-col-full gap-5">
      {/* 헤더: 제목 + 검색 + 새 일정 추가 버튼 (좁으면 다음 줄로) */}
      <div className="flex flex-wrap justify-between items-center gap-3 px-1 shrink-0">
        <div className="flex flex-col gap-0.5 shrink-0">
          <h1>나의 여행 일정</h1>
          <p className="text-body-main text-slate-400">
            다음 여행을 계획하고 기억을 만들어보세요
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0 ml-auto">
          {/* 일정 검색 (제목, 지역) */}
          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="제목이나 지역으로 찾기"
              aria-label="제목이나 지역으로 일정 찾기"
              className="input-custom h-10 w-48 px-4 text-xs focus:outline-none"
            />
            <button type="submit" className="btn-white h-10 px-4 text-body-caption">
              찾기
            </button>
          </form>
          <button
            onClick={() => setShowModal(true)}
            className="btn-primary h-10 px-5 shrink-0"
          >
            <h3 className="text-white font-bold">+ 새 일정 추가</h3>
          </button>
        </div>
      </div>

      {/* 카드 목록 */}
      <div className="flex-1 h-0 overflow-y-auto pt-2 pb-4 px-2 scrollbar">
        {isLoading ? (
          <div className="flex items-center justify-center h-40">
            <span className="loading loading-spinner loading-md text-primary" />
          </div>
        ) : (
          <div className="flex flex-wrap gap-5">
            {keyword && schedules.length === 0 && (
              <p className="w-full py-6 text-center text-xs text-slate-400">
                "{keyword}"와 일치하는 일정이 없어요.
              </p>
            )}
            {schedules.map((schedule, index) => {
              const isFirst = index === 0;
              return (
                <div
                  key={schedule.id}
                  className={`shrink-0 transition-all duration-300 ${
                    isFirst
                      ? "w-full h-80"
                      : "w-full 2xl:w-[calc(50%-10px)] h-64"
                  }`}
                >
                  <ScheduleCard schedule={schedule} onNavigate={onNavigate} />
                </div>
              );
            })}

            {/* 새 일정 추가 카드 (빈 슬롯) */}
            <div
              className={`box-muted shrink-0 transition-all duration-300 border-2 border-dashed border-slate-200 hover:border-slate-300 overflow-hidden ${
                schedules.length === 0
                  ? "w-full h-80"
                  : "w-full 2xl:w-[calc(50%-10px)] h-64"
              }`}
            >
              <button
                onClick={() => setShowModal(true)}
                className="w-full h-full flex flex-col items-center justify-center gap-3 text-slate-400 hover:text-slate-600 transition-all group rounded-[inherit]"
              >
                <span className="text-number-accent font-light p-3 bg-white rounded-full shadow-card group-hover:scale-110 transition-transform flex items-center justify-center w-12 h-12 border border-slate-100">
                  +
                </span>
                <span className="text-body-main">
                  새로운 여행 일정 추가하기
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      <NewScheduleModal
        isOpen={showModal}
        isCreating={isCreating}
        onClose={() => setShowModal(false)}
        onConfirm={handleCreateConfirm}
      />
    </div>
  );
}
