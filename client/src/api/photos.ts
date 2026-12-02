// photos.ts - 사진 API
// scheduleId가 있으면 일정 사진, 없으면 나만의 지도 개인 사진

import { request } from "./client";
import type { Photo } from "./types";

export function uploadPhoto(input: { scheduleId?: string; region: string; imageData: string }) {
  return request<Photo>("POST", "/api/photos", input);
}

export function deletePhoto(id: string) {
  return request<{ message: string }>("DELETE", `/api/photos/${id}`);
}

// 파일을 base64 문자열로 변환 (※ AI 도움 - FileReader 사용법)
export function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
