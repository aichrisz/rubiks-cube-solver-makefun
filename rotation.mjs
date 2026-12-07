import { Cube, FACES } from './vendor/two-phase/cube.mjs';

// 3D basis (normal, right, down) for each face in FACES = 'URFDLB'.
const FACE_BASIS = [
  { normal: [0, 1, 0], right: [1, 0, 0], down: [0, 0, 1] },    // U
  { normal: [1, 0, 0], right: [0, 0, -1], down: [0, -1, 0] },  // R
  { normal: [0, 0, 1], right: [1, 0, 0], down: [0, -1, 0] },   // F
  { normal: [0, -1, 0], right: [1, 0, 0], down: [0, 0, -1] },  // D
  { normal: [-1, 0, 0], right: [0, 0, 1], down: [0, -1, 0] },  // L
  { normal: [0, 0, -1], right: [-1, 0, 0], down: [0, -1, 0] }, // B
];

const vecKey = (v) => `${v[0]},${v[1]},${v[2]}`;
const stickerKey = (pos, norm) => `${vecKey(pos)}|${vecKey(norm)}`;

const faceByNormal = new Map();
const stickers = new Array(54);
const stickerByPosNorm = new Map();

for (let fi = 0; fi < 6; fi++) {
  const { normal, right, down } = FACE_BASIS[fi];
  faceByNormal.set(vecKey(normal), fi);
  for (let r = 0; r < 3; r++) {
    const v = r - 1;
    for (let c = 0; c < 3; c++) {
      const u = c - 1;
      const idx = fi * 9 + r * 3 + c;
      const pos = [
        normal[0] + u * right[0] + v * down[0],
        normal[1] + u * right[1] + v * down[1],
        normal[2] + u * right[2] + v * down[2],
      ];
      stickers[idx] = { pos, norm: normal };
      stickerByPosNorm.set(stickerKey(pos, normal), idx);
    }
  }
}

/** Precomputes sticker, color, and inverse face maps for a proper 3D rotation. */
function buildRotation(rotVec) {
  const invFaceMap = new Int8Array(6);
  const colorMap = Object.create(null);

  for (let fi = 0; fi < 6; fi++) {
    const mapped = faceByNormal.get(vecKey(rotVec(FACE_BASIS[fi].normal)));
    if (mapped === undefined) throw new Error(`Invalid rotation for face ${FACES[fi]}`);
    invFaceMap[mapped] = fi;
    colorMap[FACES[fi]] = FACES[mapped];
  }

  const stickerMap = new Int8Array(54);
  for (let i = 0; i < 54; i++) {
    const { pos, norm } = stickers[i];
    const mapped = stickerByPosNorm.get(stickerKey(rotVec(pos), rotVec(norm)));
    if (mapped === undefined) throw new Error(`Invalid rotation for sticker ${i}`);
    stickerMap[i] = mapped;
  }

  return {
    rotate(cube) {
      const src = cube.toFacelets();
      const dst = new Array(54);
      for (let i = 0; i < 54; i++) {
        dst[stickerMap[i]] = colorMap[src[i]];
      }
      const rotated = Cube.fromFacelets(dst.join(''));
      if (rotated === null) throw new Error('Rotated facelets produced an invalid cube');
      return rotated;
    },
    unrotateMove(m) {
      return invFaceMap[(m / 3) | 0] * 3 + (m % 3);
    },
  };
}

/** Two cyclic proper 3D rotations giving R/L and F/B phase-2 axes. */
export const rotations = [
  ([x, y, z]) => [z, x, y],
  ([x, y, z]) => [y, z, x],
].map(buildRotation);
