import { projects } from "../content";
import { MaskHeading } from "./MaskHeading";
import { Project } from "./Project";
import { Reveal } from "./Reveal";

export function Work() {
  return (
    <section id="work" aria-labelledby="work-h" className="wrap pt-[var(--section-gap)]">
      <MaskHeading id="work-h">work</MaskHeading>
      <div className="cols mt-10 md:mt-16">
        <Reveal className="col-span-4 md:col-span-9 md:col-start-4" delay={0.15}>
          <ul className="border-b border-graphite">
            {projects.map((p) => (
              <li key={p.slug} className="border-t border-graphite">
                <Project project={p} />
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
