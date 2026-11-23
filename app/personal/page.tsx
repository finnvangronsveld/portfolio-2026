import type { Metadata } from "next";
import World from "@/components/World";
import Gallery from "@/components/Gallery";
import { Chapter, Ext, Todo, Val } from "@/components/Bits";
import { atlaz, photography, photos, scouts, travel } from "@/content";

export const metadata: Metadata = { title: "Personal · Finn Vangronsveld" };

const chapters = [
  { id: "atlaz", label: "ATLAZ" },
  { id: "scouts", label: "Scouts" },
  { id: "travel", label: "Travel" },
  { id: "photos", label: "Photography" },
];

export default function Personal() {
  return (
    <World character="personal" script="off the clock" lead="Hardstyle as ATLAZ, leader at Scouts en Gidsen Retie, and a habit of collecting places." chapters={chapters}>
      <Chapter id="atlaz" n={1} kicker={`DJ & producer · ${atlaz.genre}`} title="ATLAZ">
        <div className="split">
          <div className="prose" data-reveal>
            {atlaz.intro.map((p) => <p key={p}>{p}</p>)}
            <p className="dim">{atlaz.sound}</p>
            <div className="pills">
              {atlaz.socials.map((s) => <Ext key={s.href} href={s.href}>{s.label}</Ext>)}
              <Ext href={atlaz.website.href} className="pill solid">{atlaz.website.label}</Ext>
            </div>
            <p className="mono dim">Bookings · {atlaz.bookings}</p>
          </div>
          <ol className="timeline" data-stagger>
            {atlaz.milestones.map((m) => (
              <li key={m.title}>
                <span className="mono t-date">{m.date}</span>
                <b>{m.title}</b>
                <span>{m.detail}</span>
                {m.todo && <Todo>{m.todo}</Todo>}
              </li>
            ))}
          </ol>
        </div>
        <div className="anthem" data-reveal>
          <span className="mono">Official anthem</span>
          <b>&ldquo;Our Sound&rdquo;</b>
          <span>Festibal 2026 Anthem</span>
        </div>
      </Chapter>

      <Chapter id="scouts" n={2} kicker={`${scouts.group} · since ${scouts.since}`} title="Scouts leader">
        <div className="prose" data-reveal>
          <p className="big">{scouts.intro}</p>
          <dl className="facts">
            <div><dt className="mono">Group</dt><dd>{scouts.group}</dd></div>
            <div><dt className="mono">Since</dt><dd>{scouts.since}</dd></div>
            <div><dt className="mono">Branch</dt><dd><Val v={scouts.branch} /></dd></div>
            <div><dt className="mono">Highlights</dt><dd><Val v={scouts.highlights} /></dd></div>
          </dl>
        </div>
      </Chapter>

      <Chapter id="travel" n={3} kicker="Passport stamps" title="On the road">
        <p className="prose big" data-reveal>{travel.intro}</p>
        <ul className="trips" data-stagger>
          {travel.trips.map((t) => (
            <li key={t.where}><span className="mono">{t.when}</span><b>{t.where}</b></li>
          ))}
        </ul>
      </Chapter>

      <Chapter id="photos" n={4} kicker={`${photos.length} favourites`} title="Through my lens">
        <p className="prose" data-reveal>{photography.intro}</p>
      </Chapter>
      <Gallery photos={photos} />
    </World>
  );
}
