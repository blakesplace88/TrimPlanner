import { useState } from 'react';
import { buildCutList, buildLandingCutList, buildPentagonCutList, resolvedStairAngle } from '../../lib/cutList';
import { toFraction } from '../../lib/geometry';
import { computeLayout, panelInputsFromLayout } from '../../lib/layout';
import type { StairPanelItem, LandingPanelItem, CombinedPanelItem } from '../../lib/layout';
import PanelDiagram, { PentagonPanelDiagram } from '../PanelDiagram';
import CutList from '../CutList';
import Instructions from '../Instructions';
import MiterTips from '../MiterTips';
import type { StairInputs, WallInputs, ProfileInputs, CutPiece } from '../../types';

interface Props {
  stair: StairInputs;
  wall: WallInputs;
  profile: ProfileInputs;
  onBack: () => void;
  onReset: () => void;
}

type Section = 'diagram' | 'cuts' | 'instructions' | 'tips';

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'diagram',      label: 'Diagrams' },
  { id: 'cuts',         label: 'Cut List' },
  { id: 'instructions', label: 'Instructions' },
  { id: 'tips',         label: 'Saw Tips' },
];

// ── Mini panel SVG card ─────────────────────────────────────────────────────
function StairPanelCard({ p, idx, total, direction, isSelected, onClick }: {
  p: StairPanelItem;
  idx: number;
  total: number;
  direction: 'up-right' | 'up-left';
  isSelected?: boolean;
  onClick?: () => void;
}) {
  const { widthIn, leftHeightIn, rightHeightIn } = p;
  const maxH = Math.max(leftHeightIn, rightHeightIn);

  // Mini SVG dimensions
  const VW = 180;
  const VH = 160;
  const PL = 36, PR = 36, PT = 16, PB = 28;

  const usableW = VW - PL - PR;
  const usableH = VH - PT - PB;
  const scaleX = usableW / widthIn;
  const scaleY = usableH / maxH;
  const sc = Math.min(scaleX, scaleY, 4);

  const Wpx = widthIn * sc;
  const tlp = { x: PL, y: PT };
  const trp = { x: PL + Wpx, y: PT };
  const blp = { x: PL, y: PT + leftHeightIn * sc };
  const brp = { x: PL + Wpx, y: PT + rightHeightIn * sc };

  // Corner miter angles: top = 45°, bottom depends on direction
  // For up-right: BL is obtuse (>90°), BR is acute (<90°)
  // We just show 45° for top corners for clarity
  const isFirst = idx === 0;
  const posLabel = direction === 'up-right'
    ? (isFirst ? '(tallest — nearest low stair end)' : idx === total - 1 ? '(shortest — nearest high stair end)' : '')
    : (isFirst ? '(shortest — nearest high stair end)' : idx === total - 1 ? '(tallest — nearest low stair end)' : '');

  return (
    <div
      onClick={onClick}
      className={[
        'rounded-lg bg-white overflow-hidden transition-all',
        onClick ? 'cursor-pointer' : '',
        isSelected
          ? 'border-2 border-amber-600 ring-2 ring-amber-200 shadow-md'
          : 'border border-amber-200 hover:border-amber-400',
      ].join(' ')}
    >
      <div className={['px-3 py-1.5 flex items-center justify-between', isSelected ? 'bg-amber-100' : 'bg-amber-50'].join(' ')}>
        <span className="text-xs font-bold text-amber-900">Panel {idx + 1}</span>
        {isSelected && <span className="text-xs text-amber-700 font-medium">selected ↓</span>}
        {!isSelected && posLabel && <span className="text-xs text-amber-700 hidden sm:block">{posLabel}</span>}
      </div>
      <svg viewBox={`0 0 ${VW} ${VH}`} className="w-full">
        {/* Fill */}
        <polygon
          points={`${tlp.x},${tlp.y} ${trp.x},${trp.y} ${brp.x},${brp.y} ${blp.x},${blp.y}`}
          fill="#fef3c7" stroke="#78350f" strokeWidth="1.5"
        />

        {/* Width arrow + label */}
        <line x1={PL} y1={VH - 8} x2={PL + Wpx} y2={VH - 8}
          stroke="#6b7280" strokeWidth="1"
          markerStart="url(#pcArrowL)" markerEnd="url(#pcArrowR)" />
        <text x={PL + Wpx / 2} y={VH - 1} textAnchor="middle" fill="#6b7280" fontSize={9} fontWeight="600">
          {toFraction(widthIn)}
        </text>

        {/* Left stile height */}
        <line x1={PL - 8} y1={tlp.y} x2={PL - 8} y2={blp.y}
          stroke="#6b7280" strokeWidth="1"
          markerStart="url(#pcArrowU)" markerEnd="url(#pcArrowD)" />
        <text
          x={PL - 14} y={(tlp.y + blp.y) / 2}
          textAnchor="middle" dominantBaseline="middle"
          fill="#6b7280" fontSize={9}
          transform={`rotate(-90,${PL - 14},${(tlp.y + blp.y) / 2})`}
        >
          {toFraction(leftHeightIn)}
        </text>

        {/* Right stile height (only if meaningfully different) */}
        {Math.abs(rightHeightIn - leftHeightIn) > 0.25 && (
          <>
            <line x1={PL + Wpx + 8} y1={trp.y} x2={PL + Wpx + 8} y2={brp.y}
              stroke="#6b7280" strokeWidth="1"
              markerStart="url(#pcArrowU)" markerEnd="url(#pcArrowD)" />
            <text
              x={PL + Wpx + 22} y={(trp.y + brp.y) / 2}
              textAnchor="middle" dominantBaseline="middle"
              fill="#6b7280" fontSize={9}
              transform={`rotate(-90,${PL + Wpx + 22},${(trp.y + brp.y) / 2})`}
            >
              {toFraction(rightHeightIn)}
            </text>
          </>
        )}

        <defs>
          <marker id="pcArrowR" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
            <path d="M0,0.5 L4,2.5 L0,4.5" fill="none" stroke="#6b7280" strokeWidth="1" />
          </marker>
          <marker id="pcArrowL" markerWidth="5" markerHeight="5" refX="1" refY="2.5" orient="auto-start-reverse">
            <path d="M0,0.5 L4,2.5 L0,4.5" fill="none" stroke="#6b7280" strokeWidth="1" />
          </marker>
          <marker id="pcArrowU" markerWidth="5" markerHeight="5" refX="2.5" refY="1" orient="auto-start-reverse">
            <path d="M0.5,4 L2.5,0 L4.5,4" fill="none" stroke="#6b7280" strokeWidth="1" />
          </marker>
          <marker id="pcArrowD" markerWidth="5" markerHeight="5" refX="2.5" refY="4" orient="auto">
            <path d="M0.5,0 L2.5,4 L4.5,0" fill="none" stroke="#6b7280" strokeWidth="1" />
          </marker>
        </defs>
      </svg>
    </div>
  );
}

function LandingPanelCard({ p }: { p: LandingPanelItem }) {
  const VW = 180, VH = 160;
  const PL = 36, PR = 20, PT = 16, PB = 28;
  const usableW = VW - PL - PR;
  const usableH = VH - PT - PB;
  const sc = Math.min(usableW / p.widthIn, usableH / p.heightIn, 4);
  const Wpx = p.widthIn * sc;
  const Hpx = p.heightIn * sc;

  return (
    <div className="border border-blue-200 rounded-lg bg-white overflow-hidden">
      <div className="bg-blue-50 px-3 py-1.5">
        <span className="text-xs font-bold text-blue-900">Landing panel</span>
        <span className="text-xs text-blue-600 ml-2">all corners 90° · all cuts 45°</span>
      </div>
      <svg viewBox={`0 0 ${VW} ${VH}`} className="w-full">
        <rect x={PL} y={PT} width={Wpx} height={Hpx}
          fill="#e8f4f8" stroke="#1e6a8e" strokeWidth="1.5" />

        {/* Width */}
        <line x1={PL} y1={PT + Hpx + 10} x2={PL + Wpx} y2={PT + Hpx + 10}
          stroke="#6b7280" strokeWidth="1"
          markerStart="url(#pcArrowL)" markerEnd="url(#pcArrowR)" />
        <text x={PL + Wpx / 2} y={PT + Hpx + 20} textAnchor="middle" fill="#6b7280" fontSize={9} fontWeight="600">
          {toFraction(p.widthIn)}
        </text>

        {/* Height */}
        <line x1={PL - 8} y1={PT} x2={PL - 8} y2={PT + Hpx}
          stroke="#6b7280" strokeWidth="1"
          markerStart="url(#pcArrowU)" markerEnd="url(#pcArrowD)" />
        <text
          x={PL - 20} y={PT + Hpx / 2}
          textAnchor="middle" dominantBaseline="middle"
          fill="#6b7280" fontSize={9}
          transform={`rotate(-90,${PL - 20},${PT + Hpx / 2})`}
        >
          {toFraction(p.heightIn)}
        </text>
      </svg>
    </div>
  );
}

function CombinedPanelCard({ p, idx, direction, isSelected, onClick }: {
  p: CombinedPanelItem;
  idx: number;
  direction: 'up-right' | 'up-left';
  isSelected?: boolean;
  onClick?: () => void;
}) {
  const VW = 200, VH = 160;
  const PL = 36, PR = 36, PT = 16, PB = 28;
  const usableW = VW - PL - PR;
  const usableH = VH - PT - PB;

  const maxH = Math.max(p.leftHeightIn, p.rightHeightIn, 1);
  const sc = Math.min(usableW / p.widthIn, usableH / maxH, 4);
  const Wpx = p.widthIn * sc;

  const tlp = { x: PL, y: PT };
  const trp = { x: PL + Wpx, y: PT };
  const blp = { x: PL, y: PT + p.leftHeightIn * sc };
  const brp = { x: PL + Wpx, y: PT + p.rightHeightIn * sc };

  let polyPoints: string;
  let fillColor: string;

  if (p.type === 'rectangle') {
    polyPoints = `${tlp.x},${tlp.y} ${trp.x},${trp.y} ${brp.x},${brp.y} ${blp.x},${blp.y}`;
    fillColor = '#d1e8f0';
  } else if (p.type === 'trapezoid') {
    polyPoints = `${tlp.x},${tlp.y} ${trp.x},${trp.y} ${brp.x},${brp.y} ${blp.x},${blp.y}`;
    fillColor = '#fde68a';
  } else {
    // pentagon — junction is at junctionOffsetIn from panel left
    const juncXpx = PL + p.junctionOffsetIn * sc;
    // For up-right: landing left, stair right → BL and JC at same y (leftH, flat floor); BR at rightH (stringer)
    // For up-left:  stair left, landing right → BL at leftH (stringer); JC and BR at same y (rightH, flat floor)
    const jcp = direction === 'up-right'
      ? { x: juncXpx, y: PT + p.leftHeightIn * sc }
      : { x: juncXpx, y: PT + p.rightHeightIn * sc };
    polyPoints = `${tlp.x},${tlp.y} ${trp.x},${trp.y} ${brp.x},${brp.y} ${jcp.x},${jcp.y} ${blp.x},${blp.y}`;
    fillColor = '#e8f0d0';
  }

  const typeLabel = p.type === 'pentagon' ? '5-piece (pentagon)' : p.type === 'rectangle' ? 'rectangular' : 'trapezoid';

  return (
    <div
      onClick={onClick}
      className={[
        'rounded-lg bg-white overflow-hidden transition-all',
        onClick ? 'cursor-pointer' : '',
        isSelected
          ? 'border-2 border-amber-600 ring-2 ring-amber-200 shadow-md'
          : 'border border-stone-200 hover:border-amber-400',
      ].join(' ')}
    >
      <div className={['px-3 py-1.5 flex items-center justify-between', isSelected ? 'bg-amber-100' : 'bg-stone-50'].join(' ')}>
        <span className="text-xs font-bold text-stone-800">Panel {String.fromCharCode(65 + idx)}</span>
        <span className="text-xs text-stone-500">{typeLabel}</span>
        {isSelected && <span className="text-xs text-amber-700 font-medium">selected ↓</span>}
      </div>
      <svg viewBox={`0 0 ${VW} ${VH}`} className="w-full">
        <polygon points={polyPoints} fill={fillColor} stroke="#451a03" strokeWidth="1.5" />

        {/* Width arrow */}
        <line x1={PL} y1={VH - 8} x2={PL + Wpx} y2={VH - 8}
          stroke="#6b7280" strokeWidth="1"
          markerStart="url(#pcArrowL)" markerEnd="url(#pcArrowR)" />
        <text x={PL + Wpx / 2} y={VH - 1} textAnchor="middle" fill="#6b7280" fontSize={9} fontWeight="600">
          {toFraction(p.widthIn)}
        </text>

        {/* Left height */}
        <line x1={PL - 8} y1={tlp.y} x2={PL - 8} y2={blp.y}
          stroke="#6b7280" strokeWidth="1"
          markerStart="url(#pcArrowU)" markerEnd="url(#pcArrowD)" />
        <text x={PL - 20} y={(tlp.y + blp.y) / 2}
          textAnchor="middle" dominantBaseline="middle" fill="#6b7280" fontSize={9}
          transform={`rotate(-90,${PL - 20},${(tlp.y + blp.y) / 2})`}>
          {toFraction(p.leftHeightIn)}
        </text>

        {/* Right height (when different) */}
        {Math.abs(p.rightHeightIn - p.leftHeightIn) > 0.25 && (
          <>
            <line x1={PL + Wpx + 8} y1={trp.y} x2={PL + Wpx + 8} y2={brp.y}
              stroke="#6b7280" strokeWidth="1"
              markerStart="url(#pcArrowU)" markerEnd="url(#pcArrowD)" />
            <text x={PL + Wpx + 22} y={(trp.y + brp.y) / 2}
              textAnchor="middle" dominantBaseline="middle" fill="#6b7280" fontSize={9}
              transform={`rotate(-90,${PL + Wpx + 22},${(trp.y + brp.y) / 2})`}>
              {toFraction(p.rightHeightIn)}
            </text>
          </>
        )}
      </svg>
    </div>
  );
}

// ── Main component ──────────────────────────────────────────────────────────
export default function StepResults({ stair, wall, profile, onBack, onReset }: Props) {
  const [activeSection, setActiveSection] = useState<Section>('diagram');
  const [selectedPanel, setSelectedPanel] = useState<{ section: 'lower' | 'upper' | 'combined'; idx: number }>({ section: 'lower', idx: 0 });

  const hasCombined = wall.wallType === 'stair-landing-stair' && wall.combineUpperAndLanding;

  const angleDeg = resolvedStairAngle(stair);
  const layout   = computeLayout(wall, angleDeg, stair.direction);
  const panel    = panelInputsFromLayout(layout, wall.trimWidthIn);

  const hasStair      = wall.wallType === 'stair' || wall.wallType === 'landing-plus-stair' || wall.wallType === 'stair-landing-stair';
  const hasLanding    = wall.wallType === 'landing' || wall.wallType === 'landing-plus-stair' || wall.wallType === 'stair-landing-stair';
  const hasUpperStair = wall.wallType === 'stair-landing-stair';

  const makePanelCuts = (panels: typeof layout.stairPanels) =>
    panels.map(p => ({
      panel: p,
      pieces: buildCutList(stair, {
        widthIn: p.widthIn, leftHeightIn: p.leftHeightIn,
        rightHeightIn: p.rightHeightIn, trimWidthIn: wall.trimWidthIn,
      }, profile),
    }));

  // Per-panel cut lists for lower stair section
  const stairPanelCuts = layout.valid && hasStair ? makePanelCuts(layout.stairPanels) : [];
  // Per-panel cut lists for upper stair section
  const upperPanelCuts = layout.valid && hasUpperStair ? makePanelCuts(layout.upperStairPanels) : [];

  // Landing panels (all identical, only when NOT in combine mode)
  const landingPieces: CutPiece[] = layout.valid && hasLanding && !hasCombined && layout.landingPanels.length > 0
    ? buildLandingCutList({ widthIn: layout.landingPanelWidthIn, heightIn: layout.landingPanelHeightIn }, profile)
    : [];

  // Combined panels (landing + upper stair merged)
  const combinedPanelCuts = layout.valid && hasCombined
    ? layout.combinedPanels.map(p => ({
        panel: p,
        pieces: p.type === 'pentagon'
          ? buildPentagonCutList(p, angleDeg, stair.direction, profile)
          : p.type === 'rectangle'
          ? buildLandingCutList({ widthIn: p.widthIn, heightIn: p.leftHeightIn }, profile)
          : buildCutList(stair, { widthIn: p.widthIn, leftHeightIn: p.leftHeightIn, rightHeightIn: p.rightHeightIn, trimWidthIn: wall.trimWidthIn }, profile),
      }))
    : [];

  // First stair panel as representative for Instructions / MiterTips
  const representativePieces = layout.valid && hasStair
    ? buildCutList(stair, panel, profile)
    : [];

  const allPieces = [
    ...stairPanelCuts.flatMap(x => x.pieces),
    ...landingPieces,
    ...(hasCombined ? combinedPanelCuts.flatMap(x => x.pieces) : upperPanelCuts.flatMap(x => x.pieces)),
  ];
  const hasOutOfRange  = allPieces.some(p => p.leftCut.outOfRange || p.rightCut.outOfRange);
  const outOfRangeCount = allPieces.flatMap(p => [p.leftCut, p.rightCut]).filter(c => c.outOfRange).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-xl font-bold text-stone-800">Results</h2>
          <p className="text-stone-500 text-sm mt-1">
            {hasStair && <>Stair angle: <strong>{angleDeg.toFixed(1)}°</strong> · </>}
            {layout.valid ? (
              <>
                {hasStair && (
                  <>{layout.stairPanels.length} {hasUpperStair ? 'lower ' : ''}stair panel{layout.stairPanels.length !== 1 ? 's' : ''} · {toFraction(layout.panelWidthIn)} wide</>
                )}
                {hasLanding && !hasCombined && ' · '}
                {hasLanding && !hasCombined && (
                  <>{layout.landingPanels.length} landing panel{layout.landingPanels.length !== 1 ? 's' : ''} · {toFraction(layout.landingPanelWidthIn)} × {toFraction(layout.landingPanelHeightIn)}</>
                )}
                {hasUpperStair && !hasCombined && layout.upperStairPanels.length > 0 && (
                  <> · {layout.upperStairPanels.length} upper stair panel{layout.upperStairPanels.length !== 1 ? 's' : ''} · {toFraction(layout.upperPanelWidthIn)} wide</>
                )}
                {hasCombined && layout.combinedPanels.length > 0 && (
                  <> · {layout.combinedPanels.length} combined panel{layout.combinedPanels.length !== 1 ? 's' : ''} · {toFraction(layout.combinedPanelWidthIn)} wide</>
                )}
              </>
            ) : (
              <span className="text-red-600">Layout invalid — go back to Step 2</span>
            )}
            {hasOutOfRange && (
              <span className="ml-2 text-red-600 font-medium">
                · ⚠ {outOfRangeCount} cut{outOfRangeCount !== 1 ? 's' : ''} exceed saw range
              </span>
            )}
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="text-sm border border-stone-300 text-stone-600 px-3 py-1.5 rounded-lg hover:bg-stone-100 transition-colors"
        >
          🖨 Print
        </button>
      </div>

      {/* Section tabs */}
      <div className="flex border-b border-stone-200">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            onClick={() => setActiveSection(s.id)}
            className={[
              'px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors',
              activeSection === s.id
                ? 'border-amber-700 text-amber-700'
                : 'border-transparent text-stone-500 hover:text-stone-700',
            ].join(' ')}
          >
            {s.label}
            {s.id === 'tips' && hasOutOfRange && <span className="ml-1 text-red-500">⚠</span>}
          </button>
        ))}
      </div>

      {/* ── Diagrams tab ── */}
      {activeSection === 'diagram' && !layout.valid && (
        <div className="text-center py-8 text-red-500">
          <p>Layout is invalid — go back to Step 2 and adjust the inputs.</p>
          <p className="text-sm text-stone-400 mt-1">{layout.errorReason}</p>
        </div>
      )}

      {activeSection === 'diagram' && layout.valid && (
        <div className="space-y-6">

          {/* ── Lower stair panels grid ── */}
          {hasStair && layout.stairPanels.length > 0 && (
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">
                  {hasUpperStair ? 'Lower stair panels' : 'Stair panel shapes & dimensions'}
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  All panels share the same width and cut angles. Stile heights decrease as you go up the stairs.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {layout.stairPanels.map((p, i) => (
                  <StairPanelCard
                    key={i} p={p} idx={i} total={layout.stairPanels.length} direction={stair.direction}
                    isSelected={selectedPanel.section === 'lower' && selectedPanel.idx === i}
                    onClick={() => setSelectedPanel({ section: 'lower', idx: i })}
                  />
                ))}
              </div>
              <div className="text-xs text-stone-400 bg-stone-50 rounded px-3 py-2 space-y-0.5">
                <p>Width shown is the outer frame dimension (long-point to long-point).</p>
                <p>Left / right heights are the stile lengths measured plumb (vertically).</p>
                <p>Top rail is horizontal (45° on both ends). Bottom rail angles follow the stringer.</p>
              </div>
            </div>
          )}

          {/* ── Landing panels grid (when not combined) ── */}
          {hasLanding && !hasCombined && layout.landingPanels.length > 0 && (
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">
                  Landing panel shapes &amp; dimensions
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  All {layout.landingPanels.length} landing panel{layout.landingPanels.length !== 1 ? 's' : ''} are identical — rectangular with all 45° cuts.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {layout.landingPanels.map((p, i) => (
                  <LandingPanelCard key={i} p={p} />
                ))}
              </div>
            </div>
          )}

          {/* ── Upper stair panels grid (when not combined) ── */}
          {hasUpperStair && !hasCombined && layout.upperStairPanels.length > 0 && (
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">Upper stair panels</h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  Panels above the landing — same stair angle, decreasing heights going up.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {layout.upperStairPanels.map((p, i) => (
                  <StairPanelCard
                    key={i} p={p} idx={i} total={layout.upperStairPanels.length} direction={stair.direction}
                    isSelected={selectedPanel.section === 'upper' && selectedPanel.idx === i}
                    onClick={() => setSelectedPanel({ section: 'upper', idx: i })}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ── Combined panels grid ── */}
          {hasCombined && layout.combinedPanels.length > 0 && (
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">
                  Combined landing + upper stair panels
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  Panels span both the flat landing and angled stair section. Panels at the junction have 5 sides. Click a panel to see its corner angles below.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {layout.combinedPanels.map((p, i) => (
                  <CombinedPanelCard
                    key={i} p={p} idx={i} direction={stair.direction}
                    isSelected={selectedPanel.section === 'combined' && selectedPanel.idx === i}
                    onClick={() => setSelectedPanel({ section: 'combined', idx: i })}
                  />
                ))}
              </div>
              <div className="text-xs text-stone-400 bg-stone-50 rounded px-3 py-2 space-y-0.5">
                <p>Pentagon panels have 5 pieces: top rail, two stiles, a horizontal landing bottom, and an angled stair bottom.</p>
                <p>The junction corner cuts at θ/2 (both pieces). The stair-side stile bottom cuts at 45° + θ/2 — check if this exceeds your saw's range.</p>
              </div>
            </div>
          )}

          {/* ── Miter angle reference — updates when you click a panel above ── */}
          {layout.valid && (() => {
            if (selectedPanel.section === 'combined') {
              const src = layout.combinedPanels[selectedPanel.idx];
              if (!src) return null;
              const letter = String.fromCharCode(65 + selectedPanel.idx);

              if (src.type === 'rectangle') return (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">
                    Corner angles — Panel {letter} (rectangular)
                  </h3>
                  <p className="text-xs text-stone-400">All corners 90° — all cuts at 45°. No special saw setup needed.</p>
                </div>
              );

              if (src.type === 'pentagon') {
                return (
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">
                      Corner angles — Panel {letter} (5-piece pentagon)
                    </h3>
                    <PentagonPanelDiagram
                      angleDeg={angleDeg}
                      direction={stair.direction}
                      widthIn={src.widthIn}
                      leftHeightIn={src.leftHeightIn}
                      rightHeightIn={src.rightHeightIn}
                      junctionOffsetIn={src.junctionOffsetIn}
                      trimWidthIn={wall.trimWidthIn}
                    />
                  </div>
                );
              }

              // trapezoid combined panel
              const selectedPanelInputs = { widthIn: src.widthIn, leftHeightIn: src.leftHeightIn, rightHeightIn: src.rightHeightIn, trimWidthIn: wall.trimWidthIn };
              return (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">
                    Corner angles — Panel {letter} (trapezoid)
                  </h3>
                  <PanelDiagram stair={stair} panel={selectedPanelInputs} />
                </div>
              );
            }

            if (!hasStair) return null;
            const src = selectedPanel.section === 'lower'
              ? layout.stairPanels[selectedPanel.idx]
              : layout.upperStairPanels[selectedPanel.idx];
            if (!src) return null;
            const selectedPanelInputs = {
              widthIn: src.widthIn,
              leftHeightIn: src.leftHeightIn,
              rightHeightIn: src.rightHeightIn,
              trimWidthIn: wall.trimWidthIn,
            };
            const label = selectedPanel.section === 'lower'
              ? `${hasUpperStair ? 'Lower ' : ''}Stair Panel ${selectedPanel.idx + 1} of ${layout.stairPanels.length}`
              : `Upper Stair Panel ${selectedPanel.idx + 1} of ${layout.upperStairPanels.length}`;
            return (
              <div className="space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">
                      Corner angles — {label}
                    </h3>
                    <p className="text-xs text-stone-400 mt-0.5">
                      Miter angles are the same for all stair panels. Click a panel above to see its proportions here.
                    </p>
                  </div>
                </div>
                <PanelDiagram stair={stair} panel={selectedPanelInputs} />
              </div>
            );
          })()}
        </div>
      )}

      {/* ── Cut List tab ── */}
      {activeSection === 'cuts' && (
        <div className="space-y-5">
          {hasOutOfRange && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
              <strong>⚠ One or more cuts exceed the standard 47° miter saw limit.</strong>{' '}
              See the Saw Tips tab for workarounds.
            </div>
          )}

          {hasStair && stairPanelCuts.map(({ panel: p, pieces }, i) => (
            <div key={i} className="space-y-2">
              <div className="flex items-baseline gap-2 flex-wrap">
                <h3 className="text-sm font-semibold text-stone-700">
                  {hasUpperStair ? 'Lower ' : ''}Stair Panel {i + 1}
                  {stairPanelCuts.length > 1 && ` of ${stairPanelCuts.length}`}
                </h3>
                <span className="text-xs text-stone-400">
                  {toFraction(p.widthIn)} wide · left stile {toFraction(p.leftHeightIn)} · right stile {toFraction(p.rightHeightIn)}
                </span>
              </div>
              <CutList pieces={pieces} showWarning={false} />
            </div>
          ))}

          {hasLanding && !hasCombined && landingPieces.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-baseline gap-2 flex-wrap">
                <h3 className="text-sm font-semibold text-stone-700">Landing Panels</h3>
                <span className="text-xs text-stone-400">
                  × {layout.landingPanels.length} identical · {toFraction(layout.landingPanelWidthIn)} wide · {toFraction(layout.landingPanelHeightIn)} tall · all cuts 45°
                </span>
              </div>
              <CutList pieces={landingPieces} showWarning={false} />
            </div>
          )}

          {hasUpperStair && !hasCombined && upperPanelCuts.map(({ panel: p, pieces }, i) => (
            <div key={i} className="space-y-2">
              <div className="flex items-baseline gap-2 flex-wrap">
                <h3 className="text-sm font-semibold text-stone-700">
                  Upper Stair Panel {i + 1}
                  {upperPanelCuts.length > 1 && ` of ${upperPanelCuts.length}`}
                </h3>
                <span className="text-xs text-stone-400">
                  {toFraction(p.widthIn)} wide · left stile {toFraction(p.leftHeightIn)} · right stile {toFraction(p.rightHeightIn)}
                </span>
              </div>
              <CutList pieces={pieces} showWarning={false} />
            </div>
          ))}

          {hasCombined && combinedPanelCuts.map(({ panel: p, pieces }, i) => (
            <div key={i} className="space-y-2">
              <div className="flex items-baseline gap-2 flex-wrap">
                <h3 className="text-sm font-semibold text-stone-700">
                  Panel {String.fromCharCode(65 + i)} ({p.type})
                </h3>
                <span className="text-xs text-stone-400">
                  {toFraction(p.widthIn)} wide · left stile {toFraction(p.leftHeightIn)} · right stile {toFraction(p.rightHeightIn)}
                  {p.type === 'pentagon' && ` · junction at ${toFraction(p.junctionOffsetIn)} from left`}
                </span>
              </div>
              <CutList pieces={pieces} showWarning={false} />
            </div>
          ))}

          {!layout.valid && (
            <div className="text-center py-6 text-stone-400 text-sm">
              Layout is invalid — go back to Step 2.
            </div>
          )}
        </div>
      )}

      {activeSection === 'instructions' && (
        <Instructions pieces={representativePieces} stairAngleDeg={angleDeg} />
      )}

      {activeSection === 'tips' && (
        hasOutOfRange ? (
          <MiterTips pieces={representativePieces} profile={profile} />
        ) : (
          <div className="text-center py-8 text-stone-400">
            <div className="text-3xl mb-2">✓</div>
            <p className="text-sm">All cuts are within standard miter saw range (≤ 47°).</p>
            <p className="text-sm">No special techniques needed!</p>
          </div>
        )
      )}

      <div className="flex justify-between pt-2 border-t border-stone-100">
        <button onClick={onBack}
          className="border border-stone-300 text-stone-600 px-5 py-2.5 rounded-lg font-medium hover:bg-stone-100 transition-colors">
          ← Back
        </button>
        <button onClick={onReset}
          className="border border-amber-300 text-amber-700 px-5 py-2.5 rounded-lg font-medium hover:bg-amber-50 transition-colors">
          Start over
        </button>
      </div>
    </div>
  );
}
