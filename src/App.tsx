import { LazyMotion, MotionConfig } from "motion/react";
import { Home } from "./Home";
import { NotFound } from "./NotFound";
import { dur, settle } from "./motion";
import { loadFeatures } from "./lazy";

export type Page = "home" | "404";

export function App({ page }: { page: Page }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: dur.ui, ease: settle }}>
      <LazyMotion features={loadFeatures} strict>
        {page === "home" ? <Home /> : <NotFound />}
      </LazyMotion>
    </MotionConfig>
  );
}
