import { currently } from "../content";
import { MaskHeading } from "./MaskHeading";
import { Reveal } from "./Reveal";

export function Currently() {
  if (currently.length === 0) return null;
  return (
    <section id="currently" aria-labelledby="currently-h" className="wrap pt-[var(--section-gap)]">
      <MaskHeading id="currently-h">currently</MaskHeading>
      <div className="cols mt-10 md:mt-16">
        <Reveal className="col-span-4 md:col-span-6 md:col-start-4" delay={0.15}>
          <dl className="grid grid-cols-[7rem_1fr] items-baseline gap-y-3 md:grid-cols-[9rem_1fr]">
            {currently.map((row) => (
              <div key={row.label} className="contents">
                <dt className="label">{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  );
}
