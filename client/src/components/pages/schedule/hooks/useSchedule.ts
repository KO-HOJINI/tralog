// useSchedule.ts - 일정 편집 페이지 데이터 커스텀 훅
// 일정 정보 로드, 제목/날짜 수정, 지역 변경, 일정 복사, 일정 삭제 담당
// 컴포넌트가 복잡해지지 않도록 데이터 로직을 훅으로 분리
//
// ※ AI 도움 - useCallback으로 fetchScheduleData 메모이제이션해 useEffect 의존성 문제 해결

import { useState, useEffect, useCallback } from "react";
import { formatLocalDateString } from "../../../../utils/date";
import { type PlaceMarker } from "../NaverMapContainer";
import { copySchedule, deleteSchedule, getSchedule, updateSchedule } from "../../../../api/schedules";
import { errorMessage } from "../../../../api/client";
import type { UserSession } from "../../../../api/types";

interface ScheduleMeta {
  title: string;
  period: string;
  region: string;
  start_date?: string;
  end_date?: string;
}

export function useSchedule(
  scheduleId: string,
  currentUser: UserSession | null,
  onNavigate: (page: string, scheduleId?: string) => void,
) {
  const [isEditing, setIsEditing] = useState<boolean>(false); // 편집 모드 on/off
  // 편집 권한: 소유자이거나 edit 권한 일행만 true. read 일행은 편집 불가.
  const [canEdit, setCanEdit] = useState<boolean>(false);
  // 일행 초대·해제는 일정 주인만 가능 (계획서 권한표)
  const [isOwner, setIsOwner] = useState<boolean>(false);
  const [editTitle, setEditTitle] = useState(""); // 편집 폼 - 제목 입력값
  const [editStartDate, setEditStartDate] = useState(""); // 편집 폼 - 시작일 입력값
  const [editEndDate, setEditEndDate] = useState(""); // 편집 폼 - 종료일 입력값

  // 화면 표시용 일정 메타 정보 (제목/기간/지역)
  const [scheduleMeta, setScheduleMeta] = useState<ScheduleMeta>({
    title: "로딩 중...",
    period: "",
    region: "",
  });
  const [mapPlaces, setMapPlaces] = useState<PlaceMarker[]>([]); // 지도에 찍을 장소 마커 목록

  // 일정 데이터 로드 - scheduleId 바뀔 때만 함수 재생성 (※ AI 도움)
  // 이렇게 안 하면 useEffect가 매 렌더마다 실행됨
  // isMounted는 화면을 떠났는지 응답이 온 뒤에 확인하도록 함수로 받음
  const fetchScheduleData = useCallback(
    async (isMounted: () => boolean) => {
      try {
        const data = await getSchedule(scheduleId);
        const meta = data.schedule;

        const start = formatLocalDateString(meta.startDate);
        const end = formatLocalDateString(meta.endDate);

        if (isMounted()) {
          setScheduleMeta({
            title: meta.title,
            period: start && end ? `${start} ~ ${end}` : "",
            region: meta.region,
            start_date: start,
            end_date: end,
          });

          // 지도에 표시할 마커 데이터로 변환
          const markers: PlaceMarker[] = data.places.map((p) => ({
            id: p._id,
            place_name: p.placeName,
            day_number: p.day,
            visit_time: p.visitTime,
            lat: p.lat ?? 0,
            lng: p.lng ?? 0,
          }));
          setMapPlaces(markers);

          // 편집 권한: 서버가 알려준 내 역할(myRole)이 주인 또는 편집 일행이면 편집 가능
          setCanEdit(data.myRole === "owner" || data.myRole === "edit");
          setIsOwner(data.myRole === "owner");
        }
      } catch (err) {
        console.error("일정 로딩 오류:", err);
      }
    },
    [scheduleId],
  );

  useEffect(() => {
    if (!currentUser) {
      onNavigate("login");
      return;
    }

    let isMounted = true;
    const delayFetch = setTimeout(() => {
      void fetchScheduleData(() => isMounted);
    }, 0);

    return () => {
      isMounted = false;
      clearTimeout(delayFetch);
    };
  }, [currentUser, onNavigate, fetchScheduleData]);

  // 저장 - 편집한 제목/날짜를 서버에 반영
  const handleUpdateMeta = async () => {
    try {
      await updateSchedule(scheduleId, {
        title: editTitle,
        startDate: editStartDate,
        endDate: editEndDate,
      });
      setScheduleMeta((prev) => ({
        ...prev,
        title: editTitle,
        start_date: editStartDate,
        end_date: editEndDate,
        period:
          editStartDate && editEndDate
            ? `${editStartDate} ~ ${editEndDate}`
            : "",
      }));
      setIsEditing(false);
    } catch (err) {
      alert(`수정에 실패했습니다: ${errorMessage(err)}`);
    }
  };

  // 편집/저장 토글 - 편집 모드 진입 또는 저장 실행
  const handleToggleEdit = () => {
    // 읽기 전용 일행 방어
    if (!canEdit) return;
    if (isEditing) {
      handleUpdateMeta();
    } else {
      setEditTitle(scheduleMeta.title);
      setEditStartDate(scheduleMeta.start_date || "");
      setEditEndDate(scheduleMeta.end_date || "");
      setIsEditing(true);
    }
  };

  // 지역 변경 - 드롭다운 변경 즉시 서버에 저장
  const handleChangeRegion = async (newRegion: string) => {
    try {
      await updateSchedule(scheduleId, { region: newRegion });
      setScheduleMeta((prev) => ({ ...prev, region: newRegion }));
    } catch (err) {
      alert(`지역 변경에 실패했습니다: ${errorMessage(err)}`);
    }
  };

  // 일정 복사 - 장소까지 복사한 새 일정을 만들고 그 일정 화면으로 이동 (읽기 일행도 가능)
  const handleCopySchedule = async () => {
    if (
      !window.confirm(
        "이 일정을 내 일정으로 복사할까요?\n\n장소는 함께 복사되고 지출과 사진은 복사되지 않습니다.",
      )
    )
      return;
    try {
      const copy = await copySchedule(scheduleId);
      onNavigate("schedule", copy._id);
    } catch (err) {
      alert(`복사에 실패했습니다: ${errorMessage(err)}`);
    }
  };

  // 일정 삭제 - 확인 후 서버에서 삭제하고 대시보드로 이동
  const handleDeleteSchedule = async () => {
    if (
      !window.confirm(
        "일정을 삭제하시겠습니까?\n\n관련 장소, 지출, 사진 기록도 모두 삭제됩니다.",
      )
    )
      return;
    try {
      await deleteSchedule(scheduleId);
      localStorage.removeItem("tralog_active_schedule_id");
      onNavigate("dashboard");
    } catch (err) {
      alert(`삭제에 실패했습니다: ${errorMessage(err)}`);
    }
  };

  // 장소 추가 시 지도 마커 목록에 바로 반영
  const handlePlaceAdded = useCallback((place: PlaceMarker) => {
    setMapPlaces((prev) => [...prev, place]);
  }, []);

  // 장소 삭제 시 지도 마커도 함께 제거
  const handlePlaceDeleted = useCallback((placeId: string) => {
    setMapPlaces((prev) => prev.filter((p) => p.id !== placeId));
  }, []);

  // 방문 시간 변경 시 지도 마커 갱신
  const handlePlaceUpdated = useCallback((placeId: string, visitTime: string) => {
    setMapPlaces((prev) =>
      prev.map((p) => (p.id === placeId ? { ...p, visit_time: visitTime } : p)),
    );
  }, []);

  return {
    scheduleMeta,
    mapPlaces,
    isEditing,
    canEdit,
    isOwner,
    editTitle,
    setEditTitle,
    editStartDate,
    setEditStartDate,
    editEndDate,
    setEditEndDate,
    handleToggleEdit,
    handleChangeRegion,
    handleCopySchedule,
    handleDeleteSchedule,
    handlePlaceAdded,
    handlePlaceDeleted,
    handlePlaceUpdated,
  };
}
