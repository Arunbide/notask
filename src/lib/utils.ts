import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string) {
  return format(new Date(date), "MMM d, yyyy");
}

export function toDateInputValue(date: Date | string | null | undefined) {
  if (!date) return "";

  if (typeof date === "string") {
    const match = date.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getRelativeDateInputValue(daysFromToday: number) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + daysFromToday);
  return toDateInputValue(date);
}

export function formatRelativeDate(date: Date | string) {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export const STATUS_OPTIONS = [
  { value: "todo", label: "To Do", color: "#94a3b8" },
  { value: "in_progress", label: "In Progress", color: "#f59e0b" },
  { value: "in_review", label: "In Review", color: "#8b5cf6" },
  { value: "done", label: "Done", color: "#10b981" },
] as const;

export const PRIORITY_OPTIONS = [
  { value: "low", label: "Low", color: "#94a3b8" },
  { value: "medium", label: "Medium", color: "#f59e0b" },
  { value: "high", label: "High", color: "#f97316" },
  { value: "urgent", label: "Urgent", color: "#ef4444" },
] as const;

export type TaskStatus = (typeof STATUS_OPTIONS)[number]["value"];
export type TaskPriority = (typeof PRIORITY_OPTIONS)[number]["value"];

export function getStatusConfig(status: string) {
  return STATUS_OPTIONS.find((s) => s.value === status) ?? STATUS_OPTIONS[0];
}

export function getPriorityConfig(priority: string) {
  return (
    PRIORITY_OPTIONS.find((p) => p.value === priority) ?? PRIORITY_OPTIONS[1]
  );
}
