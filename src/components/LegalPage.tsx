import { SITE } from "@/lib/site";

export default function LegalPage({ title, children, dated = true }: { title: string; children: React.ReactNode; dated?: boolean }) {
  return (
    <article className="glass mx-auto w-full max-w-3xl rounded-2xl p-5 text-sm leading-relaxed sm:p-8 [&_a]:text-accent [&_a]:underline [&_h2]:mb-2 [&_h2]:mt-6 [&_h2]:text-base [&_h2]:font-semibold [&_li]:mb-1 [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5">
      <h1 className="mb-1 text-2xl font-bold tracking-[-0.04em]">{title}</h1>
      {dated && <p className="muted !mb-6 text-xs">Terakhir diperbarui: {SITE.policyDate}</p>}
      {children}
    </article>
  );
}
