/**
 * Chart maths, kept out of the components.
 *
 * Everything here is pure and testable: scales, path building, and the
 * interpolation that lets one dataset morph into another instead of
 * redrawing. Components stay about interaction and accessibility.
 */

export interface Point {
  /** Any monotonic x — a timestamp, an index, a bucket. */
  x: number;
  y: number;
}

export interface Series {
  id: string;
  label: string;
  points: Point[];
  /** A CSS variable name, e.g. 'var(--series-1)'. */
  color: string;
  /** Series are distinguished by more than colour. */
  dash?: string;
  /** Rendered in the tooltip beside the value. */
  unit?: string;
  /** Formats the value for humans. */
  format?: (value: number) => string;
}

export interface Scale {
  (value: number): number;
  invert(pixel: number): number;
  domain: readonly [number, number];
  range: readonly [number, number];
}

export function linearScale(
  domain: readonly [number, number],
  range: readonly [number, number],
): Scale {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0 || 1;
  const fn = ((value: number) => r0 + ((value - d0) / span) * (r1 - r0)) as Scale;
  fn.invert = (pixel: number) => d0 + ((pixel - r0) / (r1 - r0 || 1)) * span;
  fn.domain = domain;
  fn.range = range;
  return fn;
}

export function extent(values: number[]): [number, number] {
  if (values.length === 0) return [0, 1];
  let min = values[0]!;
  let max = values[0]!;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return [min, max];
}

/**
 * A monotone cubic path: smooth, but it never overshoots the data.
 *
 * That last property is the reason this is not a plain cardinal spline. A
 * spline that dips below zero between two positive readings is drawing a
 * measurement that never happened, and in a compliance tool that is not a
 * cosmetic difference.
 */
export function monotonePath(points: Point[], sx: Scale, sy: Scale): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0]!;
    return `M ${sx(p.x)} ${sy(p.y)}`;
  }

  const px = points.map((p) => sx(p.x));
  const py = points.map((p) => sy(p.y));
  const n = points.length;

  const slopes: number[] = new Array(n).fill(0);
  const deltas: number[] = new Array(n - 1).fill(0);

  for (let i = 0; i < n - 1; i++) {
    const dx = px[i + 1]! - px[i]!;
    deltas[i] = dx === 0 ? 0 : (py[i + 1]! - py[i]!) / dx;
  }

  slopes[0] = deltas[0]!;
  slopes[n - 1] = deltas[n - 2]!;
  for (let i = 1; i < n - 1; i++) {
    const d0 = deltas[i - 1]!;
    const d1 = deltas[i]!;
    slopes[i] = d0 * d1 <= 0 ? 0 : (d0 + d1) / 2;
  }

  // Fritsch–Carlson limiter: clamp slopes so no segment overshoots.
  for (let i = 0; i < n - 1; i++) {
    const d = deltas[i]!;
    if (d === 0) {
      slopes[i] = 0;
      slopes[i + 1] = 0;
      continue;
    }
    const a = slopes[i]! / d;
    const b = slopes[i + 1]! / d;
    const h = Math.hypot(a, b);
    if (h > 3) {
      const t = 3 / h;
      slopes[i] = t * a * d;
      slopes[i + 1] = t * b * d;
    }
  }

  let path = `M ${px[0]} ${py[0]}`;
  for (let i = 0; i < n - 1; i++) {
    const dx = (px[i + 1]! - px[i]!) / 3;
    path += ` C ${px[i]! + dx} ${py[i]! + slopes[i]! * dx}, ${px[i + 1]! - dx} ${py[i + 1]! - slopes[i + 1]! * dx}, ${px[i + 1]} ${py[i + 1]}`;
  }
  return path;
}

export function areaPath(points: Point[], sx: Scale, sy: Scale, baseline: number): string {
  if (points.length === 0) return '';
  const line = monotonePath(points, sx, sy);
  const last = points[points.length - 1]!;
  const first = points[0]!;
  return `${line} L ${sx(last.x)} ${baseline} L ${sx(first.x)} ${baseline} Z`;
}

/**
 * Resample a series to a fixed point count so two datasets can be interpolated
 * against each other. Switching 7D → 90D changes the number of readings, and
 * morphing needs a one-to-one correspondence to animate between.
 */
export function resample(points: Point[], count: number): Point[] {
  if (points.length === 0) return [];
  if (points.length === 1) return new Array(count).fill(points[0]!);

  const out: Point[] = [];
  for (let i = 0; i < count; i++) {
    const t = (i / (count - 1)) * (points.length - 1);
    const lo = Math.floor(t);
    const hi = Math.min(points.length - 1, lo + 1);
    const f = t - lo;
    const a = points[lo]!;
    const b = points[hi]!;
    out.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
  }
  return out;
}

export function lerpPoints(from: Point[], to: Point[], t: number): Point[] {
  return to.map((point, i) => {
    const start = from[i] ?? point;
    return { x: start.x + (point.x - start.x) * t, y: start.y + (point.y - start.y) * t };
  });
}

/** Ease-out-cubic: fast departure, soft landing. */
export function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/** Nice round tick values for an axis. */
export function ticks(domain: readonly [number, number], count = 4): number[] {
  const [d0, d1] = domain;
  const span = d1 - d0;
  if (span === 0) return [d0];
  const rawStep = span / count;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalised = rawStep / magnitude;
  const step = (normalised >= 5 ? 5 : normalised >= 2 ? 2 : 1) * magnitude;
  const start = Math.ceil(d0 / step) * step;
  const out: number[] = [];
  for (let v = start; v <= d1 + step * 0.001; v += step) {
    out.push(Number(v.toFixed(6)));
  }
  return out;
}
