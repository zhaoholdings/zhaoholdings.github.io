import { useEffect, useState } from "react";
import { contact } from "../content";

/**
 * The address is assembled in the browser after load, so it never appears
 * whole in the HTML that scrapers read. Without JavaScript, a spelled-out
 * version is shown instead.
 */
export function Email() {
  const [address, setAddress] = useState<string | null>(null);

  useEffect(() => {
    setAddress([contact.email.user, contact.email.domain].join("@"));
  }, []);

  if (!address) {
    const [name, tld] = contact.email.domain.split(/\.(?=[^.]+$)/);
    // React only server-renders <noscript> content given as raw HTML.
    return <noscript dangerouslySetInnerHTML={{ __html: `${contact.email.user} [at] ${name} [dot] ${tld}` }} />;
  }

  return (
    <a href={`mailto:${address}`} className="link">
      {address}
    </a>
  );
}
