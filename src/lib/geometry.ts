const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

export function stairAngleDeg(rise: number, run: number): number {
  return Math.atan2(rise, run) * DEG;
}

export interface CornerAngles {
  bottomLeft: number;
  bottomRight: number;
  topLeft: number;
  topRight: number;
}

/**
 * Interior angles of the trapezoidal panel frame.
 * Top rail is horizontal → both top corners are 90°.
 * Bottom rail follows the stringer at angle θ → bottom corners are obtuse/acute.
 * For "up-right" (tall/low end on LEFT): stringer rises going right, so the
 * bottom-left corner is obtuse (stile meets rising rail) and bottom-right is acute.
 */
export function frameCornerAngles(
  stairAngle: number,
  direction: 'up-right' | 'up-left'
): CornerAngles {
  if (direction === 'up-right') {
    return {
      topLeft: 90,
      topRight: 90,
      bottomLeft: 90 + stairAngle,  // obtuse — vertical stile meets rail rising right
      bottomRight: 90 - stairAngle, // acute — may exceed saw range
    };
  } else {
    return {
      topLeft: 90,
      topRight: 90,
      bottomLeft: 90 - stairAngle,  // acute — may exceed saw range
      bottomRight: 90 + stairAngle, // obtuse
    };
  }
}

/**
 * Miter saw angle (degrees from a straight crosscut) for a given interior
 * frame corner angle. Values > 47 typically exceed standard saw capacity.
 */
export function miterSawAngle(interiorAngleDeg: number): number {
  return (180 - interiorAngleDeg) / 2;
}

/**
 * Compound miter for profiled moulding with a spring angle.
 * α = interior corner angle, φ = spring angle (degrees from wall face).
 * Returns {miter, bevel} in degrees.
 */
export function compoundMiterAngles(
  interiorAngleDeg: number,
  springAngleDeg: number
): { miter: number; bevel: number } {
  const halfCorner = (interiorAngleDeg / 2) * RAD;
  const spring = springAngleDeg * RAD;
  const miter = Math.atan(Math.cos(spring) * Math.tan(halfCorner)) * DEG;
  // Bevel uses the complement of the half-corner
  const bevel = Math.asin(Math.sin(spring) * Math.sin(Math.PI / 2 - halfCorner)) * DEG;
  return { miter, bevel };
}

export interface PieceLengths {
  bottomRailIn: number;
  topRailIn: number;
  leftStileIn: number;
  rightStileIn: number;
}

// Top rail is horizontal → length = widthIn.
// Bottom rail follows stringer at angle θ → length = widthIn / cos(θ).
// Left and right stiles are different heights for a non-zero stair angle.
export function pieceLengths(
  widthIn: number,
  leftHeightIn: number,
  rightHeightIn: number,
  stairAngleDeg: number
): PieceLengths {
  const theta = stairAngleDeg * RAD;
  return {
    topRailIn: widthIn,
    bottomRailIn: widthIn / Math.cos(theta),
    leftStileIn: leftHeightIn,
    rightStileIn: rightHeightIn,
  };
}

/**
 * Returns the right stile height given the left stile height, panel width, and stair angle.
 *
 * Top rail is horizontal; bottom rail follows the stringer at angle θ.
 * For up-right (stringer rises going right): right stile is SHORTER.
 * For up-left (stringer rises going left): right stile is TALLER.
 */
export function inferRightHeight(
  widthIn: number,
  leftHeightIn: number,
  stairAngleDeg: number,
  direction: 'up-right' | 'up-left'
): number {
  const delta = widthIn * Math.tan(stairAngleDeg * RAD);
  return direction === 'up-right'
    ? leftHeightIn - delta   // right is shorter when stringer rises right
    : leftHeightIn + delta;  // right is taller when stringer rises left
}

/**
 * Parse a user-typed inch value that may be decimal ("1.375") or fractional
 * ("1 3/8", "3/8", "1 1/2"). Returns null if unparseable.
 */
export function parseInches(raw: string): number | null {
  const s = raw.trim().replace(/\s+/g, ' ');
  if (!s) return null;

  // Whole number only: "48"
  if (/^\d+$/.test(s)) return parseInt(s, 10);

  // Decimal only: "1.375" or ".375"
  if (/^\d*\.\d+$/.test(s)) return parseFloat(s);

  // Fraction only: "3/8"
  const fracOnly = s.match(/^(\d+)\/(\d+)$/);
  if (fracOnly) {
    const d = parseInt(fracOnly[2], 10);
    return d === 0 ? null : parseInt(fracOnly[1], 10) / d;
  }

  // Mixed: "1 3/8"
  const mixed = s.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const d = parseInt(mixed[3], 10);
    return d === 0 ? null : parseInt(mixed[1], 10) + parseInt(mixed[2], 10) / d;
  }

  return null;
}

export function toFraction(inches: number): string {
  const whole = Math.floor(inches);
  const frac = inches - whole;
  const sixteenths = Math.round(frac * 16);
  if (sixteenths === 0) return `${whole}"`;
  if (sixteenths === 16) return `${whole + 1}"`;
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const d = 16 / gcd(sixteenths, 16);
  const n = sixteenths / gcd(sixteenths, 16);
  return whole > 0 ? `${whole} ${n}/${d}"` : `${n}/${d}"`;
}
