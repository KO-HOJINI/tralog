// places.ts - 타임라인 장소 · 장소 검색 API

import { request } from "./client";
import type { Place, PlaceSearchResult } from "./types";

export interface PlaceInput {
  day?: number;
  visitTime?: string;
  placeName?: string;
  memo?: string;
  lat?: number;
  lng?: number;
}

export function createPlace(scheduleId: string, input: PlaceInput) {
  return request<Place>("POST", `/api/schedules/${scheduleId}/places`, input);
}

export function updatePlace(id: string, input: PlaceInput) {
  return request<Place>("PUT", `/api/places/${id}`, input);
}

export function deletePlace(id: string) {
  return request<{ message: string }>("DELETE", `/api/places/${id}`);
}

// 네이버 지역 검색 (서버가 중계)
export function searchPlaces(query: string) {
  return request<PlaceSearchResult[]>("GET", `/api/places/search?query=${encodeURIComponent(query)}`);
}
