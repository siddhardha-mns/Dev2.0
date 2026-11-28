/**
 * A tiny shared "stage" for the glyph-creature easter eggs (whale shark, koi, …).
 *
 * Each creature publishes the space it occupies as a few circles (CSS px, viewport space),
 * so the others can give way. Plain module state: both easter eggs are loaded on demand,
 * and the bundler keeps a single instance of this module for whichever of them import it.
 */

export type Obstacle = { x: number; y: number; r: number };

const layers = new Map<string, readonly Obstacle[]>();

/** Publish (or with `null`, withdraw) the obstacles for one creature. */
export function setObstacles(id: string, list: readonly Obstacle[] | null) {
  if (list && list.length) layers.set(id, list);
  else layers.delete(id);
}

/** Visit every obstacle published by creatures other than `skip`. */
export function forEachObstacle(skip: string, fn: (o: Obstacle) => void) {
  for (const [id, list] of layers) {
    if (id === skip) continue;
    for (const o of list) fn(o);
  }
}
