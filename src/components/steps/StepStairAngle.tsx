import { stairAngleDeg } from '../../lib/geometry';
import type { StairInputs } from '../../types';
import InchInput from '../InchInput';

interface Props {
  value: StairInputs;
  onChange: (v: StairInputs) => void;
  onNext: () => void;
}

export default function StepStairAngle({ value, onChange, onNext }: Props) {
  const resolvedAngle =
    value.method === 'rise-run'
      ? stairAngleDeg(value.rise, value.run)
      : value.angleDeg;

  const isValid =
    value.method === 'angle'
      ? value.angleDeg > 0 && value.angleDeg < 90
      : value.rise > 0 && value.run > 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-stone-800">Step 1: Stair Angle</h2>
        <p className="text-stone-500 text-sm mt-1">
          Tell us how steep your stairs are. We'll use this to calculate all the miter angles.
        </p>
      </div>

      {/* Method toggle */}
      <div>
        <p className="text-sm font-medium text-stone-600 mb-2">How would you like to enter the angle?</p>
        <div className="flex rounded-lg border border-stone-300 overflow-hidden w-fit">
          {(['rise-run', 'angle'] as const).map((m) => (
            <button
              key={m}
              onClick={() => onChange({ ...value, method: m })}
              className={[
                'px-4 py-2 text-sm font-medium transition-colors',
                value.method === m
                  ? 'bg-amber-700 text-white'
                  : 'bg-white text-stone-600 hover:bg-stone-50',
              ].join(' ')}
            >
              {m === 'rise-run' ? 'Rise & Run' : 'Direct Angle'}
            </button>
          ))}
        </div>
      </div>

      {/* Inputs */}
      {value.method === 'rise-run' ? (
        <div className="space-y-4">
          <p className="text-sm text-stone-500">
            Rise = vertical height of one step. Run = horizontal depth of one step (excluding overhang).
            Enter whole numbers, decimals, or fractions like <strong>7 5/8</strong>.
          </p>
          <div className="flex flex-wrap gap-4">
            <InchInput
              label="Rise (per step)"
              value={value.rise}
              onChange={(rise) => onChange({ ...value, rise })}
            />
            <InchInput
              label="Run (per step)"
              value={value.run}
              onChange={(run) => onChange({ ...value, run })}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-stone-500">
            Measure with a digital angle finder or speed square held against the stringer.
          </p>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-stone-600">Stair angle</span>
            <div className="flex items-center">
              <input
                type="number"
                value={value.angleDeg}
                min={0.1}
                max={89}
                step={0.1}
                onChange={(e) => onChange({ ...value, angleDeg: parseFloat(e.target.value) || 0 })}
                className="w-28 border border-stone-300 rounded-l px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <span className="border border-l-0 border-stone-300 rounded-r px-3 py-2 bg-stone-100 text-stone-500 text-sm">°</span>
            </div>
          </label>
        </div>
      )}

      {/* Stair direction */}
      <div>
        <p className="text-sm font-medium text-stone-600 mb-2">Which direction do the stairs go up?</p>
        <div className="flex rounded-lg border border-stone-300 overflow-hidden w-fit">
          {([
            { value: 'up-right', label: 'Up to the right →' },
            { value: 'up-left', label: '← Up to the left' },
          ] as const).map((opt) => (
            <button
              key={opt.value}
              onClick={() => onChange({ ...value, direction: opt.value })}
              className={[
                'px-4 py-2 text-sm font-medium transition-colors',
                value.direction === opt.value
                  ? 'bg-amber-700 text-white'
                  : 'bg-white text-stone-600 hover:bg-stone-50',
              ].join(' ')}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live preview */}
      {isValid && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <p className="text-amber-800 font-medium">
            Stair angle: <span className="text-2xl font-bold">{resolvedAngle.toFixed(1)}°</span>
          </p>
          <p className="text-amber-700 text-sm mt-1">
            Your stair rises {Math.round(Math.sin(resolvedAngle * Math.PI / 180) * 100)}% for every
            inch of horizontal run.
          </p>
        </div>
      )}

      <div className="flex justify-end pt-2">
        <button
          onClick={onNext}
          disabled={!isValid}
          className="bg-amber-700 disabled:bg-stone-300 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-amber-800 transition-colors"
        >
          Next: Panel Size →
        </button>
      </div>
    </div>
  );
}
