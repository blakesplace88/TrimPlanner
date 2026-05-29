import { useRef } from 'react';
import { stairAngleDeg, miterSawAngle, frameCornerAngles, toFraction } from '../lib/geometry';
import type { StairInputs, PanelInputs } from '../types';

// ── Pentagon panel diagram ───────────────────────────────────────────────────
export interface PentagonPanelProps {
  angleDeg: number;
  direction: 'up-right' | 'up-left';
  widthIn: number;
  leftHeightIn: number;
  rightHeightIn: number;
  junctionOffsetIn: number;
  trimWidthIn: number;
}

export function PentagonPanelDiagram({
  angleDeg, direction, widthIn, leftHeightIn, rightHeightIn, junctionOffsetIn, trimWidthIn,
}: PentagonPanelProps) {
  const angleRad = angleDeg * Math.PI / 180;
  const W_SVG = 580, H_SVG = 380, PAD = 70;

  const maxH = Math.max(leftHeightIn, rightHeightIn);
  const scale = Math.min((W_SVG - PAD * 2) / widthIn, (H_SVG - PAD * 2 - 30) / maxH, 5);
  const Wpx = widthIn * scale;
  const juncPx = junctionOffsetIn * scale;
  const tw = trimWidthIn * scale;

  const tlp = { x: PAD, y: PAD };
  const trp = { x: PAD + Wpx, y: PAD };
  const blp = { x: PAD,       y: PAD + leftHeightIn  * scale };
  const brp = { x: PAD + Wpx, y: PAD + rightHeightIn * scale };

  // Junction corner: for up-right landing is LEFT, so junction is at leftH height (flat floor).
  // For up-left landing is RIGHT, so junction is at rightH height (flat floor).
  const jcp = direction === 'up-right'
    ? { x: PAD + juncPx, y: PAD + leftHeightIn  * scale }
    : { x: PAD + juncPx, y: PAD + rightHeightIn * scale };

  const miterTop   = 45;
  const miterJunc  = angleDeg / 2;
  const miterAcute = 45 + angleDeg / 2;

  // BL corner: landing-side 45° for up-right, stair-side acute for up-left
  const miterBL = direction === 'up-right' ? miterTop   : miterAcute;
  const miterBR = direction === 'up-right' ? miterAcute : miterTop;

  // Stringer reference line through the angled stair bottom piece
  const ext = 32;
  const cosA = Math.cos(angleRad), sinA = Math.sin(angleRad);
  let strinP1: { x: number; y: number }, strinP2: { x: number; y: number };
  if (direction === 'up-right') {
    // Stringer rises right: from JC (low) upward to BR (high in wall = small SVG y)
    strinP1 = { x: jcp.x - cosA * ext, y: jcp.y + sinA * ext };
    strinP2 = { x: brp.x + cosA * ext, y: brp.y - sinA * ext };
  } else {
    // Stringer rises left: from BL (high in wall = small SVG y) downward to JC
    strinP1 = { x: blp.x - cosA * ext, y: blp.y - sinA * ext };
    strinP2 = { x: jcp.x + cosA * ext, y: jcp.y + sinA * ext };
  }

  function cornerLabel(miter: number, x: number, y: number, ldx: number, ldy: number) {
    const oor = miter > 47;
    return (
      <g>
        <circle cx={x} cy={y} r={14} fill={oor ? '#dc2626' : '#92400e'} opacity={0.9} />
        <text x={x} y={y + 1} textAnchor="middle" dominantBaseline="middle"
          fill="white" fontSize={9} fontWeight="bold" fontFamily="monospace">
          {miter.toFixed(0)}°
        </text>
        {oor && (
          <text x={x + ldx * 22} y={y + ldy * 22}
            textAnchor={ldx > 0 ? 'start' : ldx < 0 ? 'end' : 'middle'}
            dominantBaseline="middle" fill="#dc2626" fontSize={8} fontWeight="bold">⚠</text>
        )}
      </g>
    );
  }

  const polyPts = [tlp, trp, brp, jcp, blp].map(p => `${p.x},${p.y}`).join(' ');

  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${W_SVG} ${H_SVG}`}
        className="w-full border border-stone-200 rounded-lg bg-white"
        aria-label="Pentagon panel frame diagram">
        <defs>
          <marker id="ppArrowR" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6" fill="none" stroke="#6b7280" strokeWidth="1" />
          </marker>
          <marker id="ppArrowL" markerWidth="6" markerHeight="6" refX="1" refY="3" orient="auto-start-reverse">
            <path d="M0,0 L6,3 L0,6" fill="none" stroke="#6b7280" strokeWidth="1" />
          </marker>
          <marker id="ppArrowU" markerWidth="6" markerHeight="6" refX="3" refY="1" orient="auto-start-reverse">
            <path d="M0,6 L3,0 L6,6" fill="none" stroke="#6b7280" strokeWidth="1" />
          </marker>
          <marker id="ppArrowD" markerWidth="6" markerHeight="6" refX="3" refY="5" orient="auto">
            <path d="M0,0 L3,6 L6,0" fill="none" stroke="#6b7280" strokeWidth="1" />
          </marker>
        </defs>

        <rect x={0} y={0} width={W_SVG} height={H_SVG} fill="#f8f7f4" />

        {/* Stringer reference */}
        <line x1={strinP1.x} y1={strinP1.y} x2={strinP2.x} y2={strinP2.y}
          stroke="#b45309" strokeWidth={2} strokeDasharray="6 3" opacity={0.7} />
        <text x={strinP2.x + 6} y={strinP2.y} fill="#b45309" fontSize={9} dominantBaseline="middle">stringer</text>

        {/* Junction dashed divider */}
        <line x1={jcp.x} y1={PAD - 10} x2={jcp.x} y2={Math.max(jcp.y, brp.y) + 6}
          stroke="#6b7280" strokeWidth={1} strokeDasharray="3 3" opacity={0.4} />
        <text x={jcp.x} y={PAD - 14} textAnchor="middle" fill="#6b7280" fontSize={8}>junction</text>

        {/* Panel fill */}
        <polygon points={polyPts} fill="#e8f0d0" stroke="none" />
        {/* Trim stroke */}
        <polygon points={polyPts} fill="none" stroke="#78350f" strokeWidth={Math.max(tw, 1)} strokeLinejoin="miter" />
        {/* Outer outline */}
        <polygon points={polyPts} fill="none" stroke="#451a03" strokeWidth={1.5} />

        {/* Corner labels */}
        {cornerLabel(miterTop,   tlp.x, tlp.y,  -1, -1)}
        {cornerLabel(miterTop,   trp.x, trp.y,   1, -1)}
        {cornerLabel(miterBL,    blp.x, blp.y,  -1,  1)}
        {cornerLabel(miterJunc,  jcp.x, jcp.y,   0,  1)}
        {cornerLabel(miterBR,    brp.x, brp.y,   1,  1)}

        {/* Width annotation */}
        <line x1={tlp.x} y1={PAD - 20} x2={trp.x} y2={PAD - 20} stroke="#6b7280" strokeWidth={1}
          markerStart="url(#ppArrowL)" markerEnd="url(#ppArrowR)" />
        <text x={(tlp.x + trp.x) / 2} y={PAD - 26} textAnchor="middle" fill="#6b7280" fontSize={10}>
          W: {toFraction(widthIn)}
        </text>

        {/* Left stile height */}
        <line x1={PAD - 28} y1={tlp.y} x2={PAD - 28} y2={blp.y} stroke="#6b7280" strokeWidth={1}
          markerStart="url(#ppArrowU)" markerEnd="url(#ppArrowD)" />
        <text x={PAD - 36} y={(tlp.y + blp.y) / 2} textAnchor="middle" dominantBaseline="middle"
          fill="#6b7280" fontSize={10} transform={`rotate(-90,${PAD - 36},${(tlp.y + blp.y) / 2})`}>
          {toFraction(leftHeightIn)}
        </text>

        {/* Right stile height */}
        {Math.abs(rightHeightIn - leftHeightIn) > 0.25 && (
          <>
            <line x1={PAD + Wpx + 28} y1={trp.y} x2={PAD + Wpx + 28} y2={brp.y}
              stroke="#6b7280" strokeWidth={1}
              markerStart="url(#ppArrowU)" markerEnd="url(#ppArrowD)" />
            <text x={PAD + Wpx + 36} y={(trp.y + brp.y) / 2} textAnchor="middle" dominantBaseline="middle"
              fill="#6b7280" fontSize={10} transform={`rotate(-90,${PAD + Wpx + 36},${(trp.y + brp.y) / 2})`}>
              {toFraction(rightHeightIn)}
            </text>
          </>
        )}

        {/* Legend */}
        <g transform={`translate(${W_SVG - 120}, 12)`}>
          <rect width={110} height={42} rx={4} fill="white" stroke="#e5e7eb" />
          <circle cx={12} cy={14} r={7} fill="#92400e" opacity={0.9} />
          <text x={22} y={18} fontSize={9} fill="#374151">= miter angle</text>
          <circle cx={12} cy={30} r={7} fill="#dc2626" opacity={0.9} />
          <text x={22} y={34} fontSize={9} fill="#374151">= out of range</text>
        </g>
      </svg>
      <p className="text-xs text-stone-400 text-center">
        The junction angle applies to both the landing bottom and stair bottom pieces where they meet.
        Top corners are always 45°.
      </p>
    </div>
  );
}

interface Props {
  stair: StairInputs;
  panel: PanelInputs;
}

const W_SVG = 580;
const H_SVG = 380;
const PAD = 70;

export default function PanelDiagram({ stair, panel }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);

  const angleDeg =
    stair.method === 'rise-run' ? stairAngleDeg(stair.rise, stair.run) : stair.angleDeg;
  const angleRad = angleDeg * (Math.PI / 180);

  // Trapezoid: horizontal top rail, angled bottom rail.
  // For up-right: left stile is taller (leftHeightIn > rightHeightIn).
  // For up-left:  right stile is taller.
  const leftH = panel.leftHeightIn;
  const rightH = panel.rightHeightIn;
  const maxH = Math.max(leftH, rightH);
  const W = panel.widthIn;

  // Scale to fit usable area
  const usableW = W_SVG - PAD * 2;
  const usableH = H_SVG - PAD * 2 - 30;
  const scaleX = usableW / W;
  const scaleY = usableH / maxH;
  const scale = Math.min(scaleX, scaleY, 5);

  const Wpx = W * scale;

  // SVG pixel coords — origin at top-left of diagram area.
  // Top rail is horizontal at the top. Both top corners are at the same y.
  // Bottom: left stile goes down leftH, right stile goes down rightH.
  const tlp = { x: PAD, y: PAD };
  const trp = { x: PAD + Wpx, y: PAD };
  const blp = { x: PAD, y: PAD + leftH * scale };
  const brp = { x: PAD + Wpx, y: PAD + rightH * scale };

  // Stringer reference line — passes along the bottom rail direction
  const ext = 28;
  // Bottom rail angle: for up-right, right is higher (smaller y) → angles up-right
  // direction of bottom rail in SVG: from bl (lower-left) to br (higher-right for up-right)
  const dxSign = 1; // always goes right
  const dySign = stair.direction === 'up-right' ? -1 : 1; // up-right rail goes up to the right
  const dx = dxSign * Math.cos(angleRad) * ext;
  const dy = dySign * Math.sin(angleRad) * ext;
  const strinStart = { x: blp.x - dx, y: blp.y - dy };
  const strinEnd = { x: brp.x + dx, y: brp.y + dy };

  // Corner miter angles
  const corners = frameCornerAngles(angleDeg, stair.direction);
  const miterTL = miterSawAngle(corners.topLeft);     // 45°
  const miterTR = miterSawAngle(corners.topRight);    // 45°
  const miterBL = miterSawAngle(corners.bottomLeft);  // 45° ± θ/2
  const miterBR = miterSawAngle(corners.bottomRight); // 45° ± θ/2 (may be OOR)

  function cornerLabel(miter: number, x: number, y: number, ldx: number, ldy: number) {
    const oor = miter > 47;
    return (
      <g key={`${x}-${y}`}>
        <circle cx={x} cy={y} r={14} fill={oor ? '#dc2626' : '#92400e'} opacity={0.9} />
        <text x={x} y={y + 1} textAnchor="middle" dominantBaseline="middle"
          fill="white" fontSize={9} fontWeight="bold" fontFamily="monospace">
          {miter.toFixed(0)}°
        </text>
        {oor && (
          <text x={x + ldx * 22} y={y + ldy * 22}
            textAnchor={ldx > 0 ? 'start' : ldx < 0 ? 'end' : 'middle'}
            dominantBaseline="middle" fill="#dc2626" fontSize={8} fontWeight="bold">⚠</text>
        )}
      </g>
    );
  }

  function hArrow(x1: number, x2: number, y: number, label: string) {
    return (
      <g>
        <line x1={x1} y1={y} x2={x2} y2={y} stroke="#6b7280" strokeWidth={1}
          markerEnd="url(#arrowRight)" markerStart="url(#arrowLeft)" />
        <text x={(x1 + x2) / 2} y={y - 6} textAnchor="middle" fill="#6b7280" fontSize={10}>{label}</text>
      </g>
    );
  }

  function vArrow(x: number, y1: number, y2: number, label: string, side: 'left' | 'right' = 'left') {
    const tx = side === 'left' ? x - 8 : x + 8;
    return (
      <g>
        <line x1={x} y1={y1} x2={x} y2={y2} stroke="#6b7280" strokeWidth={1}
          markerEnd="url(#arrowDown)" markerStart="url(#arrowUp)" />
        <text x={tx} y={(y1 + y2) / 2} textAnchor={side === 'left' ? 'end' : 'start'}
          dominantBaseline="middle" fill="#6b7280" fontSize={10}
          transform={`rotate(-90, ${tx}, ${(y1 + y2) / 2})`}>{label}</text>
      </g>
    );
  }

  const tw = panel.trimWidthIn * scale;
  const fmt = toFraction;

  // Inner opening (inset by trim width, approximate)
  const innerTL = { x: tlp.x + tw, y: tlp.y + tw };
  const innerTR = { x: trp.x - tw, y: trp.y + tw };
  const innerBL = { x: blp.x + tw, y: blp.y - tw };
  const innerBR = { x: brp.x - tw, y: brp.y - tw };

  return (
    <div className="space-y-2">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W_SVG} ${H_SVG}`}
        className="w-full border border-stone-200 rounded-lg bg-white"
        aria-label="Panel frame diagram"
      >
        <defs>
          <marker id="arrowRight" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6" fill="none" stroke="#6b7280" strokeWidth="1" />
          </marker>
          <marker id="arrowLeft" markerWidth="6" markerHeight="6" refX="1" refY="3" orient="auto-start-reverse">
            <path d="M0,0 L6,3 L0,6" fill="none" stroke="#6b7280" strokeWidth="1" />
          </marker>
          <marker id="arrowUp" markerWidth="6" markerHeight="6" refX="3" refY="1" orient="auto-start-reverse">
            <path d="M0,6 L3,0 L6,6" fill="none" stroke="#6b7280" strokeWidth="1" />
          </marker>
          <marker id="arrowDown" markerWidth="6" markerHeight="6" refX="3" refY="5" orient="auto">
            <path d="M0,0 L3,6 L6,0" fill="none" stroke="#6b7280" strokeWidth="1" />
          </marker>
        </defs>

        <rect x={0} y={0} width={W_SVG} height={H_SVG} fill="#f8f7f4" />

        {/* Stringer reference line (below the panel) */}
        <line x1={strinStart.x} y1={strinStart.y} x2={strinEnd.x} y2={strinEnd.y}
          stroke="#b45309" strokeWidth={2} strokeDasharray="6 3" opacity={0.7} />
        <text x={strinEnd.x + 6} y={strinEnd.y} fill="#b45309" fontSize={9} dominantBaseline="middle">
          stringer
        </text>

        {/* Stair angle arc at bottom of taller stile */}
        {(() => {
          // Angle arc at bottom-left for up-right, bottom-right for up-left
          const cx = stair.direction === 'up-right' ? blp.x : brp.x;
          const cy = stair.direction === 'up-right' ? blp.y : brp.y;
          const r = 24;
          // Arc sweeps from horizontal to the stringer direction
          const sign = stair.direction === 'up-right' ? -1 : 1;
          const endX = cx + r * Math.cos(sign * angleRad);
          const endY = cy - r * Math.sin(angleRad);
          const sweep = stair.direction === 'up-right' ? 0 : 1;
          return (
            <g>
              <path d={`M ${cx + (stair.direction === 'up-right' ? r : -r)} ${cy} A ${r} ${r} 0 0 ${sweep} ${endX} ${endY}`}
                fill="none" stroke="#b45309" strokeWidth={1.5} />
              <text x={stair.direction === 'up-right' ? cx + r + 4 : cx - r - 4} y={cy - 6}
                fill="#b45309" fontSize={9} fontWeight="bold">{angleDeg.toFixed(1)}°</text>
            </g>
          );
        })()}

        {/* Panel fill */}
        <polygon points={`${tlp.x},${tlp.y} ${trp.x},${trp.y} ${brp.x},${brp.y} ${blp.x},${blp.y}`}
          fill="#fef3c7" stroke="none" />

        {/* Inner opening */}
        <polygon points={`${innerTL.x},${innerTL.y} ${innerTR.x},${innerTR.y} ${innerBR.x},${innerBR.y} ${innerBL.x},${innerBL.y}`}
          fill="#fafaf9" stroke="none" />

        {/* Trim border */}
        <polygon points={`${tlp.x},${tlp.y} ${trp.x},${trp.y} ${brp.x},${brp.y} ${blp.x},${blp.y}`}
          fill="none" stroke="#78350f" strokeWidth={tw} strokeLinejoin="miter" />

        {/* Outer outline */}
        <polygon points={`${tlp.x},${tlp.y} ${trp.x},${trp.y} ${brp.x},${brp.y} ${blp.x},${blp.y}`}
          fill="none" stroke="#451a03" strokeWidth={1.5} />

        {/* Corner labels — top corners both 45°, bottom corners vary */}
        {cornerLabel(miterTL, tlp.x, tlp.y, -1, -1)}
        {cornerLabel(miterTR, trp.x, trp.y, 1, -1)}
        {cornerLabel(miterBL, blp.x, blp.y, -1, 1)}
        {cornerLabel(miterBR, brp.x, brp.y, 1, 1)}

        {/* Width annotation */}
        {hArrow(tlp.x, trp.x, tlp.y - 20, `W: ${fmt(W)}`)}

        {/* Left stile height */}
        {vArrow(tlp.x - 28, tlp.y, blp.y, `H: ${fmt(leftH)}`, 'left')}

        {/* Right stile height (if meaningfully different) */}
        {Math.abs(rightH - leftH) > 0.25 &&
          vArrow(trp.x + 28, trp.y, brp.y, `H: ${fmt(rightH)}`, 'right')}

        {/* Legend */}
        <g transform={`translate(${W_SVG - 120}, 12)`}>
          <rect width={110} height={42} rx={4} fill="white" stroke="#e5e7eb" />
          <circle cx={12} cy={14} r={7} fill="#92400e" opacity={0.9} />
          <text x={22} y={18} fontSize={9} fill="#374151">= miter angle</text>
          <circle cx={12} cy={30} r={7} fill="#dc2626" opacity={0.9} />
          <text x={22} y={34} fontSize={9} fill="#374151">= out of range</text>
        </g>
      </svg>
      <p className="text-xs text-stone-400 text-center">
        Numbers in circles = miter saw setting (°) · top corners are always 45°
      </p>
    </div>
  );
}
