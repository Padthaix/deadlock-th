import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Client State: ตัวตนบนเครื่องนี้ (บันทึกลง LocalStorage)
 *  - adminKey รหัสผู้ดูแล ใช้อนุมัติคำแปลและแก้ข้อมูลในหน้า /manage
 *  - authorName ชื่อที่ใช้ตอนเสนอคำแปล (จำไว้ จะได้ไม่ต้องพิมพ์ทุกครั้ง)
 */
interface AuthState {
  adminKey: string | null;
  authorName: string;
  setAdminKey: (key: string) => void;
  logout: () => void;
  setAuthorName: (name: string) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      adminKey: null,
      authorName: "",
      setAdminKey: (key) => set({ adminKey: key }),
      logout: () => set({ adminKey: null }),
      setAuthorName: (name) => set({ authorName: name }),
    }),
    { name: "dlth-auth" },
  ),
);
