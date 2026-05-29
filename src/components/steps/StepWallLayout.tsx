import { stairAngleDeg, toFraction } from '../../lib/geometry';
import { computeLayout, recommendedPanelCount, designFeedback } from '../../lib/layout';
import type { StairInputs, WallInputs, WallType } from '../../types';
import InchInput from '../InchInput';
import WallLayoutDiagram from '../WallLayoutDiagram';

interface Props {
  stair: StairInputs;
  value: WallInputs;
  onChange: (v: WallInputs) => void;
  onBack: () => void;
  onNext: () => void;
}

const WALL_TYPES: { id: WallType; label: string; desc: string }[] = [
  { id: 'stair',              label: 'Stair only',         desc: 'Single diagonal wall following the stringer' },
  { id: 'landing',            label: 'Landing only',       desc: 'Flat rectangular wall section at a landing' },
  { id: 'landing-plus-stair', label: 'Landing + Stair',    desc: 'Flat landing wall joined to a stair wall (landing at top)' },
  { id: 'stair-landing-stair', label: 'Stair + Landing + Stair', desc: 'Landing midway through stairs — diagonal wall, flat landing, diagonal wall' },
];

export default function StepWallLayout({ stair, value, onChange, onBack, onNext }: Props) {
  const angleDeg =
    stair.method === 'rise-run' ? stairAngleDeg(stair.rise, stair.run) : stair.angleDeg;

  const layout = computeLayout(value, angleDeg, stair.direction);
  const rec = recommendedPanelCount(value.wallWidthIn);
  const feedback = designFeedback(value, layout, angleDeg);

  const hasStair      = value.wallType === 'stair' || value.wallType === 'landing-plus-stair' || value.wallType === 'stair-landing-stair';
  const hasLanding    = value.wallType === 'landing' || value.wallType === 'landing-plus-stair' || value.wallType === 'stair-landing-stair';
  const hasUpperStair = value.wallType === 'stair-landing-stair';

  const isValid =
    layout.valid &&
    value.trimWidthIn > 0 &&
    (!hasStair      || (value.wallWidthIn > 0 && value.wallHeightAtTallEndIn > 0)) &&
    (!hasLanding    || (value.landingWidthIn > 0 && value.landingHeightIn > 0)) &&
    (!hasUpperStair || (value.upperStairWidthIn > 0 && value.upperStairHeightIn > 0));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-stone-800">Step 2: Wall Layout</h2>
        <p className="text-stone-500 text-sm mt-1">
          Define your wall configuration and panel arrangement. The diagram updates live.
        </p>
      </div>

      <div className="lg:grid lg:grid-cols-[380px_1fr] lg:gap-6 space-y-6 lg:space-y-0">
        {/* ── Left column: form ── */}
        <div className="space-y-5">

          {/* Wall configuration selector */}
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">Wall configuration</h3>
            <div className="grid grid-cols-1 gap-2">
              {WALL_TYPES.map(({ id, label, desc }) => (
                <button
                  key={id}
                  onClick={() => onChange({ ...value, wallType: id })}
                  className={[
                    'flex items-start gap-3 p-3 rounded-lg border text-left transition-colors',
                    value.wallType === id
                      ? 'bg-amber-700 text-white border-amber-700'
                      : 'border-stone-200 text-stone-700 hover:bg-stone-50',
                  ].join(' ')}
                >
                  <span className={[
                    'mt-0.5 w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center',
                    value.wallType === id ? 'border-white' : 'border-stone-400',
                  ].join(' ')}>
                    {value.wallType === id && <span className="w-2 h-2 rounded-full bg-white block" />}
                  </span>
                  <div>
                    <div className="text-sm font-semibold">{label}</div>
                    <div className={`text-xs mt-0.5 ${value.wallType === id ? 'text-amber-200' : 'text-stone-400'}`}>
                      {desc}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Stair section inputs */}
          {hasStair && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">
                {hasUpperStair ? 'Lower stair section' : hasLanding ? 'Stair section' : 'Wall measurements'}
              </h3>
              <InchInput
                label="Stair wall width"
                hint="Horizontal span of the stair wall (along the stringer)"
                value={value.wallWidthIn}
                onChange={(wallWidthIn) => onChange({ ...value, wallWidthIn })}
              />
              <InchInput
                label="Height above stringer (tall end)"
                hint="Vertical distance from stringer to wall top at the tallest end"
                value={value.wallHeightAtTallEndIn}
                onChange={(wallHeightAtTallEndIn) => onChange({ ...value, wallHeightAtTallEndIn })}
              />

              {/* Panel count */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-stone-600">Stair panels</span>
                  <span className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-medium">
                    Recommended: {rec}
                  </span>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <button
                      key={n}
                      onClick={() => onChange({ ...value, panelCount: n })}
                      className={[
                        'w-10 h-10 rounded-lg text-sm font-medium border transition-colors',
                        value.panelCount === n
                          ? 'bg-amber-700 text-white border-amber-700'
                          : n === rec
                          ? 'border-amber-400 text-amber-700 hover:bg-amber-50'
                          : 'border-stone-300 text-stone-600 hover:bg-stone-100',
                      ].join(' ')}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                {feedback.panelCountNote && (
                  <p className="text-xs text-stone-400">{feedback.panelCountNote}</p>
                )}
              </div>
            </section>
          )}

          {/* Upper stair section inputs (stair-landing-stair only) */}
          {hasUpperStair && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">Upper stair section</h3>
              <InchInput
                label="Upper stair wall width"
                hint="Horizontal span of the stair wall above the landing"
                value={value.upperStairWidthIn}
                onChange={(upperStairWidthIn) => onChange({ ...value, upperStairWidthIn })}
              />
              <InchInput
                label="Height above stringer (tall end)"
                hint="Wall height above the upper stringer at the point where it meets the landing"
                value={value.upperStairHeightIn}
                onChange={(upperStairHeightIn) => onChange({ ...value, upperStairHeightIn })}
              />
              <div className="space-y-2">
                <span className="text-sm font-medium text-stone-600">Upper stair panels</span>
                <div className="flex gap-2 flex-wrap">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <button
                      key={n}
                      onClick={() => onChange({ ...value, upperStairPanelCount: n })}
                      className={[
                        'w-10 h-10 rounded-lg text-sm font-medium border transition-colors',
                        value.upperStairPanelCount === n
                          ? 'bg-amber-700 text-white border-amber-700'
                          : 'border-stone-300 text-stone-600 hover:bg-stone-100',
                      ].join(' ')}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Combine toggle (stair-landing-stair only) */}
          {hasUpperStair && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">Combined layout</h3>
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={value.combineUpperAndLanding}
                  onChange={(e) => onChange({ ...value, combineUpperAndLanding: e.target.checked })}
                  className="mt-0.5 accent-amber-700"
                />
                <div>
                  <div className="text-sm font-medium text-stone-700">Combine landing + upper stair</div>
                  <div className="text-xs text-stone-400 mt-0.5">
                    Lay panels evenly across both sections as one continuous space. Panels at the junction will have 5 sides (pentagon).
                  </div>
                </div>
              </label>
              {value.combineUpperAndLanding && (
                <div className="space-y-2 pl-6">
                  <span className="text-sm font-medium text-stone-600">Combined panel count</span>
                  <div className="flex gap-2 flex-wrap">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                      <button
                        key={n}
                        onClick={() => onChange({ ...value, combinedPanelCount: n })}
                        className={[
                          'w-10 h-10 rounded-lg text-sm font-medium border transition-colors',
                          value.combinedPanelCount === n
                            ? 'bg-amber-700 text-white border-amber-700'
                            : 'border-stone-300 text-stone-600 hover:bg-stone-100',
                        ].join(' ')}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Landing section inputs */}
          {hasLanding && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">
                {hasStair ? 'Landing section' : 'Wall measurements'}
              </h3>
              <InchInput
                label="Landing wall width"
                hint="Horizontal span of the flat landing wall section"
                value={value.landingWidthIn}
                onChange={(landingWidthIn) => onChange({ ...value, landingWidthIn })}
              />
              <InchInput
                label="Landing wall height"
                hint="Full height of the flat landing wall (floor to top)"
                value={value.landingHeightIn}
                onChange={(landingHeightIn) => onChange({ ...value, landingHeightIn })}
              />
              <div className="space-y-2">
                <span className="text-sm font-medium text-stone-600">Landing panels</span>
                <div className="flex gap-2 flex-wrap">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      onClick={() => onChange({ ...value, landingPanelCount: n })}
                      className={[
                        'w-10 h-10 rounded-lg text-sm font-medium border transition-colors',
                        value.landingPanelCount === n
                          ? 'bg-amber-700 text-white border-amber-700'
                          : 'border-stone-300 text-stone-600 hover:bg-stone-100',
                      ].join(' ')}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Spacing gaps */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">Spacing</h3>
            <div className="grid grid-cols-2 gap-3">
              <InchInput
                label="Edge gap"
                hint="Wall edge → outer stile face"
                value={value.edgeGapIn}
                onChange={(edgeGapIn) => onChange({ ...value, edgeGapIn })}
              />
              <InchInput
                label="Between panels"
                hint="Gap between adjacent panels"
                value={value.betweenGapIn}
                onChange={(betweenGapIn) => onChange({ ...value, betweenGapIn })}
              />
              <InchInput
                label="Below gap"
                hint={hasStair ? 'Stringer → bottom rail' : 'Baseboard → bottom rail'}
                value={value.belowGapIn}
                onChange={(belowGapIn) => onChange({ ...value, belowGapIn })}
              />
              <InchInput
                label="Above gap"
                hint="Top rail → wall top"
                value={value.aboveGapIn}
                onChange={(aboveGapIn) => onChange({ ...value, aboveGapIn })}
              />
            </div>
          </section>

          {/* Trim width */}
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">Trim</h3>
            <InchInput
              label="Trim width"
              hint="Physical width of your trim piece (e.g. 1 3/8 for panel moulding)"
              value={value.trimWidthIn}
              onChange={(trimWidthIn) => onChange({ ...value, trimWidthIn })}
            />
          </section>

          {/* Computed panel dimensions */}
          {layout.valid && (
            <section className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-2 text-sm">
              <div className="font-semibold text-amber-900">Calculated panel dimensions</div>
              {hasStair && (
                <div>
                  <div className="text-xs font-medium text-amber-800 mb-1">
                    {hasUpperStair ? 'Lower stair panels' : hasLanding ? 'Stair panels' : 'Panels'} — width: {toFraction(layout.panelWidthIn)}
                  </div>
                  <div className="text-amber-800 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                    {layout.stairPanels.map((p, i) => (
                      <div key={i}>
                        <span className="font-medium">Panel {i + 1}:</span>{' '}
                        {toFraction(p.leftHeightIn)} / {toFraction(p.rightHeightIn)} tall
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {hasLanding && !value.combineUpperAndLanding && (
                <div className="text-amber-800 grid grid-cols-2 gap-2 text-xs">
                  <div><span className="font-medium">Landing panel W</span><br />{toFraction(layout.landingPanelWidthIn)}</div>
                  <div><span className="font-medium">Landing panel H</span><br />{toFraction(layout.landingPanelHeightIn)}</div>
                </div>
              )}
              {hasUpperStair && !value.combineUpperAndLanding && layout.upperStairPanels.length > 0 && (
                <div>
                  <div className="text-xs font-medium text-amber-800 mb-1">
                    Upper stair panels — width: {toFraction(layout.upperPanelWidthIn)}
                  </div>
                  <div className="text-amber-800 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                    {layout.upperStairPanels.map((p, i) => (
                      <div key={i}>
                        <span className="font-medium">Panel {i + 1}:</span>{' '}
                        {toFraction(p.leftHeightIn)} / {toFraction(p.rightHeightIn)} tall
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {hasUpperStair && value.combineUpperAndLanding && layout.combinedPanels.length > 0 && (
                <div>
                  <div className="text-xs font-medium text-amber-800 mb-1">
                    Combined panels — width: {toFraction(layout.combinedPanelWidthIn)}
                  </div>
                  <div className="text-amber-800 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                    {layout.combinedPanels.map((p, i) => (
                      <div key={i}>
                        <span className="font-medium">Panel {String.fromCharCode(65 + i)}:</span>{' '}
                        {p.type} · {toFraction(p.leftHeightIn)} / {toFraction(p.rightHeightIn)}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {hasStair && (
                <p className="text-xs text-amber-700">
                  Top rail is horizontal (45° corners). Bottom rail follows the stringer — stile heights vary by panel position.
                </p>
              )}
            </section>
          )}

          {!layout.valid && layout.errorReason && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
              {layout.errorReason}
            </div>
          )}

          {/* Design tips */}
          {(feedback.proportionNote || feedback.spacingNotes.length > 0 || feedback.miterWarning) && (
            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">Design tips</h3>
              <div className="space-y-1.5">
                {feedback.proportionNote && (
                  <div className="flex gap-2 text-xs text-stone-600 bg-stone-50 border border-stone-200 rounded px-2.5 py-2">
                    <span className="shrink-0">📐</span>
                    <span>{feedback.proportionNote}</span>
                  </div>
                )}
                {feedback.spacingNotes.map((note, i) => (
                  <div key={i} className="flex gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2.5 py-2">
                    <span className="shrink-0">⚠</span>
                    <span>{note}</span>
                  </div>
                ))}
                {feedback.miterWarning && (
                  <div className="flex gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded px-2.5 py-2">
                    <span className="shrink-0">⚠</span>
                    <span>{feedback.miterWarning}</span>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>

        {/* ── Right column: live diagram ── */}
        <div className="lg:pt-7">
          <WallLayoutDiagram
            wall={value}
            layout={layout}
            stairAngleDeg={angleDeg}
            direction={stair.direction}
          />
        </div>
      </div>

      <div className="flex justify-between pt-2 border-t border-stone-100">
        <button
          onClick={onBack}
          className="border border-stone-300 text-stone-600 px-5 py-2.5 rounded-lg font-medium hover:bg-stone-100 transition-colors"
        >
          ← Back
        </button>
        <button
          onClick={onNext}
          disabled={!isValid}
          className="bg-amber-700 disabled:bg-stone-300 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-amber-800 transition-colors"
        >
          Next: Trim Profile →
        </button>
      </div>
    </div>
  );
}
