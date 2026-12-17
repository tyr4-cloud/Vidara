import Link from "next/link";
import { IconLink, IconPhoto, IconVideo } from "@tabler/icons-react";

type Tab = "video" | "photo" | "link";

export default function UploadTabs({ active }: { active: Tab }) {
  const tab = (key: Tab, href: string, label: string, Icon: typeof IconVideo) => (
    <Link
      href={href}
      aria-current={active === key ? "page" : undefined}
      className={`flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition ${
        active === key ? "bg-accent text-white" : "bg-surface-2 hover:bg-fg/10"
      }`}
    >
      <Icon size={17} />
      {label}
    </Link>
  );
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {tab("video", "/upload", "Video", IconVideo)}
      {tab("photo", "/upload/photo", "Foto", IconPhoto)}
      {tab("link", "/upload/link", "Dari link", IconLink)}
    </div>
  );
}
