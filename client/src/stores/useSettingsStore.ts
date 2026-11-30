import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Client State: การตั้งค่าของผู้ใช้บนเครื่องนี้
 *  - showOriginal แสดงต้นฉบับภาษาอังกฤษใต้คำแปล
 *  - theme ธีมมืด/สว่าง
 */
type Theme = "smoke" | "paper";

interface SettingsState {
  showOriginal: boolean;
  theme: Theme;
  toggleShowOriginal: () => void;
  toggleTheme: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      showOriginal: false,
      theme: "smoke",
      toggleShowOriginal: () => set((s) => ({ showOriginal: !s.showOriginal })),
      toggleTheme: () => set((s) => ({ theme: s.theme === "smoke" ? "paper" : "smoke" })),
    }),
    {
      name: "dlth-settings",
      version: 3,
      // เวอร์ชันเก่าใช้ชื่อธีมอื่น → ปรับให้เป็นธีมปัจจุบัน
      migrate: (persisted) => {
        const state = persisted as Partial<SettingsState>;
        return { showOriginal: state.showOriginal ?? false, theme: state.theme === "paper" ? "paper" : "smoke" } as SettingsState;
      },
    },
  ),
);
