import type { WallInputs, PanelInputs } from '../types';
import { toFraction } from './geometry';

const RAD = Math.PI / 180;

export interface StairPanelItem {
  index: number;
  widthIn: number;
  leftEdgeIn: number;   // local x from this section's left edge
  leftHeightIn: number;
  rightHeightIn: number;
}

export interface LandingPanelItem {
  index: number;
  widthIn: number;
  heightIn: number;
  leftEdgeIn: number;  // local x from landing section left edge
}

export interface CombinedPanelItem {
  index: number;
  type: 'rectangle' | 'pentagon' | 'trapezoid';
  widthIn: number;
  leftEdgeFromCombinedIn: number;  // x from left edge of combined space
  leftHeightIn: number;
  rightHeightIn: number;
  junctionOffsetIn: number;  // pentagon only: distance from panel left to floor junction
}

export interface PanelLayout {
  // Lower (or only) stair section
  panelWidthIn: number;
  leftStileHeightIn: number;   // first stair panel (reference / backward compat)
  rightStileHeightIn: number;
  panelLeftEdgesIn: number[];
  stairPanels: StairPanelItem[];

  // Landing section
  landingPanelWidthIn: number;
  landingPanelHeightIn: number;
  landingPanelLeftEdgesIn: number[];
  landingPanels: LandingPanelItem[];

  // Upper stair section (stair-landing-stair only)
  upperPanelWidthIn: number;
  upperPanelLeftEdgesIn: number[];
  upperStairPanels: StairPanelItem[];

  // Combined landing + upper stair (when combineUpperAndLanding is true)
  combinedPanelWidthIn: number;
  combinedCeilingH: number;  // top rail height above landing floor
  combinedPanels: CombinedPanelItem[];

  valid: boolean;
  errorReason?: string;
}

export interface DesignFeedback {
  panelCountRec: number;
  panelCountNote: string;
  proportionNote: string;
  spacingNotes: string[];
  miterWarning?: string;
}

// ── Per-section stair panel computation ────────────────────────────────────
function computeStairPanels(
  sectionWidthIn: number,
  sectionHeightAtTallEndIn: number,
  panelCount: number,
  edgeGapIn: number,
  betweenGapIn: number,
  belowGapIn: number,
  aboveGapIn: number,
  theta: number,
  direction: 'up-right' | 'up-left'
): { ok: true; panelWidthIn: number; panels: StairPanelItem[] }
 | { ok: false; errorReason: string } {
  const totalSpan = sectionWidthIn - 2 * edgeGapIn - (panelCount - 1) * betweenGapIn;
  const panelWidth = totalSpan / panelCount;

  if (panelWidth <= 0) {
    return { ok: false, errorReason: `Panel width is ${panelWidth.toFixed(1)}" — reduce gaps or use fewer panels.` };
  }

  const panels = Array.from({ length: panelCount }, (_, i) => {
    const leftEdge = edgeGapIn + i * (panelWidth + betweenGapIn);
    const distFromTallEnd =
      direction === 'up-right' ? leftEdge : sectionWidthIn - leftEdge;
    const wallHeightAtLeft = sectionHeightAtTallEndIn - distFromTallEnd * Math.tan(theta);
    const leftH = wallHeightAtLeft - aboveGapIn - belowGapIn;
    const rightH = direction === 'up-right'
      ? leftH - panelWidth * Math.tan(theta)
      : leftH + panelWidth * Math.tan(theta);
    return { index: i, widthIn: panelWidth, leftEdgeIn: leftEdge, leftHeightIn: leftH, rightHeightIn: rightH };
  });

  if (panels[0].leftHeightIn <= 0) {
    return { ok: false, errorReason: `Left stile height is ${panels[0].leftHeightIn.toFixed(1)}" — increase wall height or reduce gaps.` };
  }
  const bad = panels.find(p => p.leftHeightIn <= 0 || p.rightHeightIn <= 0);
  if (bad) {
    return { ok: false, errorReason: `Panel ${bad.index + 1} stile height is too small — reduce panels or increase wall height.` };
  }

  return { ok: true, panelWidthIn: panelWidth, panels };
}

// ── Combined landing + upper stair panel computation ──────────────────────────
// The combined space spans: landing (at landing floor level) + upper stair (stringer rises from junction).
// For up-right: landing is left of junction, upper stair is right.
// For up-left:  upper stair is left of junction, landing is right.
// junctionX (in combined coords, x=0 at combined left):
//   up-right: landingWidthIn
//   up-left:  upperStairWidthIn
function computeCombinedPanels(
  landingWidthIn: number,
  landingHeightIn: number,
  upperStairWidthIn: number,
  upperStairHeightIn: number,
  panelCount: number,
  edgeGapIn: number,
  betweenGapIn: number,
  belowGapIn: number,
  aboveGapIn: number,
  theta: number,
  direction: 'up-right' | 'up-left'
): { ok: true; panelWidthIn: number; ceilingH: number; panels: CombinedPanelItem[] }
 | { ok: false; errorReason: string } {
  const combinedWidth = landingWidthIn + upperStairWidthIn;
  const totalSpan = combinedWidth - 2 * edgeGapIn - (panelCount - 1) * betweenGapIn;
  const panelWidth = totalSpan / panelCount;

  if (panelWidth <= 0) {
    return { ok: false, errorReason: `Combined panel width is ${panelWidth.toFixed(1)}" — reduce gaps or use fewer panels.` };
  }

  // Junction x (from combined left)
  const junctionX = direction === 'up-right' ? landingWidthIn : upperStairWidthIn;

  // Horizontal top rail height above landing floor (limited by the shorter wall section)
  const ceilingH = Math.min(landingHeightIn, upperStairHeightIn) - aboveGapIn;
  if (ceilingH <= belowGapIn) {
    return { ok: false, errorReason: `Combined ceiling height is too small — check landing and upper stair heights vs gaps.` };
  }

  // Floor height above landing floor at combined-x
  const floorAt = (x: number): number => {
    if (direction === 'up-right') {
      return x <= junctionX ? 0 : (x - junctionX) * Math.tan(theta);
    } else {
      return x >= junctionX ? 0 : (junctionX - x) * Math.tan(theta);
    }
  };

  const panels: CombinedPanelItem[] = Array.from({ length: panelCount }, (_, i) => {
    const xL = edgeGapIn + i * (panelWidth + betweenGapIn);
    const xR = xL + panelWidth;

    const leftH  = ceilingH - floorAt(xL) - belowGapIn;
    const rightH = ceilingH - floorAt(xR) - belowGapIn;

    let type: CombinedPanelItem['type'];
    let junctionOffsetIn = 0;

    if (xR <= junctionX) {
      type = direction === 'up-right' ? 'rectangle' : 'trapezoid';
    } else if (xL >= junctionX) {
      type = direction === 'up-right' ? 'trapezoid' : 'rectangle';
    } else {
      type = 'pentagon';
      junctionOffsetIn = junctionX - xL;
    }

    return { index: i, type, widthIn: panelWidth, leftEdgeFromCombinedIn: xL, leftHeightIn: leftH, rightHeightIn: rightH, junctionOffsetIn };
  });

  const bad = panels.find(p => p.leftHeightIn <= 0 || p.rightHeightIn <= 0);
  if (bad) {
    return { ok: false, errorReason: `Combined panel ${bad.index + 1} stile is too short — reduce panel count or increase wall height.` };
  }

  return { ok: true, panelWidthIn: panelWidth, ceilingH, panels };
}

export function computeLayout(
  wall: WallInputs,
  stairAngleDeg: number,
  direction: 'up-right' | 'up-left'
): PanelLayout {
  const theta = stairAngleDeg * RAD;
  const {
    wallType,
    wallWidthIn, wallHeightAtTallEndIn, panelCount,
    landingWidthIn, landingHeightIn, landingPanelCount,
    upperStairWidthIn, upperStairHeightIn, upperStairPanelCount,
    combineUpperAndLanding, combinedPanelCount,
    edgeGapIn, betweenGapIn, belowGapIn, aboveGapIn,
  } = wall;

  const hasLowerStair  = wallType === 'stair' || wallType === 'landing-plus-stair' || wallType === 'stair-landing-stair';
  const hasLanding     = wallType === 'landing' || wallType === 'landing-plus-stair' || wallType === 'stair-landing-stair';
  const hasUpperStair  = wallType === 'stair-landing-stair';

  const empty: PanelLayout = {
    panelWidthIn: 0, leftStileHeightIn: 0, rightStileHeightIn: 0,
    panelLeftEdgesIn: [], stairPanels: [],
    landingPanelWidthIn: 0, landingPanelHeightIn: 0, landingPanelLeftEdgesIn: [], landingPanels: [],
    upperPanelWidthIn: 0, upperPanelLeftEdgesIn: [], upperStairPanels: [],
    combinedPanelWidthIn: 0, combinedCeilingH: 0, combinedPanels: [],
    valid: false,
  };

  // ── Lower stair section ───────────────────────────────────────────────────
  let panelWidthIn = 0, leftStileHeightIn = 0, rightStileHeightIn = 0;
  let panelLeftEdgesIn: number[] = [], stairPanels: StairPanelItem[] = [];

  if (hasLowerStair) {
    const res = computeStairPanels(
      wallWidthIn, wallHeightAtTallEndIn, panelCount,
      edgeGapIn, betweenGapIn, belowGapIn, aboveGapIn, theta, direction
    );
    if (!res.ok) return { ...empty, errorReason: `Stair section: ${res.errorReason}` };
    panelWidthIn      = res.panelWidthIn;
    stairPanels       = res.panels;
    leftStileHeightIn = stairPanels[0].leftHeightIn;
    rightStileHeightIn = stairPanels[0].rightHeightIn;
    panelLeftEdgesIn  = stairPanels.map(p => p.leftEdgeIn);
  }

  // ── Landing section ───────────────────────────────────────────────────────
  let landingPanelWidthIn = 0, landingPanelHeightIn = 0;
  let landingPanelLeftEdgesIn: number[] = [], landingPanels: LandingPanelItem[] = [];

  if (hasLanding) {
    const totalSpan = landingWidthIn - 2 * edgeGapIn - (landingPanelCount - 1) * betweenGapIn;
    landingPanelWidthIn = totalSpan / landingPanelCount;
    landingPanelHeightIn = landingHeightIn - aboveGapIn - belowGapIn;
    if (landingPanelWidthIn <= 0)
      return { ...empty, panelWidthIn, leftStileHeightIn, rightStileHeightIn, panelLeftEdgesIn, stairPanels,
        errorReason: `Landing: panel width is ${landingPanelWidthIn.toFixed(1)}" — reduce gaps or use fewer landing panels.` };
    if (landingPanelHeightIn <= 0)
      return { ...empty, panelWidthIn, leftStileHeightIn, rightStileHeightIn, panelLeftEdgesIn, stairPanels,
        errorReason: `Landing: panel height is ${landingPanelHeightIn.toFixed(1)}" — increase landing height or reduce gaps.` };
    landingPanels = Array.from({ length: landingPanelCount }, (_, i) => ({
      index: i, widthIn: landingPanelWidthIn, heightIn: landingPanelHeightIn,
      leftEdgeIn: edgeGapIn + i * (landingPanelWidthIn + betweenGapIn),
    }));
    landingPanelLeftEdgesIn = landingPanels.map(p => p.leftEdgeIn);
  }

  // ── Upper stair section ───────────────────────────────────────────────────
  let upperPanelWidthIn = 0;
  let upperPanelLeftEdgesIn: number[] = [], upperStairPanels: StairPanelItem[] = [];

  if (hasUpperStair) {
    const res = computeStairPanels(
      upperStairWidthIn, upperStairHeightIn, upperStairPanelCount,
      edgeGapIn, betweenGapIn, belowGapIn, aboveGapIn, theta, direction
    );
    if (!res.ok) return {
      ...empty, panelWidthIn, leftStileHeightIn, rightStileHeightIn, panelLeftEdgesIn, stairPanels,
      landingPanelWidthIn, landingPanelHeightIn, landingPanelLeftEdgesIn, landingPanels,
      errorReason: `Upper stair section: ${res.errorReason}`,
    };
    upperPanelWidthIn   = res.panelWidthIn;
    upperStairPanels    = res.panels;
    upperPanelLeftEdgesIn = upperStairPanels.map(p => p.leftEdgeIn);
  }

  // ── Combined landing + upper stair section ───────────────────────────────────
  let combinedPanelWidthIn = 0, combinedCeilingH = 0;
  let combinedPanels: CombinedPanelItem[] = [];

  if (hasUpperStair && combineUpperAndLanding) {
    const res = computeCombinedPanels(
      landingWidthIn, landingHeightIn,
      upperStairWidthIn, upperStairHeightIn,
      combinedPanelCount,
      edgeGapIn, betweenGapIn, belowGapIn, aboveGapIn,
      theta, direction
    );
    if (!res.ok) return {
      ...empty, panelWidthIn, leftStileHeightIn, rightStileHeightIn, panelLeftEdgesIn, stairPanels,
      landingPanelWidthIn, landingPanelHeightIn, landingPanelLeftEdgesIn, landingPanels,
      upperPanelWidthIn, upperPanelLeftEdgesIn, upperStairPanels,
      errorReason: `Combined section: ${res.errorReason}`,
    };
    combinedPanelWidthIn = res.panelWidthIn;
    combinedCeilingH     = res.ceilingH;
    combinedPanels       = res.panels;
  }

  return {
    panelWidthIn, leftStileHeightIn, rightStileHeightIn, panelLeftEdgesIn, stairPanels,
    landingPanelWidthIn, landingPanelHeightIn, landingPanelLeftEdgesIn, landingPanels,
    upperPanelWidthIn, upperPanelLeftEdgesIn, upperStairPanels,
    combinedPanelWidthIn, combinedCeilingH, combinedPanels,
    valid: true,
  };
}

export function recommendedPanelCount(wallWidthIn: number): number {
  if (wallWidthIn < 40) return 1;
  if (wallWidthIn < 72) return 2;
  if (wallWidthIn < 108) return 3;
  if (wallWidthIn < 150) return 4;
  return 5;
}

export function designFeedback(
  wall: WallInputs,
  layout: PanelLayout,
  stairAngleDeg: number
): DesignFeedback {
  if (wall.wallType === 'landing') {
    return { panelCountRec: 0, panelCountNote: '', proportionNote: '', spacingNotes: [], miterWarning: undefined };
  }

  const rec = recommendedPanelCount(wall.wallWidthIn);
  const wallFt = (wall.wallWidthIn / 12).toFixed(0);

  const panelCountNote =
    wall.panelCount === rec
      ? `Good fit for a ${wallFt}′ wall.`
      : `For a ${wallFt}′ wall, ${rec} panels is typical — each would be ~${toFraction(Math.round(wall.wallWidthIn / rec))}" wide.`;

  let proportionNote = '';
  if (layout.valid && layout.panelWidthIn > 0) {
    const ratio = layout.leftStileHeightIn / layout.panelWidthIn;
    if (ratio < 1.0)
      proportionNote = `Panels are wider than tall (${ratio.toFixed(1)}:1). Aim for 1.5–2× taller than wide for a classic look.`;
    else if (ratio > 3.0)
      proportionNote = `Panels are very tall (${ratio.toFixed(1)}:1). Consider fewer panels or a larger below/above gap.`;
    else if (ratio >= 1.5 && ratio <= 2.5)
      proportionNote = `Proportion looks great (${ratio.toFixed(1)}:1 — classic wainscoting range).`;
    else
      proportionNote = `Proportion ${ratio.toFixed(1)}:1 — within acceptable range.`;
  }

  const spacingNotes: string[] = [];
  if (wall.edgeGapIn < wall.betweenGapIn - 0.5)
    spacingNotes.push('Edge gaps smaller than between-panel gaps — for visual balance, edge gap ≥ between gap.');
  if (wall.belowGapIn < 1)
    spacingNotes.push('Below gap under 1" — panel may appear to rest on the stringer.');
  if (wall.aboveGapIn < 1)
    spacingNotes.push('Above gap under 1" — panel may appear to touch the wall top.');
  if (wall.edgeGapIn > 8)
    spacingNotes.push('Edge gap over 8" — panels may look small relative to the wall edge space.');

  let miterWarning: string | undefined;
  const acuteAngle = 45 + stairAngleDeg / 2;
  if (acuteAngle > 47)
    miterWarning = `Your ${stairAngleDeg.toFixed(1)}° stair angle produces a ${acuteAngle.toFixed(1)}° miter that exceeds standard saw range — you'll get workaround options in the results step.`;

  return { panelCountRec: rec, panelCountNote, proportionNote, spacingNotes, miterWarning };
}

export function panelInputsFromLayout(layout: PanelLayout, trimWidthIn: number): PanelInputs {
  return {
    widthIn: layout.panelWidthIn,
    leftHeightIn: layout.leftStileHeightIn,
    rightHeightIn: layout.rightStileHeightIn,
    trimWidthIn,
  };
}
