// useMapHistory.ts - 나만의 지도 히스토리 커스텀 훅
// 여행 기록 목록 로드, 일정 삭제, 직접 지역 추가 담당
// MyMapHistory 컴포넌트의 데이터 로직 분리
//
// ※ AI 도움 - isMounted 패턴 (언마운트 후 setState 호출 방지)

import { useState, useEffect } from "react";
import { parseLocalDate } from "../../../../utils/date";
import { deleteSchedule, getSchedules } from "../../../../api/schedules";
import { errorMessage } from "../../../../api/client";

export interface ScheduleRow {
  id: string;
  title: string;
  region: string;
  start_date: string;
  end_date: string;
  status?: string;
}

export function useMapHistory(
  onNavigate: (page: string, scheduleId?: string) => void,
  onSelectRegion: (region: string) => void,
) {
  const [historyList, setHistoryList] = useState<ScheduleRow[]>([]); // 지역 방문 기록 목록
  const [isLoading, setIsLoading] = useState(true); // 로딩 여부
  const [isAddingSection, setIsAddingSection] = useState(false); // 새 지역 추가 폼 표시 여부
  const [selectedNewRegion, setSelectedNewRegion] = useState(""); // 추가할 지역 선택값
  const [deletingId, setDeletingId] = useState<string | null>(null); // 삭제 처리 중인 기록 ID

  useEffect(() => {
    // isMounted로 언마운트 후 setState 호출 방지 (※ AI 도움)
    let isMounted = true;

    const loadHistory = async () => {
      if (isMounted) setIsLoading(true);

      try {
        // 내 일정 + 공유받은 일정 (사용자는 서버가 쿠키로 확인)
        const schedules = await getSchedules();

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // 완료했거나 종료일이 지난 일정만 히스토리에 포함, 종료일 기준 내림차순 정렬
        const combined: ScheduleRow[] = schedules
          .map((s) => ({
            id: s._id,
            title: s.title,
            region: s.region,
            start_date: s.startDate,
            end_date: s.endDate,
            status: s.status,
          }))
          .filter(
            (item) =>
              item.status === "completed" ||
              parseLocalDate(item.end_date) < today,
          )
          .sort(
            (a, b) =>
              parseLocalDate(b.end_date).getTime() -
              parseLocalDate(a.end_date).getTime(),
          );

        if (isMounted) setHistoryList(combined);
      } catch (err) {
        console.error("히스토리 로드 오류:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    const delayFetch = setTimeout(() => {
      void loadHistory();
    }, 0);
    return () => {
      isMounted = false;
      clearTimeout(delayFetch);
    };
  }, []);

  // 일정 보기 - 해당 일정의 편집 페이지로 이동
  const handleViewSchedule = (scheduleId: string) => {
    localStorage.setItem("tralog_active_schedule_id", scheduleId);
    onNavigate("handleschedule", scheduleId);
  };

  // 일정 삭제 - 확인 후 서버에서 삭제하고 목록에서 제거
  const handleDeleteSchedule = async (scheduleId: string, title: string) => {
    if (
      !window.confirm(
        `"${title}" 일정을 삭제하시겠습니까?\n\n관련 장소, 지출, 사진 기록도 모두 삭제됩니다.`,
      )
    )
      return;

    setDeletingId(scheduleId);
    try {
      await deleteSchedule(scheduleId);
      setHistoryList((prev) => prev.filter((h) => h.id !== scheduleId));
    } catch (e) {
      // 일행은 일정을 지울 수 없음 (서버가 403)
      alert(`삭제 실패: ${errorMessage(e)}`);
    } finally {
      setDeletingId(null);
    }
  };

  // 일정 없이 방문한 지역 직접 추가
  const handleDirectRegionSubmit = () => {
    if (!selectedNewRegion) {
      alert("기록을 추가할 지역을 선택해 주세요.");
      return;
    }
    // 갤러리에서 올리는 사진은 일정 없는 개인 사진으로 저장됨
    onSelectRegion(selectedNewRegion);
  };

  return {
    historyList,
    isLoading,
    isAddingSection,
    setIsAddingSection,
    selectedNewRegion,
    setSelectedNewRegion,
    deletingId,
    handleViewSchedule,
    handleDeleteSchedule,
    handleDirectRegionSubmit,
  };
}
