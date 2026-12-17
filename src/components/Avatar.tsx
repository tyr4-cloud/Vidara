import { gradientFor } from "@/lib/format";

export default function Avatar({ name, url, size = 40 }: { name: string; url: string | null; size?: number }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span
      className="grid shrink-0 place-items-center rounded-full font-semibold uppercase text-white"
      style={{ width: size, height: size, background: gradientFor(name), fontSize: size * 0.38 }}
    >
      {name.slice(0, 2)}
    </span>
  );
}
