import { contact } from "../content";
import { Email } from "./Email";
import { MaskHeading } from "./MaskHeading";
import { Reveal } from "./Reveal";

export function Contact() {
  return (
    <>
      <section id="contact" aria-labelledby="contact-h" className="wrap pt-[var(--section-gap)]">
        <MaskHeading id="contact-h">contact</MaskHeading>
        <div className="cols mt-10 md:mt-16">
          <Reveal className="col-span-4 md:col-span-6 md:col-start-4" delay={0.15}>
            <p className="serif text-h2 font-[350]">{contact.line}</p>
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
        </div>
      </section>

      <footer className="wrap mt-[var(--section-gap)] pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <p className="border-t border-graphite pt-6 text-small text-muted">{contact.closing}</p>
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
