/** query key กลางของ TanStack Query (ใช้ตอน invalidate หลัง CRUD) */
export const queryKeys = {
  overview: ["overview"] as const,
  patches: {
    all: ["patches"] as const,
    list: (filters: { search?: string; status?: string }) => ["patches", "list", filters] as const,
    detail: (id: number) => ["patches", "detail", id] as const,
  },
  heroes: {
    all: ["heroes"] as const,
    detail: (id: number) => ["heroes", "detail", id] as const,
    stats: (id: number) => ["heroes", "stats", id] as const,
  },
  items: ["items"] as const,
  syncStatus: ["sync", "status"] as const,
  suggestions: {
    all: ["suggestions"] as const,
    list: (status: string) => ["suggestions", status] as const,
  },
};
