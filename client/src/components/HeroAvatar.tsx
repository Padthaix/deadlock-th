import { useState } from "react";

interface Props {
  name: string;
  imageUrl: string | null;
  colorHex?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
}

const sizes = { xs: "size-6", sm: "size-9", md: "size-12", lg: "size-20", xl: "size-28" } as const;

/** รูปฮีโร่ (จาก Deadlock API) ถ้าโหลดไม่ได้จะแสดงอักษรย่อแทน */
export function HeroAvatar({ name, imageUrl, colorHex = "#888888", size = "sm" }: Props) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(/[\s&]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

  return (
    <div
      className={`${sizes[size]} shrink-0 overflow-hidden rounded-full border-2 bg-base-300`}
      style={{ borderColor: colorHex }}
      title={name}
    >
      {imageUrl && !failed ? (
        <img
          src={imageUrl}
          alt={name}
          loading="lazy"
          className="size-full object-cover object-top"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="flex size-full items-center justify-center text-xs font-semibold text-base-content/70">
          {initials}
        </span>
      )}
    </div>
  );
}

export function ItemIcon({ name, imageUrl }: { name: string; imageUrl: string | null }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-neutral" title={name}>
      {imageUrl && !failed ? (
        <img src={imageUrl} alt={name} loading="lazy" className="size-7 object-contain" onError={() => setFailed(true)} />
      ) : (
        <span className="text-xs font-bold">{name.slice(0, 2)}</span>
      )}
    </div>
  );
}
