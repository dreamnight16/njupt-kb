export function formatDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function formatRelative(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const diff = Date.now() - date.getTime();
  const days = Math.floor(diff / 86400000);
  if (days < 1) return "今天";
  if (days < 30) return days + " 天前";
  if (days < 365) return Math.floor(days / 30) + " 个月前";
  return Math.floor(days / 365) + " 年前";
}

export function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1024 / 1024).toFixed(1) + " MB";
}

export const RESOURCE_TYPES = [
  { value: "exam", label: "试卷" },
  { value: "ppt", label: "课件" },
  { value: "note", label: "笔记" },
  { value: "review", label: "复习资料" },
  { value: "lab_report", label: "实验报告" },
  { value: "textbook", label: "教材" },
  { value: "code", label: "代码" },
  { value: "other", label: "其他" },
] as const;

export function typeLabel(value: string): string {
  return RESOURCE_TYPES.find((item) => item.value === value)?.label ?? value;
}
