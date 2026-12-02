// expenses.ts - 가계부 API

import { request } from "./client";
import type { Expense } from "./types";

export interface ExpenseInput {
  category: string;
  detail: string;
  amount: number;
  day?: number | null;
}

export function createExpense(scheduleId: string, input: ExpenseInput) {
  return request<Expense>("POST", `/api/schedules/${scheduleId}/expenses`, input);
}

export function deleteExpense(id: string) {
  return request<{ message: string }>("DELETE", `/api/expenses/${id}`);
}
