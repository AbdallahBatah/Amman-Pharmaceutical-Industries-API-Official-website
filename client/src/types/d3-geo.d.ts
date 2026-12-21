// Minimal typing for the one d3-geo helper used by WorldMap (d3-geo ships without types here).
declare module "d3-geo" {
  export function geoCentroid(object: unknown): [number, number];
}
