import { contact, site } from "../content";
import { Email } from "./Email";
import { Reveal } from "./Reveal";
import { Text } from "./Text";

export function Contact() {
  return (
    <>
      <section id="contact" aria-labelledby="contact-h" className="wrap cols pt-[var(--section-gap)]">
        <Reveal className="col-span-4 md:col-span-3">
          <h2 id="contact-h" className="label">
            contact
          </h2>
        </Reveal>
        <Reveal className="col-span-4 mt-8 md:col-span-9 md:col-start-4 md:mt-0" delay={0.08}>
          <p className="serif text-h2 font-[350]">
            <Text>{contact.line}</Text>
          </p>
          <ul className="mt-12 md:mt-16">
            <Row label="email">
              <Email />
            </Row>
            {contact.links.map((l) => (
              <Row key={l.href} label={l.label}>
                <a href={l.href} className="link" target="_blank" rel="noopener noreferrer">
                  {l.value} <span aria-hidden className="text-muted">↗</span>
                  <span className="sr-only"> on {l.label} (opens in a new tab)</span>
                </a>
              </Row>
            ))}
          </ul>
        </Reveal>
      </section>

      <footer className="wrap mt-[var(--section-gap)] pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <div className="flex items-baseline justify-between gap-6 border-t border-graphite pt-6 text-small text-muted">
          <p>{contact.closing}</p>
          <p className="sr-only">{site.title}</p>
          <a href="#top" className="link shrink-0 py-3 -my-3">
            back to top <span aria-hidden>↑</span>
          </a>
        </div>
      </footer>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[7rem_1fr] items-baseline border-t border-graphite py-4 last:border-b md:grid-cols-[9rem_1fr]">
      <span className="label">{label}</span>
      <span className="min-w-0">{children}</span>
    </li>
  );
}
