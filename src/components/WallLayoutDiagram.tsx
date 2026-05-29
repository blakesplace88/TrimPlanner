import { toFraction } from '../lib/geometry';
import type { WallInputs } from '../types';
import type { PanelLayout } from '../lib/layout';

interface Props {
  wall: WallInputs;
  layout: PanelLayout;
  stairAngleDeg: number;
  direction: 'up-right' | 'up-left';
}

const SVG_W = 640;
const SVG_H = 340;
const PAD_L = 56;
const PAD_R = 24;
const PAD_T = 28;
const PAD_B = 44;

export default function WallLayoutDiagram({ wall, layout, stairAngleDeg, direction }: Props) {
  const theta = stairAngleDeg * (Math.PI / 180);
  const {
    wallType, wallWidthIn, wallHeightAtTallEndIn,
    landingWidthIn, landingHeightIn,
    upperStairWidthIn, upperStairHeightIn,
    edgeGapIn, betweenGapIn, belowGapIn, aboveGapIn, trimWidthIn,
    combineUpperAndLanding,
  } = wall;

  const hasLowerStair  = wallType === 'stair' || wallType === 'landing-plus-stair' || wallType === 'stair-landing-stair';
  const hasLanding     = wallType === 'landing' || wallType === 'landing-plus-stair' || wallType === 'stair-landing-stair';
  const hasUpperStair  = wallType === 'stair-landing-stair';

  const drawW = SVG_W - PAD_L - PAD_R;
  const drawH = SVG_H - PAD_T - PAD_B;

  // ── Absolute x positions (left to right) ─────────────────────────────────
  // For up-right: lower stair → landing → upper stair
  // For up-left:  upper stair → landing → lower stair
  //
  // y=0 at the base of the lower stair section's tall end (lowest stringer point).
  // The lower stringer rises by lowerStairRise = wallWidthIn * tan(theta) across the lower section.
  // The landing floor is at y = lowerStairRise.
  // The upper stringer starts at y = lowerStairRise (landing floor level) and rises further.

  const lowerW = hasLowerStair ? wallWidthIn : 0;
  const landW  = hasLanding    ? landingWidthIn : 0;
  const upperW = hasUpperStair ? upperStairWidthIn : 0;

  const lowerRise = lowerW * Math.tan(theta);  // lower stringer total rise
  const upperRise = upperW * Math.tan(theta);  // upper stringer total rise

  // Absolute x positions (for up-right layout: lower | landing | upper)
  // For up-left this mirrors: upper | landing | lower
  const lowerXStart = direction === 'up-right' ? 0 : landW + upperW;
  const landXStart  = direction === 'up-right' ? lowerW : upperW;
  const upperXStart = direction === 'up-right' ? lowerW + landW : 0;

  const totalWidthIn = lowerW + landW + upperW;

  // Vertical extents (y = up)
  const lowerTallEndTop = hasLowerStair ? wallHeightAtTallEndIn : 0;
  const landingFloorY   = hasLanding    ? lowerRise : 0;
  const landingTop      = hasLanding    ? landingFloorY + landingHeightIn : 0;
  const upperTallEndTop = hasUpperStair ? landingFloorY + upperStairHeightIn : 0;
  const totalHeightIn   = Math.max(lowerTallEndTop, landingTop, upperTallEndTop, 1);

  const scaleX = drawW / totalWidthIn;
  const scaleY = drawH / totalHeightIn;
  const scale  = Math.min(scaleX, scaleY, 4.5);

  const toSvg = (xIn: number, yIn: number) => ({
    x: PAD_L + xIn * scale,
    y: PAD_T + (totalHeightIn - yIn) * scale,
  });

  // ── Stringer height functions ─────────────────────────────────────────────
  // Lower stringer: at absolute x within [lowerXStart, lowerXStart+lowerW]
  const lowerStringerY = (absX: number): number => {
    const localX = absX - lowerXStart;
    return direction === 'up-right'
      ? localX * Math.tan(theta)
      : (lowerW - localX) * Math.tan(theta);
  };
  // Upper stringer: at absolute x within [upperXStart, upperXStart+upperW]
  const upperStringerY = (absX: number): number => {
    const localX = absX - upperXStart;
    return landingFloorY + (direction === 'up-right'
      ? localX * Math.tan(theta)
      : (upperW - localX) * Math.tan(theta));
  };

  const fmt = toFraction;
  const tw  = trimWidthIn * scale;

  function pts(...p: { x: number; y: number }[]) {
    return p.map(pt => `${pt.x},${pt.y}`).join(' ');
  }

  function vAnnot(x: number, y1: number, y2: number, label: string, side: 'left' | 'right' = 'left', color = '#6b7280') {
    if (Math.abs(y2 - y1) < 4) return null;
    const tx = side === 'left' ? x - 8 : x + 8;
    return (
      <g>
        <line x1={x} y1={y1} x2={x} y2={y2} stroke={color} strokeWidth={1}
          markerEnd="url(#wArrowD)" markerStart="url(#wArrowU)" />
        <text x={tx} y={(y1 + y2) / 2} textAnchor="middle" dominantBaseline="middle"
          fill={color} fontSize={9} transform={`rotate(-90,${tx},${(y1 + y2) / 2})`}>
          {label}
        </text>
      </g>
    );
  }

  function hAnnot(x1: number, x2: number, y: number, label: string, color = '#6b7280') {
    if (Math.abs(x2 - x1) < 4) return null;
    return (
      <g>
        <line x1={x1} y1={y} x2={x2} y2={y} stroke={color} strokeWidth={1}
          markerEnd="url(#wArrowR)" markerStart="url(#wArrowL)" />
        <text x={(x1 + x2) / 2} y={y - 5} textAnchor="middle" fill={color} fontSize={9}>
          {label}
        </text>
      </g>
    );
  }

  // Bottom of SVG diagram (for width annotation y)
  const svgBotY = PAD_T + totalHeightIn * scale;

  // ── Lower stair polygon corners ───────────────────────────────────────────
  const lsTL = hasLowerStair ? toSvg(lowerXStart,         lowerTallEndTop) : null;
  const lsTR = hasLowerStair ? toSvg(lowerXStart + lowerW, lowerTallEndTop) : null;
  const lsBL = hasLowerStair ? toSvg(lowerXStart,         lowerStringerY(lowerXStart)) : null;
  const lsBR = hasLowerStair ? toSvg(lowerXStart + lowerW, lowerStringerY(lowerXStart + lowerW)) : null;

  // ── Landing polygon corners ───────────────────────────────────────────────
  const laTL = hasLanding ? toSvg(landXStart,         landingTop) : null;
  const laTR = hasLanding ? toSvg(landXStart + landW,  landingTop) : null;
  const laBL = hasLanding ? toSvg(landXStart,         landingFloorY) : null;
  const laBR = hasLanding ? toSvg(landXStart + landW,  landingFloorY) : null;

  // ── Upper stair polygon corners ───────────────────────────────────────────
  const usTL = hasUpperStair ? toSvg(upperXStart,         upperTallEndTop) : null;
  const usTR = hasUpperStair ? toSvg(upperXStart + upperW, upperTallEndTop) : null;
  const usBL = hasUpperStair ? toSvg(upperXStart,         upperStringerY(upperXStart)) : null;
  const usBR = hasUpperStair ? toSvg(upperXStart + upperW, upperStringerY(upperXStart + upperW)) : null;

  // ── Top rail y for each stair section ────────────────────────────────────
  const lowerTopRailY  = hasLowerStair ? lowerTallEndTop - aboveGapIn : 0;
  const upperTopRailY  = hasUpperStair ? upperTallEndTop - aboveGapIn : 0;
  const landPanelTopY  = hasLanding    ? landingFloorY + landingHeightIn - aboveGapIn : 0;
  const landPanelBotY  = hasLanding    ? landingFloorY + belowGapIn : 0;

  return (
    <div className="space-y-2">
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="w-full border border-stone-200 rounded-lg bg-white"
        aria-label="Wall layout diagram"
      >
        <defs>
          <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse"
            patternTransform={`rotate(${direction === 'up-right' ? stairAngleDeg : -stairAngleDeg})`}>
            <line x1="0" y1="0" x2="0" y2="6" stroke="#d97706" strokeWidth="1" opacity="0.3" />
          </pattern>
          <marker id="wArrowR" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,1 L5,3 L0,5" fill="none" stroke="#6b7280" strokeWidth="1" />
          </marker>
          <marker id="wArrowL" markerWidth="6" markerHeight="6" refX="1" refY="3" orient="auto-start-reverse">
            <path d="M0,1 L5,3 L0,5" fill="none" stroke="#6b7280" strokeWidth="1" />
          </marker>
          <marker id="wArrowU" markerWidth="6" markerHeight="6" refX="3" refY="1" orient="auto-start-reverse">
            <path d="M1,5 L3,1 L5,5" fill="none" stroke="#6b7280" strokeWidth="1" />
          </marker>
          <marker id="wArrowD" markerWidth="6" markerHeight="6" refX="3" refY="5" orient="auto">
            <path d="M1,1 L3,5 L5,1" fill="none" stroke="#6b7280" strokeWidth="1" />
          </marker>
          <marker id="amberArrowR" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,1 L5,3 L0,5" fill="none" stroke="#b45309" strokeWidth="1" />
          </marker>
          <marker id="amberArrowL" markerWidth="6" markerHeight="6" refX="1" refY="3" orient="auto-start-reverse">
            <path d="M0,1 L5,3 L0,5" fill="none" stroke="#b45309" strokeWidth="1" />
          </marker>
        </defs>

        {/* ── Lower stair section ─────────────────────────────────────────── */}
        {hasLowerStair && lsTL && lsTR && lsBR && lsBL && (
          <g>
            <polygon points={pts(lsTL, lsTR, lsBR, lsBL)} fill="#f5f3ee" stroke="#d1cfc9" strokeWidth="1.5" />
            <polygon
              points={`${lsBL.x},${lsBL.y} ${lsBR.x},${lsBR.y} ${lsBR.x},${lsBR.y + 12} ${lsBL.x},${lsBL.y + 12}`}
              fill="url(#hatch)" stroke="none" />
            <line x1={lsBL.x} y1={lsBL.y} x2={lsBR.x} y2={lsBR.y}
              stroke="#b45309" strokeWidth="2" strokeDasharray="6 3" />

            {/* Stair angle arc at tall end */}
            {(() => {
              const cx = direction === 'up-right' ? lsBL.x : lsBR.x;
              const cy = direction === 'up-right' ? lsBL.y : lsBR.y;
              const r = 18; const sign = direction === 'up-right' ? 1 : -1;
              const sweepCW = direction === 'up-right' ? 0 : 1;
              const arcEndX = cx + sign * r * Math.cos(theta);
              const arcEndY = cy - r * Math.sin(theta);
              const startX  = cx + (direction === 'up-right' ? r : -r);
              return (
                <g>
                  <path d={`M ${startX} ${cy} A ${r} ${r} 0 0 ${sweepCW} ${arcEndX} ${arcEndY}`}
                    fill="none" stroke="#b45309" strokeWidth="1.2" />
                  <text x={direction === 'up-right' ? cx + r + 4 : cx - r - 4} y={cy - 6}
                    textAnchor={direction === 'up-right' ? 'start' : 'end'}
                    fill="#b45309" fontSize={9} fontWeight="bold">{stairAngleDeg.toFixed(1)}°</text>
                </g>
              );
            })()}

            {/* Lower stair panel frames */}
            {layout.valid && layout.stairPanels.map((p, i) => {
              const absL = lowerXStart + p.leftEdgeIn;
              const absR = absL + p.widthIn;
              const tlp = toSvg(absL, lowerTopRailY);
              const trp = toSvg(absR, lowerTopRailY);
              const blp = toSvg(absL, lowerStringerY(absL) + belowGapIn);
              const brp = toSvg(absR, lowerStringerY(absR) + belowGapIn);
              const cx  = (tlp.x + trp.x + blp.x + brp.x) / 4;
              const cy  = (tlp.y + trp.y + blp.y + brp.y) / 4;
              return (
                <g key={i}>
                  <polygon points={pts(tlp, trp, brp, blp)} fill="#fef3c7" stroke="none" />
                  <polygon points={pts(tlp, trp, brp, blp)} fill="none"
                    stroke="#78350f" strokeWidth={Math.max(tw, 1)} strokeLinejoin="miter" />
                  <polygon points={pts(tlp, trp, brp, blp)} fill="none" stroke="#451a03" strokeWidth={1} />
                  {p.widthIn * scale > 20 && (
                    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle"
                      fill="#78350f" fontSize={10} fontWeight="600">{i + 1}</text>
                  )}
                </g>
              );
            })}

            {/* Lower stair height annotation */}
            {(() => {
              const isLeft = direction === 'up-right';
              const svgX = isLeft ? PAD_L - 16 : PAD_L + totalWidthIn * scale + 16;
              const side = isLeft ? 'left' : 'right';
              return vAnnot(svgX, lsTL.y, isLeft ? lsBL.y : lsBR.y, fmt(wallHeightAtTallEndIn), side);
            })()}
          </g>
        )}

        {/* ── Landing section ─────────────────────────────────────────────── */}
        {hasLanding && laTL && laTR && laBR && laBL && (
          <g>
            <rect x={laTL.x} y={laTL.y} width={landW * scale} height={landingHeightIn * scale}
              fill="#f0f0ec" stroke="#ccc9c3" strokeWidth="1.5" />
            <text x={(laTL.x + laTR.x) / 2} y={laBL.y - 6}
              textAnchor="middle" fill="#92400e" fontSize={8} fontWeight="600" opacity="0.6">
              LANDING
            </text>

            {/* Landing panel frames (skipped when combined mode is on) */}
            {layout.valid && !combineUpperAndLanding && layout.landingPanels.map((p, i) => {
              const absL = landXStart + p.leftEdgeIn;
              const absR = absL + p.widthIn;
              const tlp = toSvg(absL, landPanelTopY);
              const trp = toSvg(absR, landPanelTopY);
              const blp = toSvg(absL, landPanelBotY);
              const cx  = (tlp.x + trp.x) / 2;
              const cy  = (tlp.y + blp.y) / 2;
              return (
                <g key={i}>
                  <rect x={tlp.x} y={tlp.y} width={p.widthIn * scale} height={p.heightIn * scale}
                    fill="#e8f4f8" stroke="none" />
                  <rect x={tlp.x} y={tlp.y} width={p.widthIn * scale} height={p.heightIn * scale}
                    fill="none" stroke="#1e6a8e" strokeWidth={Math.max(tw, 1)} strokeLinejoin="miter" />
                  <rect x={tlp.x} y={tlp.y} width={p.widthIn * scale} height={p.heightIn * scale}
                    fill="none" stroke="#0c3a52" strokeWidth={1} />
                  {p.widthIn * scale > 20 && (
                    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle"
                      fill="#1e6a8e" fontSize={10} fontWeight="600">
                      {String.fromCharCode(65 + i)}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Landing height annotation (opposite side from lower stair) */}
            {(() => {
              const isRight = direction === 'up-right';
              const svgX = isRight
                ? PAD_L + totalWidthIn * scale + 16
                : PAD_L - 16;
              const side = isRight ? 'right' : 'left';
              return vAnnot(svgX, laTL.y, laBL.y, fmt(landingHeightIn), side);
            })()}
          </g>
        )}

        {/* ── Upper stair section ─────────────────────────────────────────── */}
        {hasUpperStair && usTL && usTR && usBR && usBL && (
          <g>
            <polygon points={pts(usTL, usTR, usBR, usBL)} fill="#f5f3ee" stroke="#d1cfc9" strokeWidth="1.5" />
            <polygon
              points={`${usBL.x},${usBL.y} ${usBR.x},${usBR.y} ${usBR.x},${usBR.y + 12} ${usBL.x},${usBL.y + 12}`}
              fill="url(#hatch)" stroke="none" />
            <line x1={usBL.x} y1={usBL.y} x2={usBR.x} y2={usBR.y}
              stroke="#b45309" strokeWidth="2" strokeDasharray="6 3" />

            {/* Upper stair panel frames (skipped when combined mode is on) */}
            {layout.valid && !combineUpperAndLanding && layout.upperStairPanels.map((p, i) => {
              const absL = upperXStart + p.leftEdgeIn;
              const absR = absL + p.widthIn;
              const tlp = toSvg(absL, upperTopRailY);
              const trp = toSvg(absR, upperTopRailY);
              const blp = toSvg(absL, upperStringerY(absL) + belowGapIn);
              const brp = toSvg(absR, upperStringerY(absR) + belowGapIn);
              const cx  = (tlp.x + trp.x + blp.x + brp.x) / 4;
              const cy  = (tlp.y + trp.y + blp.y + brp.y) / 4;
              return (
                <g key={i}>
                  <polygon points={pts(tlp, trp, brp, blp)} fill="#fde68a" stroke="none" />
                  <polygon points={pts(tlp, trp, brp, blp)} fill="none"
                    stroke="#78350f" strokeWidth={Math.max(tw, 1)} strokeLinejoin="miter" />
                  <polygon points={pts(tlp, trp, brp, blp)} fill="none" stroke="#451a03" strokeWidth={1} />
                  {p.widthIn * scale > 20 && (
                    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle"
                      fill="#78350f" fontSize={10} fontWeight="600">
                      {String.fromCharCode(65 + layout.stairPanels.length + layout.landingPanels.length + i)}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Combined panel frames (drawn across landing + upper stair when combine mode is on) */}
            {layout.valid && combineUpperAndLanding && layout.combinedPanels.map((p, i) => {
              const combinedXStart = direction === 'up-right' ? landXStart : upperXStart;
              const junctionAbsX   = direction === 'up-right' ? upperXStart : landXStart;
              const topWallY = landingFloorY + layout.combinedCeilingH;

              const absXL = combinedXStart + p.leftEdgeFromCombinedIn;
              const absXR = absXL + p.widthIn;
              const absXJ = junctionAbsX;

              const tlp = toSvg(absXL, topWallY);
              const trp = toSvg(absXR, topWallY);

              let polyPoints: string;
              let fillColor: string;
              let cx: number, cy: number;

              if (p.type === 'rectangle') {
                const blp = toSvg(absXL, landingFloorY + belowGapIn);
                const brp = toSvg(absXR, landingFloorY + belowGapIn);
                polyPoints = pts(tlp, trp, brp, blp);
                fillColor = '#d1e8f0';
                cx = (tlp.x + trp.x) / 2;
                cy = (tlp.y + blp.y) / 2;
              } else if (p.type === 'trapezoid') {
                const blp = toSvg(absXL, upperStringerY(absXL) + belowGapIn);
                const brp = toSvg(absXR, upperStringerY(absXR) + belowGapIn);
                polyPoints = pts(tlp, trp, brp, blp);
                fillColor = '#fde68a';
                cx = (tlp.x + trp.x + blp.x + brp.x) / 4;
                cy = (tlp.y + trp.y + blp.y + brp.y) / 4;
              } else {
                // pentagon
                const isUpRight = direction === 'up-right';
                const blp = isUpRight
                  ? toSvg(absXL, landingFloorY + belowGapIn)
                  : toSvg(absXL, upperStringerY(absXL) + belowGapIn);
                const jcp = toSvg(absXJ, landingFloorY + belowGapIn);
                const brp = isUpRight
                  ? toSvg(absXR, upperStringerY(absXR) + belowGapIn)
                  : toSvg(absXR, landingFloorY + belowGapIn);
                polyPoints = pts(tlp, trp, brp, jcp, blp);
                fillColor = '#e8f0d0';
                cx = (tlp.x + trp.x + brp.x + jcp.x + blp.x) / 5;
                cy = (tlp.y + trp.y + brp.y + jcp.y + blp.y) / 5;
              }

              return (
                <g key={i}>
                  <polygon points={polyPoints} fill={fillColor} stroke="none" />
                  <polygon points={polyPoints} fill="none"
                    stroke="#78350f" strokeWidth={Math.max(tw, 1)} strokeLinejoin="miter" />
                  <polygon points={polyPoints} fill="none" stroke="#451a03" strokeWidth={1} />
                  {p.widthIn * scale > 20 && (
                    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle"
                      fill="#451a03" fontSize={10} fontWeight="600">
                      {String.fromCharCode(65 + layout.stairPanels.length + i)}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Upper stair height annotation */}
            {(() => {
              const isRight = direction === 'up-right';
              const svgX = isRight ? PAD_L + totalWidthIn * scale + 16 : PAD_L - 16;
              const side = isRight ? 'right' : 'left';
              const refBR = direction === 'up-right' ? usBL : usBR;
              return vAnnot(svgX, usTL.y, refBR.y, fmt(upperStairHeightIn), side);
            })()}
          </g>
        )}

        {/* ── Width annotations ──────────────────────────────────────────── */}
        {hasLowerStair && hAnnot(
          toSvg(lowerXStart, 0).x, toSvg(lowerXStart + lowerW, 0).x,
          svgBotY + 20,
          fmt(wallWidthIn) + (hasUpperStair ? ' (lower)' : '')
        )}
        {hasLanding && hAnnot(
          toSvg(landXStart, 0).x, toSvg(landXStart + landW, 0).x,
          svgBotY + 20, fmt(landingWidthIn)
        )}
        {hasUpperStair && hAnnot(
          toSvg(upperXStart, 0).x, toSvg(upperXStart + upperW, 0).x,
          svgBotY + 20, fmt(upperStairWidthIn) + ' (upper)'
        )}

        {/* ── Gap annotations (below + above on tall-end stile of first lower panel) ── */}
        {hasLowerStair && layout.valid && layout.stairPanels.length > 0 && (() => {
          const p0 = layout.stairPanels[0];
          const xAnnot = direction === 'up-right'
            ? lowerXStart + p0.leftEdgeIn
            : lowerXStart + p0.leftEdgeIn + p0.widthIn;
          const side = direction === 'up-right' ? 'left' : 'right';
          const svgXA = toSvg(xAnnot, 0).x + (direction === 'up-right' ? -10 : 10);
          const svgStrY   = toSvg(xAnnot, lowerStringerY(xAnnot)).y;
          const svgBotRY  = toSvg(xAnnot, lowerStringerY(xAnnot) + belowGapIn).y;
          const svgTopY   = toSvg(xAnnot, lowerTopRailY).y;
          const svgWTopY  = toSvg(xAnnot, lowerTallEndTop).y;
          return (
            <g>
              {vAnnot(svgXA, svgStrY, svgBotRY, fmt(belowGapIn), side, '#64748b')}
              {vAnnot(svgXA, svgWTopY, svgTopY, fmt(aboveGapIn), side, '#64748b')}
            </g>
          );
        })()}

        {/* Division lines between sections */}
        {hasLowerStair && hasLanding && (() => {
          const divX = toSvg(lowerXStart + lowerW, 0).x;
          const yTop = Math.min(lsTL?.y ?? 9999, laTL?.y ?? 9999);
          const yBot = Math.max(lsBR?.y ?? 0, laBL?.y ?? 0);
          return <line x1={divX} y1={yTop} x2={divX} y2={yBot}
            stroke="#92400e" strokeWidth={1.5} strokeDasharray="4 4" opacity={0.4} />;
        })()}
        {hasUpperStair && hasLanding && (() => {
          const divX = toSvg(landXStart + landW, 0).x;
          const yTop = Math.min(laTL?.y ?? 9999, usTL?.y ?? 9999);
          const yBot = Math.max(laBR?.y ?? 0, usBL?.y ?? 0);
          return <line x1={divX} y1={yTop} x2={divX} y2={yBot}
            stroke="#92400e" strokeWidth={1.5} strokeDasharray="4 4" opacity={0.4} />;
        })()}

        {/* Invalid overlay */}
        {!layout.valid && (
          <g>
            <rect x={PAD_L} y={PAD_T} width={totalWidthIn * scale} height={totalHeightIn * scale}
              fill="rgba(239,68,68,0.07)" rx={4} />
            <text x={PAD_L + totalWidthIn * scale / 2} y={PAD_T + totalHeightIn * scale / 2 - 8}
              textAnchor="middle" fill="#dc2626" fontSize={11} fontWeight="bold">Layout invalid</text>
            <text x={PAD_L + totalWidthIn * scale / 2} y={PAD_T + totalHeightIn * scale / 2 + 8}
              textAnchor="middle" fill="#dc2626" fontSize={9}>{layout.errorReason}</text>
          </g>
        )}
      </svg>

      {/* Dimension summary */}
      {layout.valid && (
        <div className="text-xs text-stone-500 bg-stone-50 border border-stone-200 rounded px-3 py-2 space-y-1">
          {hasLowerStair && layout.stairPanels.length > 0 && (
            <div>
              <span className="font-medium text-stone-700">
                {hasUpperStair ? 'Lower stair' : 'Stair'} panels
              </span>
              {' — '}{fmt(layout.panelWidthIn)} wide ·{' '}
              {layout.stairPanels.map((p, i) => (
                <span key={i} className="mr-2">
                  P{i + 1}: {fmt(p.leftHeightIn)}/{fmt(p.rightHeightIn)}
                </span>
              ))}
            </div>
          )}
          {hasLanding && !combineUpperAndLanding && (
            <div>
              <span className="font-medium text-stone-700">Landing panels</span>
              {' — '}{fmt(layout.landingPanelWidthIn)} wide · {fmt(layout.landingPanelHeightIn)} tall
            </div>
          )}
          {hasUpperStair && !combineUpperAndLanding && layout.upperStairPanels.length > 0 && (
            <div>
              <span className="font-medium text-stone-700">Upper stair panels</span>
              {' — '}{fmt(layout.upperPanelWidthIn)} wide ·{' '}
              {layout.upperStairPanels.map((p, i) => (
                <span key={i} className="mr-2">
                  P{i + 1}: {fmt(p.leftHeightIn)}/{fmt(p.rightHeightIn)}
                </span>
              ))}
            </div>
          )}
          {hasUpperStair && combineUpperAndLanding && layout.combinedPanels.length > 0 && (
            <div>
              <span className="font-medium text-stone-700">Combined panels</span>
              {' — '}{fmt(layout.combinedPanelWidthIn)} wide ·{' '}
              {layout.combinedPanels.map((p, i) => (
                <span key={i} className="mr-2">
                  {String.fromCharCode(65 + i)} ({p.type[0].toUpperCase()}): {fmt(p.leftHeightIn)}/{fmt(p.rightHeightIn)}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
