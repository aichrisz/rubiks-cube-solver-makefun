// Adapted from make.fun's MIT two-phase baseline (see LICENSE and vendor/two-phase/NOTICE).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { invertCube, invertMoves } from './inverse.mjs';
import { rotations } from './rotation.mjs';
import { Cube, moveName } from './vendor/two-phase/cube.mjs';
import { initTables, solve } from './vendor/two-phase/twophase.mjs';

const MAX_LENGTH = 22;
const NODE_BUDGET = 12_000_000;
const ROTATED_NODE_BUDGET = 6_000_000;
const INVERSE_NODE_BUDGET = 3_000_000;

function searchShorter(
  best: number[] | null,
  target: Cube,
  nodes: number,
  decode: (moves: number[]) => number[],
  verify?: Cube,
): number[] | null {
  const cap = best !== null ? best.length - 1 : MAX_LENGTH;
  if (cap < 0) return best;
  const candidate = solve(target, { maxLength: cap, nodes }).moves;
  if (candidate !== null && (best === null || candidate.length < best.length)) {
    const decoded = decode(candidate);
    if (!verify || verify.clone().apply(decoded).isSolved()) {
      return decoded;
    }
  }
  return best;
}

function solveCube(cube: Cube): number[] | null {
  // The bounded search visits the same first solution as the baseline, then only accepts shorter ones.
  let best: number[] | null = solve(cube, { maxLength: MAX_LENGTH, nodes: NODE_BUDGET }).moves
    ?? solve(cube, { maxLength: MAX_LENGTH, first: true }).moves;
  for (const rot of rotations) {
    if (best !== null && best.length === 0) break;
    best = searchShorter(best, rot.rotate(cube), ROTATED_NODE_BUDGET, (ms) => ms.map((m) => rot.unrotateMove(m)));
  }
  if (best !== null && best.length === 0) return best;
  const invCube = invertCube(cube);
  best = searchShorter(best, invCube, INVERSE_NODE_BUDGET, invertMoves, cube);
  for (const rot of rotations) {
    if (best !== null && best.length === 0) break;
    best = searchShorter(
      best,
      rot.rotate(invCube),
      INVERSE_NODE_BUDGET,
      (ms) => invertMoves(ms.map((m) => rot.unrotateMove(m))),
      cube,
    );
  }
  return best;
}

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const moves = solveCube(cube);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
