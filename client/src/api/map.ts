// map.ts - 나만의 지도 API

import { request } from "./client";
import type { MapSummary, RegionPhotos } from "./types";
import type { MapRecord } from "../components/pages/mymap/MyMapPage";

export function getMap() {
  return request<MapSummary>("GET", "/api/map");
}

export function getRegion(region: string) {
  return request<RegionPhotos>("GET", `/api/map/${encodeURIComponent(region)}`);
}

export function putCover(region: string, imageData: string) {
  return request<{ region: string; imageData: string }>(
    "PUT",
    `/api/map/covers/${encodeURIComponent(region)}`,
    { imageData },
  );
}

// 지도 컴포넌트(InteractiveMap)가 쓰는 형태로 변환
// 대표사진은 다녀온 지역(visited)에만 칠해짐
export async function getMapRecords(): Promise<{ records: MapRecord[]; visitedCount: number }> {
  const map = await getMap();
  const records: MapRecord[] = map.regions.map((r) => ({
    region: r.region,
    images: [],
    coverImage: map.covers.find((c) => c.region === r.region)?.imageData,
    hasCompletedSchedule: r.visited,
  }));
  const visitedCount = map.regions.filter((r) => r.visited).length;
  return { records, visitedCount };
}
