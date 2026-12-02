// schedules.ts - 일정 · 일행 API

import { request } from "./client";
import type { Companion, Schedule, ScheduleDetail } from "./types";

export interface ScheduleInput {
  title?: string;
  region?: string;
  startDate?: string; // "YYYY-MM-DD"
  endDate?: string;
  status?: "planning" | "completed";
}

// 내 일정 + 공유받은 일정
export function getSchedules(q?: string) {
  const query = q ? `?q=${encodeURIComponent(q)}` : "";
  return request<Schedule[]>("GET", `/api/schedules${query}`);
}

export function createSchedule(input: ScheduleInput) {
  return request<Schedule>("POST", "/api/schedules", input);
}

// 일정 + 일행 · 장소 · 가계부 · 사진 + 내 역할
export function getSchedule(id: string) {
  return request<ScheduleDetail>("GET", `/api/schedules/${id}`);
}

export function updateSchedule(id: string, input: ScheduleInput) {
  return request<Schedule>("PUT", `/api/schedules/${id}`, input);
}

export function deleteSchedule(id: string) {
  return request<{ message: string }>("DELETE", `/api/schedules/${id}`);
}

export function copySchedule(id: string) {
  return request<Schedule>("POST", `/api/schedules/${id}/copy`);
}

export function addCompanion(id: string, username: string, role: "read" | "edit") {
  return request<Companion>("POST", `/api/schedules/${id}/companions`, { username, role });
}

export function removeCompanion(id: string, userId: string) {
  return request<{ message: string }>("DELETE", `/api/schedules/${id}/companions/${userId}`);
}
