import { LazyMotion, MotionConfig } from "motion/react";
import { Home } from "./Home";
import { NotFound } from "./NotFound";
import { dur, settle } from "./motion";

export type Page = "home" | "404";

// Animation features arrive after first paint; scroll-linked styles don't need them.
const loadFeatures = () => import("./features").then((m) => m.default);

export function App({ page }: { page: Page }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: dur.ui, ease: settle }}>
      <LazyMotion features={loadFeatures} strict>
        {page === "home" ? <Home /> : <NotFound />}
      </LazyMotion>
    </MotionConfig>
  );
}
