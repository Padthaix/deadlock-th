import { Link } from "react-router";

export function NotFoundPage({ message = "ไม่มีหน้านี้ในเว็บ" }: { message?: string }) {
  return (
    <div className="py-16">
      <p className="display text-base-content/30">404</p>
      <h1 className="mt-2 text-2xl">{message}</h1>
      <p className="mt-2 text-base-content/70">ลิงก์อาจพิมพ์ผิด หรือข้อมูลถูกลบไปแล้ว</p>
      <Link to="/" className="btn btn-primary mt-6">
        กลับหน้าแรก
      </Link>
    </div>
  );
}
