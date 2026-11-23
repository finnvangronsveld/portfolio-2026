import type { Metadata } from "next";
import World from "@/components/World";
import { Chapter, Ext, Val } from "@/components/Bits";
import { education } from "@/content";

export const metadata: Metadata = { title: "Education · Finn Vangronsveld" };

const chapters = [
  { id: "schools", label: "Schools" },
  { id: "projects", label: "School projects" },
];

export default function Education() {
  return (
    <World character="education" script="still learning" lead={education.intro} chapters={chapters}>
      <Chapter id="schools" n={1} kicker="2018 – now" title="Where I study">
        <ol className="schools" data-stagger>
          {education.schools.map((s) => (
            <li key={s.name}>
              <span className="mono t-date">{s.period}</span>
              <b>{s.name}</b>
              <span>{s.degree}</span>
              <span className="mono dim">{s.place}</span>
            </li>
          ))}
        </ol>
        <dl className="facts" data-reveal>
          <div><dt className="mono">Graduation & internship</dt><dd><Val v={education.graduation} /></dd></div>
        </dl>
      </Chapter>

      <Chapter id="projects" n={2} kicker={`${education.projects.length} projects`} title="Built for class">
        <div className="proj-grid" data-stagger>
          {education.projects.map((p) => (
            <article key={p.title} className="proj">
              <span className="mono proj-course">{p.course}</span>
              <h3>{p.title}</h3>
              <p>{p.summary}</p>
              <div className="proj-foot">
                {p.stack && <span className="mono dim">{p.stack}</span>}
                {p.href && <Ext href={p.href} className="proj-link">Visit</Ext>}
              </div>
            </article>
          ))}
        </div>
      </Chapter>
    </World>
  );
}
