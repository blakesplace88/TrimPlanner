import {
  stairAngleDeg,
  frameCornerAngles,
  miterSawAngle,
  compoundMiterAngles,
  pieceLengths,
  inferRightHeight,
} from './geometry';
import { SAW_MAX_MITER } from './sawTips';
import type { StairInputs, PanelInputs, ProfileInputs, CutPiece, CutAngle } from '../types';

function resolveStairAngle(stair: StairInputs): number {
  if (stair.method === 'rise-run') {
    return stairAngleDeg(stair.rise, stair.run);
  }
  return stair.angleDeg;
}

function makeCutAngle(
  interiorDeg: number,
  direction: 'left' | 'right',
  profile: ProfileInputs
): CutAngle {
  let miterDeg: number;
  let bevelDeg = 0;

  if (profile.type === 'flat' || profile.springAngleDeg === 0) {
    miterDeg = miterSawAngle(interiorDeg);
  } else {
    const compound = compoundMiterAngles(interiorDeg, profile.springAngleDeg);
    miterDeg = compound.miter;
    bevelDeg = compound.bevel;
  }

  return {
    miterDeg,
    bevelDeg,
    direction,
    outOfRange: miterDeg > SAW_MAX_MITER,
  };
}

export function buildCutList(
  stair: StairInputs,
  panel: PanelInputs,
  profile: ProfileInputs
): CutPiece[] {
  const angleDeg = resolveStairAngle(stair);
  const corners = frameCornerAngles(angleDeg, stair.direction);
  const lengths = pieceLengths(panel.widthIn, panel.leftHeightIn, panel.rightHeightIn, angleDeg);

  // Trapezoid: horizontal top rail (both top corners 90°), angled bottom rail.
  // For stiles: leftCut = bottom end (angled), rightCut = top end (45°).

  // Top rail — horizontal, both ends 45°
  const topRail: CutPiece = {
    name: 'Top Rail',
    lengthIn: lengths.topRailIn,
    leftCut: makeCutAngle(corners.topLeft, 'left', profile),
    rightCut: makeCutAngle(corners.topRight, 'right', profile),
  };

  // Bottom rail — follows stringer, angled cuts at both ends
  const bottomRail: CutPiece = {
    name: 'Bottom Rail',
    lengthIn: lengths.bottomRailIn,
    leftCut: makeCutAngle(corners.bottomLeft, 'left', profile),
    rightCut: makeCutAngle(corners.bottomRight, 'right', profile),
  };

  // Left stile — leftCut = bottom (angled), rightCut = top (45°)
  const leftStile: CutPiece = {
    name: 'Left Stile',
    lengthIn: lengths.leftStileIn,
    leftCut: makeCutAngle(corners.bottomLeft, 'left', profile),
    rightCut: makeCutAngle(corners.topLeft, 'right', profile),
  };

  // Right stile — leftCut = bottom (angled, may be OOR), rightCut = top (45°)
  const rightStile: CutPiece = {
    name: 'Right Stile',
    lengthIn: lengths.rightStileIn,
    leftCut: makeCutAngle(corners.bottomRight, 'left', profile),
    rightCut: makeCutAngle(corners.topRight, 'right', profile),
  };

  return [topRail, bottomRail, leftStile, rightStile];
}

export function buildLandingCutList(
  panel: { widthIn: number; heightIn: number },
  profile: ProfileInputs
): CutPiece[] {
  const cL = makeCutAngle(90, 'left', profile);
  const cR = makeCutAngle(90, 'right', profile);
  return [
    { name: 'Top Rail',    lengthIn: panel.widthIn,  leftCut: cL, rightCut: cR },
    { name: 'Bottom Rail', lengthIn: panel.widthIn,  leftCut: cL, rightCut: cR },
    { name: 'Left Stile',  lengthIn: panel.heightIn, leftCut: cL, rightCut: cR },
    { name: 'Right Stile', lengthIn: panel.heightIn, leftCut: cL, rightCut: cR },
  ];
}

// Pentagon panel (landing + stair junction straddling panel).
// junctionOffsetIn = distance from panel left edge to the floor junction.
// For up-right: landing is LEFT of junction, stair is RIGHT.
// For up-left:  stair is LEFT of junction, landing is RIGHT.
export function buildPentagonCutList(
  panel: { widthIn: number; leftHeightIn: number; rightHeightIn: number; junctionOffsetIn: number },
  stairAngleDeg: number,
  direction: 'up-right' | 'up-left',
  profile: ProfileInputs
): CutPiece[] {
  const theta = stairAngleDeg;
  // Interior angles: junction = 180-θ → miter θ/2; acute stile bottom = 90-θ → miter 45+θ/2
  const c90L    = makeCutAngle(90,          'left',  profile);
  const c90R    = makeCutAngle(90,          'right', profile);
  const cJuncL  = makeCutAngle(180 - theta, 'left',  profile);
  const cJuncR  = makeCutAngle(180 - theta, 'right', profile);
  const cAcuteL = makeCutAngle(90  - theta, 'left',  profile);
  const cAcuteR = makeCutAngle(90  - theta, 'right', profile);

  if (direction === 'up-right') {
    // Landing LEFT of junction, stair RIGHT
    const landingW    = panel.junctionOffsetIn;
    const stairW      = panel.widthIn - panel.junctionOffsetIn;
    const stairBottomLen = stairW / Math.cos(theta * Math.PI / 180);
    return [
      { name: 'Top Rail',       lengthIn: panel.widthIn,        leftCut: c90L,    rightCut: c90R   },
      { name: 'Left Stile',     lengthIn: panel.leftHeightIn,   leftCut: c90L,    rightCut: c90R   },
      { name: 'Right Stile',    lengthIn: panel.rightHeightIn,  leftCut: cAcuteL, rightCut: c90R   },
      { name: 'Landing Bottom', lengthIn: landingW,             leftCut: c90L,    rightCut: cJuncR },
      { name: 'Stair Bottom',   lengthIn: stairBottomLen,       leftCut: cJuncL,  rightCut: cAcuteR },
    ];
  } else {
    // Stair LEFT of junction, landing RIGHT
    const stairW      = panel.junctionOffsetIn;
    const landingW    = panel.widthIn - panel.junctionOffsetIn;
    const stairBottomLen = stairW / Math.cos(theta * Math.PI / 180);
    return [
      { name: 'Top Rail',       lengthIn: panel.widthIn,        leftCut: c90L,    rightCut: c90R   },
      { name: 'Left Stile',     lengthIn: panel.leftHeightIn,   leftCut: cAcuteL, rightCut: c90R   },
      { name: 'Right Stile',    lengthIn: panel.rightHeightIn,  leftCut: c90L,    rightCut: c90R   },
      { name: 'Stair Bottom',   lengthIn: stairBottomLen,       leftCut: cAcuteL, rightCut: cJuncR },
      { name: 'Landing Bottom', lengthIn: landingW,             leftCut: cJuncL,  rightCut: c90R   },
    ];
  }
}

export function resolvedStairAngle(stair: StairInputs): number {
  return resolveStairAngle(stair);
}

export function resolvedRightHeight(_stair: StairInputs, panel: PanelInputs): number {
  return panel.rightHeightIn;
}
