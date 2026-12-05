import { useId, useState } from "react";
import * as m from "motion/react-m";
import { useReducedMotion } from "motion/react";
import type { Project as P } from "../content";
import { dur, move, settle } from "../motion";

/**
 * One row of the work index. Opens in place into a small spread: no page change.
 * The panel's height is animated (one short-lived element), its content only fades.
 */
export function Project({ project }: { project: P }) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const id = useId();
  const buttonId = `${id}-button`;
  const panelId = `${id}-panel`;

  return (
    <article id={`work-${project.slug}`}>
      <h3>
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="group grid w-full cursor-pointer grid-cols-[1fr_auto] items-baseline gap-x-6 py-7 text-left md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto] md:py-9"
        >
          <span className="serif text-h2 font-[350]">{project.title}</span>
          <span className="col-span-2 row-start-2 mt-3 text-small text-muted transition-colors duration-[var(--dur-micro)] group-hover:text-bone md:col-span-1 md:col-start-2 md:row-start-1 md:mt-0">
            {project.summary}
          </span>
          <span className="col-start-2 row-start-1 flex items-baseline gap-5 text-small text-muted tabular-nums md:col-start-3">
            {project.year}
            <Indicator open={open} />
          </span>
        </button>
      </h3>

      <m.div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        inert={!open}
        className="overflow-hidden"
        initial={false}
        animate={{ height: open ? "auto" : 0 }}
        transition={{ duration: reduce ? 0 : dur.ui, ease: move }}
      >
        <m.div
          className="mb-8 bg-charcoal px-5 py-8 md:mb-10 md:px-10 md:py-12"
          initial={false}
          animate={{ opacity: open ? 1 : 0 }}
          transition={{ duration: dur.ui, ease: settle, delay: open && !reduce ? 0.08 : 0 }}
        >
          <div className="grid gap-10 md:grid-cols-[minmax(0,3fr)_minmax(0,1.4fr)] md:gap-16">
            <div className="max-w-[58ch] space-y-4">
              {project.body.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
            {project.facts && (
              <dl className="grid grid-cols-[auto_1fr] content-start items-baseline gap-x-6 gap-y-3">
                {project.facts.map((f) => (
                  <div key={f.label} className="contents">
                    <dt className="label">{f.label}</dt>
                    <dd className="text-small">{f.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          {project.image && (
            <picture>
              <source srcSet={project.image.src.replace(/\.webp$/, ".avif")} type="image/avif" />
              <img
                src={project.image.src}
                alt={project.image.alt}
                width={project.image.width}
                height={project.image.height}
                loading="lazy"
                decoding="async"
                className="mt-10 h-auto w-full"
              />
            </picture>
          )}

          {project.links && project.links.length > 0 && (
            <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-small">
              {project.links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="link" target="_blank" rel="noopener noreferrer">
                    {l.label} <span aria-hidden>↗</span>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </m.div>
      </m.div>
    </article>
  );
}

/** A plus whose vertical stroke folds away to a minus. Transform only. */
function Indicator({ open }: { open: boolean }) {
  return (
    <span aria-hidden className="relative inline-block size-[11px] self-center">
      <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-current" />
      <span
        className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-current transition-transform duration-[var(--dur-ui)] ease-[var(--ease-settle)]"
        style={{ transform: `translateX(-50%) scaleY(${open ? 0 : 1})` }}
      />
    </span>
  );
}
