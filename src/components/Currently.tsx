import { currently } from "../content";
import { Reveal } from "./Reveal";

export function Currently() {
  if (currently.length === 0) return null;
  return (
    <section id="currently" aria-labelledby="currently-h" className="wrap cols items-baseline pt-[var(--section-gap)]">
      <Reveal className="col-span-4 md:col-span-3">
        <h2 id="currently-h" className="label">
          currently
        </h2>
      </Reveal>
      <Reveal className="col-span-4 mt-8 md:col-span-6 md:col-start-4 md:mt-0" delay={0.08}>
        <dl className="grid grid-cols-[7rem_1fr] items-baseline gap-y-3 md:grid-cols-[9rem_1fr]">
          {currently.map((row) => (
            <div key={row.label} className="contents">
              <dt className="label">{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      </Reveal>
    </section>
  );
}
