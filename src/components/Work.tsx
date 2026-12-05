import { projects } from "../content";
import { Project } from "./Project";
import { Reveal } from "./Reveal";

export function Work() {
  return (
    <section id="work" aria-labelledby="work-h" className="wrap cols pt-[var(--section-gap)]">
      <Reveal className="col-span-4 md:col-span-3">
        <h2 id="work-h" className="label">
          work
        </h2>
      </Reveal>
      <Reveal className="col-span-4 mt-8 md:col-span-9 md:col-start-4 md:mt-0" delay={0.08}>
        <ul className="border-b border-graphite">
          {projects.map((p) => (
            <li key={p.slug} className="border-t border-graphite">
              <Project project={p} />
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
