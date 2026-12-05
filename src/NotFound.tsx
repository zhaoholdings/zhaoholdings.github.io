import { Header } from "./components/Header";
import { notFound } from "./content";

export function NotFound() {
  return (
    <>
      <Header base="/" />
      <main className="hero wrap">
        <p className="label develop">404</p>
        <h1 className="serif develop-late mt-6 max-w-[16ch] text-h2 font-[350] md:mt-8">{notFound.line}</h1>
        <p className="develop-late mt-10 text-small">
          <a href="/" className="link py-3">
            <span aria-hidden>← </span>
            {notFound.back}
          </a>
        </p>
      </main>
    </>
  );
}
