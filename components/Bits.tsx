import type { Maybe } from "@/content";

/** A visible gap for information Finn still has to give. Never a guess. */
export function Todo({ children }: { children: React.ReactNode }) {
  return <span className="todo" title="Still to fill in">TODO · {children}</span>;
}

export function Val({ v }: { v: Maybe }) {
  return "value" in v ? <>{v.value}</> : <Todo>{v.todo}</Todo>;
}

/** Chapter wrapper: big masked title, kicker and number. */
export function Chapter({ id, n, kicker, title, children }: { id: string; n: number; kicker: string; title: string; children: React.ReactNode }) {
  return (
    <section className="chapter" id={id} aria-labelledby={`${id}-t`}>
      <div className="ch-head">
        <span className="ch-num mono">0{n}</span>
        <span className="ch-kicker mono">{kicker}</span>
      </div>
      <h2 className="ch-title" id={`${id}-t`}>
        {title.split(" ").map((w, i) => (
          <span key={i} className="mask"><span className="w">{w}</span></span>
        ))}
      </h2>
      {children}
    </section>
  );
}

export function Ext({ href, children, className = "pill" }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {children} ↗
    </a>
  );
}
