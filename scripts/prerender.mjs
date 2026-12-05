// Renders the home page and the 404 page to static HTML, so the first paint
// (and every crawler) gets real markup before any JavaScript runs.
import { readFile, writeFile, rm } from "node:fs/promises";

const template = await readFile("dist/index.html", "utf8");
const { render, site, notFound } = await import("../dist-server/entry-server.js");

const fill = (vars) =>
  Object.entries(vars).reduce((html, [k, v]) => html.replaceAll(`%${k}%`, v), template);

const common = { ORIGIN: site.url, DESCRIPTION: site.description, OG_TITLE: site.title };

await writeFile(
  "dist/index.html",
  fill({ ...common, TITLE: site.title, URL: `${site.url}/`, ROBOTS: "", PAGE: "home" }).replace(
    "<!--app-->",
    render("home"),
  ),
);

await writeFile(
  "dist/404.html",
  fill({
    ...common,
    TITLE: notFound.title,
    URL: `${site.url}/`,
    ROBOTS: '<meta name="robots" content="noindex" />',
    PAGE: "404",
  }).replace("<!--app-->", render("404")),
);

await rm("dist-server", { recursive: true, force: true });
console.log("prerendered index.html and 404.html");
