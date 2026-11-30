import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { KeyRound } from "lucide-react";
import { useAdminLogin } from "../features/suggestions/hooks";
import { errorMessage } from "../lib/api";
import { useAuthStore } from "../stores/useAuthStore";

/** หน้าที่แก้ข้อมูลโดยตรงได้ → ต้องใส่รหัสผู้ดูแลก่อน */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const adminKey = useAuthStore((s) => s.adminKey);
  if (adminKey) return <>{children}</>;
  return <AdminLogin />;
}

function AdminLogin() {
  const login = useAdminLogin();
  const [key, setKey] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (key.trim()) login.mutate(key.trim());
  };

  return (
    <div className="max-w-md">
      <h1 className="text-3xl font-bold">สำหรับผู้ดูแล</h1>
      <p className="measure mt-2 text-base-content/70">
        หน้านี้ใช้ตรวจและอนุมัติคำแปลที่ผู้เล่นเสนอเข้ามา รวมถึงแก้ไขแพตช์โดยตรง ต้องใช้รหัสผู้ดูแลก่อน
      </p>
      <p className="measure mt-2 text-sm text-base-content/60">
        อยากช่วยแปล? เปิด{" "}
        <Link to="/patches" className="text-link">
          หน้าแพตช์
        </Link>{" "}
        แล้วกด "เสนอคำแปล" ที่บรรทัดไหนก็ได้ ผู้ดูแลจะตรวจก่อนเผยแพร่
      </p>
      <form onSubmit={submit} className="mt-6 space-y-3">
        <label className="input w-full">
          <KeyRound className="size-4 opacity-60" aria-hidden />
          <input type="password" autoComplete="current-password" placeholder="รหัสผู้ดูแล" aria-label="รหัสผู้ดูแล" value={key} onChange={(e) => setKey(e.target.value)} />
        </label>
        {login.isError && <p className="text-sm text-error">{errorMessage(login.error)}</p>}
        <button type="submit" className="btn btn-primary" disabled={login.isPending || !key.trim()}>
          {login.isPending && <span className="loading loading-spinner loading-sm" />}
          เข้าสู่ระบบผู้ดูแล
        </button>
      </form>
    </div>
  );
}
