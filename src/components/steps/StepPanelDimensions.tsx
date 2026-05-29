import { stairAngleDeg, inferRightHeight, toFraction, parseInches } from '../../lib/geometry';
import type { StairInputs, PanelInputs } from '../../types';
import InchInput from '../InchInput';

interface Props {
  stair: StairInputs;
  value: PanelInputs;
  onChange: (v: PanelInputs) => void;
  onBack: () => void;
  onNext: () => void;
}

export default function StepPanelDimensions({ stair, value, onChange, onBack, onNext }: Props) {
  const angleDeg =
    stair.method === 'rise-run' ? stairAngleDeg(stair.rise, stair.run) : stair.angleDeg;

  const autoRightH = inferRightHeight(value.widthIn, value.leftHeightIn, angleDeg, stair.direction);
  const displayedRightH = value.rightHeightOverride ? value.rightHeightIn : autoRightH;

  const isValid =
    value.widthIn > 0 &&
    value.leftHeightIn > 0 &&
    displayedRightH > 0 &&
    value.trimWidthIn > 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-stone-800">Step 2: Panel Dimensions</h2>
        <p className="text-stone-500 text-sm mt-1">
          Enter the outer dimensions of your panel frame — measured from the outer edge of the trim.
          Type whole numbers, decimals, or fractions like <strong>1 3/8</strong>.
        </p>
      </div>

      <div className="bg-stone-100 rounded-lg p-3 text-sm text-stone-600">
        <strong>Tip:</strong> Measure the finished frame size you want on the wall. The app uses
        outer edge-to-outer edge dimensions, which equals the long-point measurement for each cut.
      </div>

      <div className="space-y-4">
        <InchInput
          label="Panel width (horizontal)"
          hint="From outer left edge to outer right edge of the frame"
          value={value.widthIn}
          onChange={(widthIn) => onChange({ ...value, widthIn })}
        />

        <InchInput
          label="Left stile height"
          hint="Outer height on the left side of the frame"
          value={value.leftHeightIn}
          onChange={(leftHeightIn) => onChange({ ...value, leftHeightIn })}
        />

        {/* Auto-calculated right height */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-stone-600">Right stile height</span>
            <label className="flex items-center gap-1.5 text-xs text-stone-500 cursor-pointer">
              <input
                type="checkbox"
                checked={value.rightHeightOverride}
                onChange={(e) =>
                  onChange({ ...value, rightHeightOverride: e.target.checked, rightHeightIn: autoRightH })
                }
                className="accent-amber-700"
              />
              Override
            </label>
          </div>
          {value.rightHeightOverride ? (
            <InchInput
              label=""
              value={value.rightHeightIn}
              onChange={(rightHeightIn) => onChange({ ...value, rightHeightIn })}
            />
          ) : (
            <div className="flex items-center gap-2">
              <div className="border border-stone-200 rounded px-3 py-2 bg-stone-50 text-stone-600 text-sm w-fit font-mono">
                {autoRightH > 0 ? toFraction(autoRightH) : '—'} (auto)
              </div>
              {autoRightH <= 0 && (
                <span className="text-red-600 text-xs">
                  ⚠ Negative — increase left height or reduce width
                </span>
              )}
            </div>
          )}
          {!value.rightHeightOverride && (
            <p className="text-xs text-stone-400">
              Auto-calculated from your stair angle ({angleDeg.toFixed(1)}°) and panel width
            </p>
          )}
        </div>

        <InchInput
          label="Trim width"
          hint={'Physical width of your trim piece (e.g. 1 3/8 for a standard panel moulding)'}
          value={value.trimWidthIn}
          onChange={(trimWidthIn) => onChange({ ...value, trimWidthIn })}
        />
      </div>

      {isValid && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800 space-y-1">
          <div><strong>Panel size summary:</strong></div>
          <div>
            Width: {toFraction(value.widthIn)} &nbsp;|&nbsp;
            Left: {toFraction(value.leftHeightIn)} &nbsp;|&nbsp;
            Right: {toFraction(displayedRightH)}
          </div>
          <div>Height difference across panel: {toFraction(Math.abs(displayedRightH - value.leftHeightIn))}</div>
        </div>
      )}

      <div className="flex justify-between pt-2">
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
