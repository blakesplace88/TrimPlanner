import type { ProfileInputs } from '../../types';

interface Props {
  value: ProfileInputs;
  onChange: (v: ProfileInputs) => void;
  onBack: () => void;
  onNext: () => void;
}

const SPRING_PRESETS = [
  { label: 'Base cap (38°)', value: 38 },
  { label: 'Crown 38°', value: 38 },
  { label: 'Crown 45°', value: 45 },
];

export default function StepTrimProfile({ value, onChange, onBack, onNext }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-stone-800">Step 3: Trim Profile</h2>
        <p className="text-stone-500 text-sm mt-1">
          The trim profile affects whether you need a simple miter or a compound cut (miter + bevel).
        </p>
      </div>

      {/* Profile type */}
      <div className="space-y-3">
        <p className="text-sm font-medium text-stone-600">What type of trim are you using?</p>

        <label className={[
          'flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-colors',
          value.type === 'flat' ? 'border-amber-500 bg-amber-50' : 'border-stone-200 bg-white hover:border-stone-300',
        ].join(' ')}>
          <input
            type="radio"
            name="profileType"
            value="flat"
            checked={value.type === 'flat'}
            onChange={() => onChange({ ...value, type: 'flat', springAngleDeg: 0 })}
            className="mt-0.5 accent-amber-700"
          />
          <div>
            <div className="font-medium text-stone-800">Flat / square stock</div>
            <div className="text-sm text-stone-500 mt-0.5">
              1× board, MDF panel moulding, or any flat trim that lies flush against the wall.
              Only a simple miter cut is needed.
            </div>
          </div>
        </label>

        <label className={[
          'flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-colors',
          value.type === 'profiled' ? 'border-amber-500 bg-amber-50' : 'border-stone-200 bg-white hover:border-stone-300',
        ].join(' ')}>
          <input
            type="radio"
            name="profileType"
            value="profiled"
            checked={value.type === 'profiled'}
            onChange={() => onChange({ ...value, type: 'profiled', springAngleDeg: 38 })}
            className="mt-0.5 accent-amber-700"
          />
          <div>
            <div className="font-medium text-stone-800">Profiled moulding with spring angle</div>
            <div className="text-sm text-stone-500 mt-0.5">
              Crown moulding, base cap, or any trim that sits at an angle away from the wall face.
              Requires a compound cut (both miter and bevel angles).
            </div>
          </div>
        </label>
      </div>

      {/* Spring angle (only for profiled) */}
      {value.type === 'profiled' && (
        <div className="space-y-3 pl-4 border-l-2 border-amber-300">
          <p className="text-sm font-medium text-stone-600">Spring angle (angle from the wall face)</p>
          <p className="text-xs text-stone-400">
            The spring angle is stamped on most crown moulding. Hold the moulding in position and
            measure the angle between the wall face and the back of the moulding.
          </p>

          <div className="flex flex-wrap gap-2">
            {SPRING_PRESETS.map((p) => (
              <button
                key={`${p.label}-${p.value}`}
                onClick={() => onChange({ ...value, springAngleDeg: p.value })}
                className={[
                  'px-3 py-1.5 rounded border text-sm font-medium transition-colors',
                  value.springAngleDeg === p.value
                    ? 'bg-amber-700 text-white border-amber-700'
                    : 'bg-white text-stone-600 border-stone-300 hover:border-amber-400',
                ].join(' ')}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm text-stone-600">Custom:</label>
            <div className="flex items-center">
              <input
                type="number"
                value={value.springAngleDeg}
                min={1}
                max={89}
                step={0.5}
                onChange={(e) =>
                  onChange({ ...value, springAngleDeg: parseFloat(e.target.value) || 0 })
                }
                className="w-20 border border-stone-300 rounded-l px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <span className="border border-l-0 border-stone-300 rounded-r px-2 py-2 bg-stone-100 text-stone-500 text-sm">°</span>
            </div>
          </div>
        </div>
      )}

      {value.type === 'flat' && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-800">
          Simple miter cuts only — no bevel needed. This is the easiest trim to work with.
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
          className="bg-amber-700 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-amber-800 transition-colors"
        >
          See Results →
        </button>
      </div>
    </div>
  );
}
