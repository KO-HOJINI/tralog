// useScheduleList.ts - 대시보드 일정 목록 커스텀 훅
// 일정 목록 로드(검색어 포함), D-Day 계산, 종료된 일정 숨김, 새 일정 생성 담당
// ScheduleList 컴포넌트는 화면 표시만 담당
//
// ※ AI 도움 - 컴포넌트에서 훅으로 서버 호출 분리, 검색어가 바뀌면 useEffect로 다시 불러오기
//   이유: 지난학기 감점(컴포넌트에 fetch 핸들러 과밀)을 고치고, 서버에만 있던 일정 검색을 화면에 연결하고 싶었는데 방법을 몰라 도움받음

import { useState, useEffect } from "react";
import { createSchedule, getSchedules } from "../../../../api/schedules";
import { getMap } from "../../../../api/map";
import { errorMessage } from "../../../../api/client";
import {
  formatLocalDateString,
  getLocalDateString,
  parseLocalDate,
} from "../../../../utils/date";

export interface TravelSchedule {
  id: string;
  title: string;
  location: string;
  startDate: string;
  endDate: string;
  dDay: string;
  bgImage?: string;
}

// 시작일까지 남은 날짜를 D-3, D-Day, D+2 형태로 변환
function getDDay(startDate: string, today: Date): string {
  const start = parseLocalDate(startDate);
  const diffDays = Math.ceil(
    (start.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );
  if (diffDays > 0) return `D-${diffDays}`;
  if (diffDays === 0) return "D-Day";
  return `D+${Math.abs(diffDays)}`;
}

export function useScheduleList(
  userId: string,
  onNavigate: (page: string, scheduleId?: string) => void,
) {
  const [schedules, setSchedules] = useState<TravelSchedule[]>([]); // 내 여행 일정 목록
  const [isLoading, setIsLoading] = useState<boolean>(true); // 로딩 여부
  const [isCreating, setIsCreating] = useState<boolean>(false); // 일정 생성 요청 진행 중 여부
  const [keyword, setKeyword] = useState<string>(""); // 서버에 보낸 검색어 (제목, 지역)

  // 일정 목록 로드 - 처음과 검색어가 바뀔 때 실행
  useEffect(() => {
    if (!userId) return;

    // 일정 목록(검색어 포함)과 지역별 대표사진(카드 배경)을 함께 로드
    Promise.all([getSchedules(keyword), getMap()])
      .then(([data, map]) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const list: TravelSchedule[] = data
          // 종료된 일정은 제외 (종료일이 오늘보다 과거)
          .filter((item) => parseLocalDate(item.endDate) >= today)
          .map((item) => ({
            id: item._id,
            title: item.title,
            location: item.region,
            startDate: formatLocalDateString(item.startDate),
            endDate: formatLocalDateString(item.endDate),
            dDay: getDDay(item.startDate, today),
            bgImage: map.covers.find((c) => c.region === item.region)?.imageData,
          }));
        setSchedules(list);
      })
      .catch((err) => console.error("일정 로드 오류:", err))
      .finally(() => setIsLoading(false));
  }, [userId, keyword]);

  // 새 일정 생성 후 편집 페이지로 이동. 성공하면 true
  const handleCreate = async (region: string, title: string) => {
    if (isCreating) return false;
    setIsCreating(true);

    try {
      const schedule = await createSchedule({
        title,
        region,
        startDate: getLocalDateString(),
        endDate: getLocalDateString(),
        status: "planning",
      });
      onNavigate("schedule", schedule._id);
      return true;
    } catch (error) {
      alert(`새 일정 생성에 실패했습니다: ${errorMessage(error)}`);
      return false;
    } finally {
      setIsCreating(false);
    }
  };

  return { schedules, isLoading, isCreating, keyword, setKeyword, handleCreate };
}
