import { useEffect, useState } from "react";
import { usePatches } from "../features/patches/hooks";
import { PatchRow } from "../components/PatchRow";
import { ErrorAlert } from "../components/ErrorAlert";
import { EmptyState } from "../components/EmptyState";
import { PatchListSkeleton } from "../components/Skeletons";

/** Items Master Page: รายการแพตช์ทั้งหมด ค้นหาได้ทั้งชื่อแพตช์และข้อความในแพตช์ */
export function PatchListPage() {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");

  // หน่วงการค้นหา 300ms ไม่ให้ยิง API ทุกครั้งที่กดคีย์
  useEffect(() => {
    const t = window.setTimeout(() => setSearch(input.trim()), 300);
    return () => window.clearTimeout(t);
  }, [input]);

  const { data, isLoading, isError, error, refetch, isFetching } = usePatches({ search: search || undefined, status: "PUBLISHED" });

  return (
    <div>
      <h1 className="text-4xl">แพตช์ทั้งหมด</h1>
      <div className="mt-6 max-w-xl">
        <label htmlFor="patch-search" className="text-sm text-base-content/70">
          ค้นหาชื่อฮีโร่ ไอเทม หรือคำในแพตช์ ได้ทั้งไทยและอังกฤษ
        </label>
        <div className="relative mt-1">
          <input
            id="patch-search"
            type="search"
            className="input input-lg w-full"
            placeholder="เช่น Warden, คูลดาวน์, Mid-Boss"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          {isFetching && !isLoading && <span className="loading loading-spinner loading-sm absolute right-4 top-1/2 -translate-y-1/2" />}
        </div>
      </div>

      <div className="mt-6">
        {isLoading ? (
          <PatchListSkeleton count={4} />
        ) : isError ? (
          <ErrorAlert error={error} onRetry={() => void refetch()} />
        ) : data && data.length > 0 ? (
          <>
            {search && <p className="text-sm text-base-content/60">เจอ {data.length} แพตช์ที่มีคำว่า “{search}”</p>}
            <ul>
              {data.map((p) => (
                <PatchRow key={p.id} patch={p} />
              ))}
            </ul>
          </>
        ) : (
          <EmptyState title={search ? `ไม่มีแพตช์ที่มีคำว่า “${search}”` : "ยังไม่มีแพตช์ที่เผยแพร่"}>
            {search && "ลองสะกดชื่อฮีโร่เป็นภาษาอังกฤษ หรือใช้คำที่สั้นลง"}
          </EmptyState>
        )}
      </div>
    </div>
  );
}
