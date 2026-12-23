/**
 * The optics of liquid glass, as plain arithmetic: no DOM here, so it can be tested and reused.
 *
 * A liquid surface is a flat sheet of glass whose rim curves down to the page, like the edge of a lens.
 * Light that passes through the flat middle goes straight. Light that passes through the curved rim is bent
 * towards the middle (Snell's law), so the rim shows a squeezed, shifted picture of what lies under the glass.
 * `lensMap` works out that shift for every pixel of a rounded rectangle and packs it into an image that an
 * SVG `feDisplacementMap` can read.
 */

/** Refractive index of the glass. Window glass is about 1.5. */
export const GLASS_INDEX = 1.5;

/** The widest the curved rim gets, in pixels, unless a project asks for another width (`--thrum-glass-rim-width`). */
export const RIM_WIDTH = 40;

/**
 * How wide the curved rim is, in pixels, for a surface of this size: wide on a dialog, narrow on a tooltip.
 * A narrow rim under a blur reads as a plain border; it takes a rim this wide for the bending to show.
 * `rim` is the widest it may get. A small surface still gets a narrower one, so the rim never fills the pane.
 */
export function bezelWidth(width: number, height: number, rim = RIM_WIDTH): number {
  return Math.max(5, Math.min(rim, Math.min(width, height) * 0.48));
}

/**
 * The longest shift, in pixels, a pane of this size can show. A shift longer than the way to the middle of the
 * pane reads from beyond its far side and tears the picture, so a small pane bends less than a large one.
 */
export function maxLensShift(width: number, height: number): number {
  return Math.min(width, height) * 0.42;
}

/** Inside this distance from the edge the glass carries no tint, so the bending shows. Text never sits here. */
export const CLEAR_RIM = 3;
/** From this distance inwards the glass carries its full tint. Components keep text at least this far from the edge. */
export const TEXT_INSET = 8;

/** Height of the rim above the page at `t` (0 at the outer edge, 1 where it meets the flat top): a convex squircle. */
export const rimHeight = (t: number): number => (1 - (1 - t) ** 4) ** 0.25;

/**
 * How far a ray is shifted, as a share of the rim width, when it enters the rim at `t`.
 * The slope of the rim gives the angle of incidence; Snell's law gives the angle inside the glass;
 * the ray then travels down through the glass at the difference between the two.
 */
export function rimShift(t: number, index = GLASS_INDEX): number {
  if (t >= 1) return 0;
  const edge = Math.max(1 - t, 1e-6);
  // d(height)/dt of the squircle. It is vertical at the outer edge, so the angle is capped just short of 90 degrees.
  const slope = t <= 0 ? Infinity : edge ** 3 / (1 - edge ** 4) ** 0.75;
  const incidence = Math.min(Math.atan(slope), Math.PI / 2 - 0.01);
  const inside = Math.asin(Math.sin(incidence) / index);
  // The glass is half a rim thick under the rim's own height.
  return (0.5 + 0.5 * rimHeight(t)) * Math.tan(incidence - inside);
}

/**
 * The largest displacement share `rimShift` reaches across `t ∈ [0, 1]`.
 * Because `rimHeight(t)` rises sharply right inside the outer edge while the incidence angle stays steep,
 * the true peak occurs slightly past `t = 0`. Scaling against this peak keeps every pixel within [1, 255].
 */
export function maxRimShift(index = GLASS_INDEX): number {
  let max = rimShift(0, index);
  const steps = 200;
  for (let i = 1; i < steps; i++) {
    const s = rimShift(i / steps, index);
    if (s > max) max = s;
  }
  // Fine pass near the outer edge where the squircle slope peaks.
  for (let i = 1; i <= 80; i++) {
    const s = rimShift((i / 80) * 0.02, index);
    if (s > max) max = s;
  }
  return max;
}

/** Where the light comes from, as a direction on the page: above and to the left, like the shadows of an interface. */
export const LIGHT: readonly [number, number] = [-Math.SQRT1_2, -Math.SQRT1_2];

/** How fast the light on the rim dies away towards the middle: gone about six pixels in. */
const rimFalloff = (depth: number): number => Math.min(1, Math.max(0, 1.2 - 0.185 * depth)) ** 5;

/**
 * How much light the rim throws back, 0 to 1, at `depth` pixels inside the edge where the rim faces `(nx, ny)`.
 * Two parts, after the lighting model of liquid-glass-studio (MIT): a Fresnel sheen all the way round, because glass
 * reflects more the more steeply you look across it; and a dual-sided specular glare that is brightest where the rim
 * faces the light and slightly softer directly opposite, where the light exits through the far edge.
 */
export function rimLight(depth: number, nx: number, ny: number, light: readonly [number, number] = LIGHT): number {
  const falloff = rimFalloff(depth);
  if (falloff === 0) return 0;
  const facing = nx * light[0] + ny * light[1];
  const glare = Math.min(1, (facing * facing * (facing >= 0 ? 1.25 : 0.85) * 0.95) ** 1.05) * falloff;
  const sheen = 0.18 * falloff;
  return 1 - (1 - sheen) * (1 - glare);
}

/**
 * The thin dark line that outlines the glass where no glare falls, 0 to 1. It is one pixel wide and keeps
 * the pane's shape readable over a bright picture.
 */
export function rimShade(depth: number, nx: number, ny: number, light: readonly [number, number] = LIGHT): number {
  const facing = nx * light[0] + ny * light[1];
  return 0.42 * Math.max(0, 1 - facing * facing) * Math.min(1, Math.max(0, 1.5 - depth));
}

export type LensMap = {
  /** RGBA pixels, row by row. Red is the shift along x, green along y (128 means none), blue is the interior mask. */
  data: Uint8ClampedArray;
  /** Width of `data` in pixels (downscaled on larger panes). */
  dataWidth: number;
  /** Height of `data` in pixels (downscaled on larger panes). */
  dataHeight: number;
  /** RGBA pixels of the light on the rim at full resolution: white where it glares, black where the dark outline runs, clear elsewhere. Empty when `options.light === false`. */
  light: Uint8ClampedArray;
  /** Full width of the surface in pixels (and of `light` when generated). */
  width: number;
  /** Full height of the surface in pixels (and of `light` when generated). */
  height: number;
  /** The `scale` to give `feDisplacementMap` so that a full red or green channel is the largest shift, in pixels. */
  scale: number;
};

export type LensMapOptions = {
  /** Generate the full-resolution rim light map. Set `false` when CSS handles specular lighting. Default `true`. */
  light?: boolean;
  /** Width/height threshold above which `data` downscales to 0.5x. */
  downscaleThreshold?: number;
  /** Optional longest-edge cap for `data`, preserving aspect ratio. */
  maxDataEdge?: number;
};

const LUT_SIZE = 256;
const LUT_LAST = LUT_SIZE - 1;
const PEAK_RIM_SHIFT = maxRimShift();
/** Precomputed normalized bezel displacement magnitudes `(127 * rimShift(t)) / maxRimShift()` across `t ∈ [0, 1]`. */
const SHIFT_LUT = new Float32Array(LUT_SIZE);
for (let i = 0; i < LUT_SIZE; i++) {
  SHIFT_LUT[i] = (127 * rimShift(i / LUT_LAST)) / PEAK_RIM_SHIFT;
}

/** Packed RGBA `[128, 128, 255, 255]` (zero displacement, full interior mask, opaque) for single-pass interior memset. */
const LITTLE_ENDIAN = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
const INTERIOR_RGBA = LITTLE_ENDIAN ? 0xffff8080 : 0x8080ffff;

/** Default downscale threshold when full-resolution light output is requested. */
const LEGACY_DOWNSCALE_THRESHOLD = 360;
/** Runtime fast-path downscale threshold and longest-edge cap when `light: false`. */
const RUNTIME_DOWNSCALE_THRESHOLD = 160;
const MAX_DATA_EDGE = 256;

/**
 * The displacement map and (optionally) rim light map of a rounded rectangle of glass.
 * `radius` is its corner radius in pixels; anything from 0 (square) to half the short side (a pill) works.
 */
export function lensMap(
  width: number,
  height: number,
  radius: number,
  bezel = bezelWidth(width, height),
  options?: LensMapOptions,
): LensMap {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  const halfW = w / 2;
  const halfH = h / 2;
  const boxW = halfW - r;
  const boxH = halfH - r;

  const wantLight = options?.light !== false;
  const downscaleThreshold = options?.downscaleThreshold ?? (wantLight ? LEGACY_DOWNSCALE_THRESHOLD : RUNTIME_DOWNSCALE_THRESHOLD);
  const maxDataEdge = options?.maxDataEdge ?? (wantLight ? Infinity : MAX_DATA_EDGE);

  const downscale = Math.max(w, h) > downscaleThreshold;
  let dataWidth = downscale ? Math.max(1, Math.round(w / 2)) : w;
  let dataHeight = downscale ? Math.max(1, Math.round(h / 2)) : h;
  const longest = Math.max(dataWidth, dataHeight);
  if (longest > maxDataEdge) {
    const ratio = maxDataEdge / longest;
    dataWidth = Math.max(1, Math.round(dataWidth * ratio));
    dataHeight = Math.max(1, Math.round(dataHeight * ratio));
  }

  const data = new Uint8ClampedArray(dataWidth * dataHeight * 4);
  new Uint32Array(data.buffer).fill(INTERIOR_RGBA);
  const peak = PEAK_RIM_SHIFT * bezel;
  const invBezel = bezel > 0 ? LUT_LAST / bezel : 0;
  const dataMargin = Math.max(bezel, TEXT_INSET) + 0.01;

  // Displacement map (R = dx, G = dy) and smooth interior mask (B).
  // Flat interior pixels already hold INTERIOR_RGBA and are skipped per scanline.
  for (let row = 0; row < dataHeight; row++) {
    const py = ((row + 0.5) / dataHeight - 0.5) * h;
    const absPy = Math.abs(py);
    const qy = absPy - boxH;
    const signY = Math.sign(py);

    let skipStart = -1;
    let skipEnd = -1;
    if (halfH - absPy >= dataMargin) {
      let innerHalf = -1;
      if (qy <= 0) {
        innerHalf = halfW - dataMargin;
      } else if (r - dataMargin > qy) {
        const rem = r - dataMargin;
        innerHalf = boxW + Math.sqrt(rem * rem - qy * qy);
      }
      if (innerHalf > 0) {
        skipStart = Math.max(0, Math.ceil((0.5 - innerHalf / w) * dataWidth - 0.5));
        skipEnd = Math.min(dataWidth, Math.floor((0.5 + innerHalf / w) * dataWidth - 0.5) + 1);
        if (skipStart >= skipEnd) skipStart = -1;
      }
    }

    const rowOffset = row * dataWidth;
    for (let col = 0; col < dataWidth; col++) {
      if (col === skipStart) {
        col = skipEnd - 1;
        continue;
      }
      const px = ((col + 0.5) / dataWidth - 0.5) * w;
      const qx = Math.abs(px) - boxW;
      let depth: number;
      let nx = 0;
      let ny = 0;
      if (qx > 0 && qy > 0) {
        const corner = Math.hypot(qx, qy);
        depth = r - corner;
        nx = (Math.sign(px) * qx) / corner;
        ny = (signY * qy) / corner;
      } else if (qx > qy) {
        depth = r - qx;
        nx = Math.sign(px);
      } else {
        depth = r - qy;
        ny = signY;
      }

      const i = (rowOffset + col) * 4;
      if (depth < 0) {
        data[i + 2] = 0;
        continue;
      }
      // The picture under the rim comes from further inside: shift against the outward direction.
      if (depth < bezel) {
        const f = depth * invBezel;
        const idx = f | 0;
        const mag = idx >= LUT_LAST ? 0 : SHIFT_LUT[idx] + (SHIFT_LUT[idx + 1] - SHIFT_LUT[idx]) * (f - idx);
        data[i] = 128 - Math.round(nx * mag);
        data[i + 1] = 128 - Math.round(ny * mag);
      }
      if (depth < TEXT_INSET) {
        const tint = depth <= CLEAR_RIM ? 0 : (depth - CLEAR_RIM) / (TEXT_INSET - CLEAR_RIM);
        data[i + 2] = Math.round(255 * tint * tint * (3 - 2 * tint));
      }
    }
  }

  const light = wantLight ? new Uint8ClampedArray(w * h * 4) : new Uint8ClampedArray(0);

  if (wantLight) {
    // Full-resolution rim light & dark outline pass; skip flat interior pixels where depth exceeds margin.
    const margin = Math.ceil(bezel) + 3;
    for (let row = 0; row < h; row++) {
      const py = row + 0.5 - halfH;
      const qy = Math.abs(py) - boxH;
      const signY = Math.sign(py);

      let skipStart = -1;
      let skipEnd = -1;
      if (row > margin && row < h - margin) {
        if (qy <= 0) {
          skipStart = margin + 1;
          skipEnd = w - margin;
        } else if (r - margin > qy) {
          const innerHalf = boxW + Math.sqrt((r - margin) ** 2 - qy * qy);
          skipStart = Math.max(margin + 1, Math.ceil(halfW - innerHalf));
          skipEnd = Math.min(w - margin, Math.floor(halfW + innerHalf));
        }
        if (skipStart >= skipEnd) skipStart = -1;
      }

      for (let col = 0; col < w; col++) {
        if (col === skipStart) {
          col = skipEnd - 1;
          continue;
        }
        const px = col + 0.5 - halfW;
        const qx = Math.abs(px) - boxW;
        let depth: number;
        let nx = 0;
        let ny = 0;
        if (qx > 0 && qy > 0) {
          const corner = Math.hypot(qx, qy);
          depth = r - corner;
          nx = (Math.sign(px) * qx) / corner;
          ny = (signY * qy) / corner;
        } else if (qx > qy) {
          depth = r - qx;
          nx = Math.sign(px);
        } else {
          depth = r - qy;
          ny = signY;
        }

        if (depth < 0) continue; // outside the glass
        const white = rimLight(depth, nx, ny);
        const black = rimShade(depth, nx, ny) * (1 - white);
        const cover = white + black;
        if (cover === 0) continue;
        const i = (row * w + col) * 4;
        light[i] = light[i + 1] = light[i + 2] = Math.round((255 * white) / cover);
        light[i + 3] = Math.round(255 * cover);
      }
    }
  }

  // feDisplacementMap moves a pixel by scale * (channel / 255 - 0.5): a channel 127 away from 128 must come out as `peak`.
  return { data, dataWidth, dataHeight, light, width: w, height: h, scale: (peak * 255) / 127 };
}
