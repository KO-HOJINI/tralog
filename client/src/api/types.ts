// types.ts - 서버(Express + MongoDB) 응답 타입
// 서버 모델(server/models)과 같은 필드 이름을 사용

export type ScheduleRole = "owner" | "edit" | "read" | "admin";

export interface User {
  id: string;
  username: string;
  name: string;
  birth?: string;
  email: string;
  role: "user" | "admin";
}

// localStorage에 두는 로그인 사용자 표시 정보 (인증은 httpOnly 쿠키가 담당)
export interface UserSession {
  id: string;
  username: string;
  name: string;
}

export interface Schedule {
  _id: string;
  owner: string;
  title: string;
  region: string;
  startDate: string; // ISO 날짜 문자열
  endDate: string;
  status: "planning" | "completed";
}

export interface Place {
  _id: string;
  schedule: string;
  day: number;
  order: number;
  visitTime: string; // "HH:MM"
  placeName: string;
  memo?: string;
  lat?: number;
  lng?: number;
}

export interface Expense {
  _id: string;
  schedule: string;
  category: string;
  detail: string;
  amount: number;
  day?: number | null;
}

export interface Photo {
  _id: string;
  schedule?: string | null;
  region: string;
  imageData: string;
}

export interface Companion {
  user: { _id: string; username: string; name: string };
  role: "read" | "edit";
}

// GET /api/schedules/:id
export interface ScheduleDetail {
  schedule: Schedule;
  myRole: ScheduleRole;
  companions: Companion[];
  places: Place[];
  expenses: Expense[];
  photos: Photo[];
}

// GET /api/map
export interface MapSummary {
  regions: { region: string; count: number; visited: boolean }[];
  covers: { region: string; imageData: string }[];
}

// GET /api/map/:region
export interface RegionPhotos {
  region: string;
  photos: { _id: string; imageData: string; schedule: string | null; canDelete: boolean }[];
  coverImage: string | null;
}

// GET /api/places/search
export interface PlaceSearchResult {
  placeName: string;
  address: string;
  category: string;
  lat: number;
  lng: number;
}

// 지도 컴포넌트(InteractiveMap)가 쓰는 지역별 기록
export interface MapRecord {
  region: string;
  images: string[];
  coverImage?: string;
  // 해당 지역에 완료된 일정이 있는지 여부 - 인터랙티브맵 색칠 조건으로 사용
  // (진행 중 일정만 있는 지역은 대표사진이 있어도 지도에 표시하지 않음)
  hasCompletedSchedule?: boolean;
}
