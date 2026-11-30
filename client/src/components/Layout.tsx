import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from "react-router";
import { useSettingsStore } from "../stores/useSettingsStore";
import { Toaster } from "./Toaster";

const links = [
  { to: "/patches", label: "แพตช์" },
  { to: "/heroes", label: "ฮีโร่" },
  { to: "/manage", label: "ทีมแปล" },
];

export function Layout() {
  const theme = useSettingsStore((s) => s.theme);
  const toggleTheme = useSettingsStore((s) => s.toggleTheme);
  const showOriginal = useSettingsStore((s) => s.showOriginal);
  const toggleShowOriginal = useSettingsStore((s) => s.toggleShowOriginal);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // ปิดเมนูมือถือเมื่อเปลี่ยนหน้า
  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setMenuOpen(false);
  }

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `py-1 underline-offset-[0.4em] decoration-2 hover:text-base-content ${isActive ? "text-base-content underline decoration-primary" : "text-base-content/65"}`;

  return (
    <div className="flex min-h-screen flex-col bg-base-100 text-base-content">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-content">
        ข้ามไปเนื้อหา
      </a>
      <header className="border-b border-base-content/10">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-baseline gap-2" aria-label="Deadlock ฉบับภาษาไทย หน้าแรก">
            <span className="font-serif text-2xl font-bold">Deadlock</span>
            <span className="text-sm text-base-content/60">ฉบับภาษาไทย</span>
          </Link>
          <nav aria-label="เมนูหลัก" className="hidden gap-6 md:flex">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={navClass}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto hidden items-center gap-5 md:flex">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-base-content/70">
              <input type="checkbox" className="toggle toggle-xs toggle-primary" checked={showOriginal} onChange={toggleShowOriginal} />
              ต้นฉบับอังกฤษ
            </label>
            <button type="button" onClick={toggleTheme} className="text-sm text-base-content/70 hover:text-base-content">
              {theme === "smoke" ? "โหมดสว่าง" : "โหมดมืด"}
            </button>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm ml-auto md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? "ปิด" : "เมนู"}
          </button>
        </div>
        {menuOpen && (
          <div id="mobile-menu" className="space-y-4 border-t border-base-content/10 px-4 py-4 md:hidden">
            <nav aria-label="เมนูหลัก" className="flex flex-col gap-2 text-lg">
              {links.map((l) => (
                <NavLink key={l.to} to={l.to} className={navClass}>
                  {l.label}
                </NavLink>
              ))}
            </nav>
            <div className="flex items-center gap-6 text-sm">
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" className="toggle toggle-xs toggle-primary" checked={showOriginal} onChange={toggleShowOriginal} />
                ต้นฉบับอังกฤษ
              </label>
              <button type="button" onClick={toggleTheme}>
                {theme === "smoke" ? "โหมดสว่าง" : "โหมดมืด"}
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <Outlet />
      </main>

      <footer className="border-t border-base-content/10">
        <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-base-content/55 sm:px-6">
          <p className="measure">
            เว็บแฟนเมดของชุมชนผู้เล่น Deadlock ชาวไทย ไม่เกี่ยวข้องกับ Valve
          </p>
          <p className="measure mt-2">
            แพตช์ ฮีโร่ และไอเทมดึงจาก{" "}
            <a className="text-link" href="https://deadlock-api.com" target="_blank" rel="noreferrer">
              Deadlock API
            </a>{" "}
            แพตช์ใหม่ดึงจาก Steam และแปลอัตโนมัติทุก 30 นาที บรรทัดที่มีป้าย "แปลอัตโนมัติ" ยังไม่มีคนตรวจ Deadlock เป็นเครื่องหมายการค้าของ Valve Corporation
          </p>
        </div>
      </footer>
      <Toaster />
      <ScrollRestoration />
    </div>
  );
}
