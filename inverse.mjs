import { Cube } from './vendor/two-phase/cube.mjs';

/** Returns the inverse cube state using the existing Cube cubie representation. */
export function invertCube(cube) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) {
    const dest = cube.cp[i];
    inv.cp[dest] = i;
    inv.co[dest] = (3 - cube.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    const dest = cube.ep[i];
    inv.ep[dest] = i;
    inv.eo[dest] = (2 - cube.eo[i]) % 2;
  }
  return inv;
}

/** Returns the inverse move sequence: reversed order with quarter turns swapped and half turns retained. */
export function invertMoves(moves) {
  const out = new Array(moves.length);
  for (let i = 0; i < moves.length; i++) {
    const m = moves[moves.length - 1 - i];
    out[i] = ((m / 3) | 0) * 3 + (2 - (m % 3));
  }
  return out;
}
