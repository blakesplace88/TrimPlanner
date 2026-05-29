import { useState } from 'react';
import type { AppState } from '../types';
import StepStairAngle from './steps/StepStairAngle';
import StepWallLayout from './steps/StepWallLayout';
import StepTrimProfile from './steps/StepTrimProfile';
import StepResults from './steps/StepResults';

const STEPS = ['Stair Angle', 'Wall Layout', 'Trim Profile', 'Results'];

const DEFAULT_STATE: AppState = {
  step: 1,
  stair: {
    method: 'rise-run',
    rise: 7.5,
    run: 10,
    angleDeg: 36.9,
    direction: 'up-right',
  },
  wall: {
    wallType: 'stair',
    wallWidthIn: 96,
    wallHeightAtTallEndIn: 84,
    panelCount: 3,
    landingWidthIn: 48,
    landingHeightIn: 84,
    landingPanelCount: 2,
    upperStairWidthIn: 60,
    upperStairHeightIn: 60,
    upperStairPanelCount: 2,
    combineUpperAndLanding: false,
    combinedPanelCount: 4,
    edgeGapIn: 4,
    betweenGapIn: 4,
    belowGapIn: 3,
    aboveGapIn: 3,
    trimWidthIn: 1.375,
  },
  profile: {
    type: 'flat',
    springAngleDeg: 0,
  },
};

export default function Wizard() {
  const [state, setState] = useState<AppState>(DEFAULT_STATE);

  const setStep = (step: AppState['step']) =>
    setState((s) => ({ ...s, step }));

  return (
    <div className="min-h-screen bg-stone-50 text-stone-800">
      {/* Header */}
      <header className="bg-amber-700 text-white py-4 px-6 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <span className="text-2xl">📐</span>
          <div>
            <h1 className="text-xl font-bold leading-tight">TrimPlanner</h1>
            <p className="text-amber-200 text-sm">Stair panel frame calculator</p>
          </div>
        </div>
      </header>

      {/* Step indicator */}
      <div className="bg-white border-b border-stone-200">
        <div className="max-w-2xl mx-auto px-4 py-3">
          <div className="flex items-center gap-1">
            {STEPS.map((label, i) => {
              const stepNum = (i + 1) as AppState['step'];
              const active = state.step === stepNum;
              const done = state.step > stepNum;
              return (
                <div key={label} className="flex items-center">
                  <button
                    onClick={() => done || active ? setStep(stepNum) : undefined}
                    className={[
                      'flex items-center gap-1.5 px-2 py-1 rounded text-sm font-medium transition-colors',
                      active ? 'text-amber-700' : done ? 'text-stone-500 cursor-pointer hover:text-amber-600' : 'text-stone-300 cursor-default',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold',
                        active ? 'bg-amber-700 text-white' : done ? 'bg-stone-400 text-white' : 'bg-stone-200 text-stone-400',
                      ].join(' ')}
                    >
                      {done ? '✓' : stepNum}
                    </span>
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                  {i < STEPS.length - 1 && (
                    <span className="text-stone-300 mx-1">›</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Step content */}
      <main className={[
        'mx-auto px-4 py-6',
        state.step === 2 ? 'max-w-5xl' : 'max-w-2xl',
      ].join(' ')}>
        {state.step === 1 && (
          <StepStairAngle
            value={state.stair}
            onChange={(stair) => setState((s) => ({ ...s, stair }))}
            onNext={() => setStep(2)}
          />
        )}
        {state.step === 2 && (
          <StepWallLayout
            stair={state.stair}
            value={state.wall}
            onChange={(wall) => setState((s) => ({ ...s, wall }))}
            onBack={() => setStep(1)}
            onNext={() => setStep(3)}
          />
        )}
        {state.step === 3 && (
          <StepTrimProfile
            value={state.profile}
            onChange={(profile) => setState((s) => ({ ...s, profile }))}
            onBack={() => setStep(2)}
            onNext={() => setStep(4)}
          />
        )}
        {state.step === 4 && (
          <StepResults
            stair={state.stair}
            wall={state.wall}
            profile={state.profile}
            onBack={() => setStep(3)}
            onReset={() => setState(DEFAULT_STATE)}
          />
        )}
      </main>
    </div>
  );
}
