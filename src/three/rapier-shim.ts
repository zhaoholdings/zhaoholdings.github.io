/**
 * The physics library expects Rapier's "compat" build, which carries its engine
 * as text inside the JavaScript (850 KB compressed). This points it at the
 * standard build instead, which ships the engine as a separate binary file
 * (~580 KB compressed) that the browser compiles while it downloads.
 */
export * from "@dimforge/rapier3d";
export const init = async () => {};
