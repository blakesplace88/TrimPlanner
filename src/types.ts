export interface StairInputs {
  method: 'rise-run' | 'angle';
  rise: number;
  run: number;
  angleDeg: number;
  direction: 'up-right' | 'up-left';
}

export type WallType = 'stair' | 'landing' | 'landing-plus-stair' | 'stair-landing-stair';

export interface WallInputs {
  wallType: WallType;

  // ── Lower / only stair section (diagonal wall following the stringer)
  wallWidthIn: number;            // horizontal span of stair wall
  wallHeightAtTallEndIn: number;  // height above stringer at the tall (low-stair) end
  panelCount: number;             // number of stair panels

  // ── Landing section (flat, vertical rectangular wall)
  landingWidthIn: number;
  landingHeightIn: number;
  landingPanelCount: number;

  // ── Upper stair section (stair-landing-stair only)
  upperStairWidthIn: number;      // horizontal span of upper stair wall
  upperStairHeightIn: number;     // height above upper stringer at the tall (landing) end
  upperStairPanelCount: number;

  // ── Combined landing + upper stair (stair-landing-stair only)
  combineUpperAndLanding: boolean;  // treat landing + upper stair as one continuous panel space
  combinedPanelCount: number;

  // ── Shared spacing (applies to all sections)
  edgeGapIn: number;
  betweenGapIn: number;
  belowGapIn: number;    // stair: stringer→bottom rail; landing: baseboard→bottom rail
  aboveGapIn: number;    // gap from top rail to wall top / crown
  trimWidthIn: number;
}

// PanelInputs: computed from layout for a single panel.
// Trapezoid: horizontal top rail (90° corners), angled bottom rail follows stringer.
export interface PanelInputs {
  widthIn: number;
  leftHeightIn: number;
  rightHeightIn: number;
  trimWidthIn: number;
}

export interface ProfileInputs {
  type: 'flat' | 'profiled';
  springAngleDeg: number;
}

export interface CutAngle {
  miterDeg: number;
  bevelDeg: number;
  direction: 'left' | 'right';
  outOfRange: boolean;
}

export interface CutPiece {
  name: string;
  lengthIn: number;
  leftCut: CutAngle;
  rightCut: CutAngle;
}

export interface AppState {
  step: 1 | 2 | 3 | 4;
  stair: StairInputs;
  wall: WallInputs;
  profile: ProfileInputs;
}
