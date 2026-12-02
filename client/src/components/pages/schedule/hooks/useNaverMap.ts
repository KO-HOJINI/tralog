// useNaverMap.ts - 네이버 지도 커스텀 훅
// 네이버 Maps API 스크립트를 동적 로드하고,
// 장소 마커 + 일차별 이동 경로(폴리라인)를 지도 위에 그림
//
// ※ 이 파일 전체 AI 도움
// 네이버 지도 SDK는 window.naver.maps 네임스페이스 사용
// TypeScript 전역 타입 선언(declare global), 스크립트 동적 로드 후 콜백 초기화,
// useRef로 지도/마커 인스턴스 관리 등을 AI 도움으로 작성

import { useEffect, useRef, useCallback } from "react";
import { NAVER_MAP_CLIENT_ID } from "../../../../config/api";
import { type PlaceMarker } from "../NaverMapContainer";

// 네이버 지도 SDK 타입 선언 (※ AI 도움)
interface NaverMap {
  setCenter: (latlng: NaverLatLng) => void;
  fitBounds: (bounds: NaverLatLngBounds, margin?: { top: number; right: number; bottom: number; left: number }) => void;
}
interface NaverLatLngBounds {
  extend: (latlng: NaverLatLng) => NaverLatLngBounds;
}
interface NaverLatLng {
  lat(): number;
  lng(): number;
}
interface NaverMarker {
  setMap: (map: NaverMap | null) => void;
}
interface NaverInfoWindow {
  open: (map: NaverMap, marker: NaverMarker) => void;
  close: () => void;
}
interface NaverPolyline {
  setMap: (map: NaverMap | null) => void;
}

// window 전역 객체에 naver 속성 추가 (SDK 로드 후 생성됨)
declare global {
  interface Window {
    naver: {
      maps: {
        Map: new (element: HTMLElement, options: object) => NaverMap;
        LatLng: new (lat: number, lng: number) => NaverLatLng;
        LatLngBounds: new () => NaverLatLngBounds;
        Marker: new (options: object) => NaverMarker;
        InfoWindow: new (options: object) => NaverInfoWindow;
        Polyline: new (options: object) => NaverPolyline;
        Event: {
          addListener: (
            target: object,
            event: string,
            handler: () => void,
          ) => void;
        };
        MapTypeId: { NORMAL: string };
      };
    };
  }
}

interface UseNaverMapProps {
  places: PlaceMarker[];
  centerLat: number;
  centerLng: number;
}

// 일차별 색상 (1일차=teal, 2일차=amber, ...)
const DAY_COLORS = [
  "#0d9488",
  "#f59e0b",
  "#6366f1",
  "#ec4899",
  "#10b981",
  "#8b5cf6",
  "#ef4444",
];

export function useNaverMap({
  places,
  centerLat,
  centerLng,
}: UseNaverMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<NaverMap | null>(null);
  const markersRef = useRef<NaverMarker[]>([]);
  const polylinesRef = useRef<NaverPolyline[]>([]);
  const infoWindowRef = useRef<NaverInfoWindow | null>(null);
  const scriptLoadedRef = useRef(false);
  const fittedRef = useRef(false); // 처음 불러온 장소로 지도 범위를 맞췄는지 (이후 추가/삭제에는 지도를 움직이지 않음)

  // 마커/경로 다시 그리기 - 기존 것 모두 지우고 장소 목록 재렌더 (※ AI 도움)
  // useCallback으로 places 바뀔 때만 함수 재생성
  const renderMarkersAndLines = useCallback(() => {
    const naver = window.naver;
    if (!naver || !mapInstanceRef.current) return;

    // 기존 마커와 폴리라인 제거
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
    if (infoWindowRef.current) infoWindowRef.current.close();

    // 좌표 있는 장소만 필터링 후 시간 순 정렬
    const validPlaces = places.filter((p) => p.lat && p.lng);
    if (validPlaces.length === 0) return;

    const sortedPlaces = [...validPlaces].sort((a, b) => {
      const dayDiff = a.day_number - b.day_number;
      return dayDiff !== 0 ? dayDiff : a.visit_time.localeCompare(b.visit_time);
    });

    const dayCounts = new Map<number, number>();

    // 장소마다 번호 마커 생성 (일차별 색상 구분)
    sortedPlaces.forEach((place) => {
      const position = new naver.maps.LatLng(place.lat!, place.lng!);
      const color = DAY_COLORS[(place.day_number - 1) % DAY_COLORS.length];
      const dayIndex = (dayCounts.get(place.day_number) ?? 0) + 1;
      dayCounts.set(place.day_number, dayIndex);

      const marker = new naver.maps.Marker({
        position,
        map: mapInstanceRef.current!,
        icon: {
          content: `
            <div style="
              display:flex; align-items:center; justify-content:center;
              width:26px; height:26px; border-radius:50%;
              background:${color}; color:white;
              font-size:12px; font-weight:bold;
              border: 2px solid white;
              box-shadow: 0 2px 4px rgba(0,0,0,0.2);
              cursor:pointer;
            ">${dayIndex}</div>`,
          anchor: new naver.maps.LatLng(13, 13),
        },
        title: place.place_name,
      });

      // 마커 클릭 시 장소 이름 + 방문 시간을 띄우는 인포윈도우
      const infoWindow = new naver.maps.InfoWindow({
        content: `
          <div style="
            padding: 8px 12px; border-radius: 8px; font-size: 12px; font-weight: bold;
            color: #333; background: white; box-shadow: 0 2px 6px rgba(0,0,0,0.1);
          ">
            <span style="color:${color}; margin-right:4px;">${place.day_number}일차</span>
            ${place.visit_time} · ${place.place_name}
          </div>`,
        borderWidth: 0,
        backgroundColor: "transparent",
        disableAnchor: true,
      });

      naver.maps.Event.addListener(marker, "click", () => {
        if (infoWindowRef.current) infoWindowRef.current.close();
        infoWindow.open(mapInstanceRef.current!, marker);
        infoWindowRef.current = infoWindow;
      });

      markersRef.current.push(marker);
    });

    // 처음 장소가 들어왔을 때 모든 마커가 보이게 지도 범위 조정 (장소 1개면 그 위치로 이동만)
    if (!fittedRef.current) {
      fittedRef.current = true;
      if (sortedPlaces.length === 1) {
        mapInstanceRef.current.setCenter(
          new naver.maps.LatLng(sortedPlaces[0].lat!, sortedPlaces[0].lng!),
        );
      } else {
        const bounds = new naver.maps.LatLngBounds();
        sortedPlaces.forEach((p) => bounds.extend(new naver.maps.LatLng(p.lat!, p.lng!)));
        mapInstanceRef.current.fitBounds(bounds, { top: 60, right: 60, bottom: 60, left: 60 });
      }
    }

    // 같은 일차 장소들을 선으로 연결 (이동 경로 표시)
    const uniqueDays = Array.from(
      new Set(sortedPlaces.map((p) => p.day_number)),
    );
    uniqueDays.forEach((day) => {
      const dayPlaces = sortedPlaces.filter((p) => p.day_number === day);
      if (dayPlaces.length < 2) return;

      const color = DAY_COLORS[(day - 1) % DAY_COLORS.length];
      const polyline = new naver.maps.Polyline({
        map: mapInstanceRef.current!,
        path: dayPlaces.map((p) => new naver.maps.LatLng(p.lat!, p.lng!)),
        strokeColor: color,
        strokeWeight: 3,
        strokeOpacity: 0.8,
        strokeStyle: "shortdash",
      });
      polylinesRef.current.push(polyline);
    });
  }, [places]);

  // 지도 초기화 - SDK 스크립트를 <head>에 동적 추가, 로드 완료 시 지도 생성 (※ AI 도움)
  // 이미 로드돼 있으면 바로 초기화
  useEffect(() => {
    const initMap = () => {
      if (!mapRef.current || mapInstanceRef.current) return;
      mapInstanceRef.current = new window.naver.maps.Map(mapRef.current, {
        center: new window.naver.maps.LatLng(centerLat, centerLng),
        zoom: 12,
        mapTypeId: window.naver.maps.MapTypeId.NORMAL,
      });
      renderMarkersAndLines();
    };

    // SDK 이미 로드됐으면 바로 초기화
    if (window.naver?.maps) {
      initMap();
      return;
    }
    if (scriptLoadedRef.current) return;

    scriptLoadedRef.current = true;
    if (!NAVER_MAP_CLIENT_ID) return;

    // SDK 스크립트 태그 동적 생성 후 추가
    const script = document.createElement("script");
    script.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${NAVER_MAP_CLIENT_ID}`;
    script.async = true;
    script.onload = initMap;
    document.head.appendChild(script);
  }, [centerLat, centerLng, renderMarkersAndLines]);

  // 지역(중심 좌표)이 바뀌면 이미 생성된 지도를 새 중심으로 이동
  // (init은 지도 인스턴스가 있으면 early return 하므로 여기서 별도로 setCenter)
  useEffect(() => {
    if (mapInstanceRef.current && window.naver?.maps && !fittedRef.current) {
      mapInstanceRef.current.setCenter(
        new window.naver.maps.LatLng(centerLat, centerLng),
      );
    }
  }, [centerLat, centerLng]);

  // 장소 목록 바뀌면 마커 다시 그리기
  useEffect(() => {
    if (mapInstanceRef.current && window.naver?.maps) {
      renderMarkersAndLines();
    }
  }, [renderMarkersAndLines]);

  return { mapRef };
}
