import type { Metadata } from "next";
import World from "@/components/World";
import { Chapter, Ext, Todo, Val } from "@/components/Bits";
import { cv, driverdash, ventures } from "@/content";

export const metadata: Metadata = { title: "Professional · Finn Vangronsveld" };

const chapters = [
  { id: "ventures", label: "Ventures" },
  { id: "driverdash", label: "DriverDash" },
  { id: "cv", label: "Experience & skills" },
];

export default function Professional() {
  return (
    <World character="professional" script="on the clock" lead="I run FlipForward, I'm building Skolio, and I built DriverDash to fix my own problem." chapters={chapters}>
      <Chapter id="ventures" n={1} kicker="Companies I run" title="Ventures">
        <div className="ventures" data-stagger>
          {ventures.map((v) => (
            <article key={v.name} className="venture">
              <div className="venture-top">
                <span className={`status mono ${v.status === "Active" ? "live" : "dev"}`}>{v.status}</span>
                <span className="mono dim">Since <Val v={v.since} /></span>
              </div>
              <h3>{v.name}</h3>
              <p className="venture-sum">{v.summary}</p>
              {v.body.map((b) => <p key={b} className="dim">{b}</p>)}
              <div className="venture-foot">
                <span className="mono">{v.role}</span>
                {"roleTodo" in v && v.roleTodo && <Todo>{v.roleTodo}</Todo>}
                <Ext href={v.link.href} className="pill solid">{v.link.label}</Ext>
              </div>
            </article>
          ))}
        </div>
      </Chapter>

      <Chapter id="driverdash" n={2} kicker={`Case study · ${driverdash.kind}`} title="DriverDash">
        <p className="prose big" data-reveal>{driverdash.summary}</p>
        <div className="story" data-stagger>
          {driverdash.story.map((s, i) => (
            <div key={s.heading} className="story-step">
              <span className="mono">Step {i + 1}</span>
              <h3>{s.heading}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
        <dl className="facts" data-reveal>
          <div><dt className="mono">Started</dt><dd><Val v={driverdash.started} /></dd></div>
          <div><dt className="mono">Stack</dt><dd><Val v={driverdash.stack} /></dd></div>
          <div><dt className="mono">Drivers</dt><dd><Val v={driverdash.users} /></dd></div>
          <div><dt className="mono">Live</dt><dd><Ext href={driverdash.link.href} className="inline-link">{driverdash.link.label}</Ext></dd></div>
        </dl>
      </Chapter>

      <Chapter id="cv" n={3} kicker={cv.headline} title="Experience">
        <p className="prose" data-reveal>{cv.profile}</p>
        <ol className="xp" data-stagger>
          {cv.experience.map((x) => (
            <li key={x.org + x.role}>
              <span className="mono t-date">{x.period}</span>
              <b>{x.org}</b>
              <span>{x.role}{x.detail ? ` · ${x.detail}` : ""}</span>
              {x.todo && <Todo>{x.todo}</Todo>}
            </li>
          ))}
        </ol>
        <div className="skills" data-stagger>
          {cv.skills.map((g) => (
            <div key={g.group} className="skill-group">
              <span className="mono">{g.group}</span>
              <ul>{g.items.map((i) => <li key={i}>{i}</li>)}</ul>
            </div>
          ))}
          <div className="skill-group">
            <span className="mono">Languages</span>
            <ul>{cv.languages.map((i) => <li key={i}>{i}</li>)}</ul>
          </div>
        </div>
        <div data-reveal>
          <a className="pill solid big-pill" href={cv.pdf} target="_blank" rel="noopener">Download CV (PDF) ↓</a>
        </div>
      </Chapter>
    </World>
  );
}
