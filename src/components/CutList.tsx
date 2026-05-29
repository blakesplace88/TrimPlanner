import { toFraction } from '../lib/geometry';
import { SAW_MAX_MITER } from '../lib/sawTips';
import type { CutPiece } from '../types';

interface Props {
  pieces: CutPiece[];
  showWarning?: boolean;
}

function CutCell({ miterDeg, bevelDeg, outOfRange }: { miterDeg: number; bevelDeg: number; outOfRange: boolean }) {
  return (
    <div className={['text-sm font-mono', outOfRange ? 'text-red-600 font-bold' : 'text-stone-700'].join(' ')}>
      <span>{miterDeg.toFixed(1)}°</span>
      {bevelDeg > 0.1 && (
        <span className="text-stone-500 ml-1 text-xs">, bevel {bevelDeg.toFixed(1)}°</span>
      )}
      {outOfRange && (
        <span className="ml-1 text-xs bg-red-100 text-red-700 px-1 rounded">⚠ out of range</span>
      )}
    </div>
  );
}

export default function CutList({ pieces, showWarning = true }: Props) {
  const hasOutOfRange = pieces.some(
    (p) => p.leftCut.outOfRange || p.rightCut.outOfRange
  );
  const hasCompound = pieces.some(
    (p) => p.leftCut.bevelDeg > 0.1 || p.rightCut.bevelDeg > 0.1
  );

  return (
    <div className="space-y-3">
      {showWarning && hasOutOfRange && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
          <strong>⚠ One or more cuts exceed the standard {SAW_MAX_MITER}° miter saw limit.</strong>{' '}
          See the Miter Saw Tips section below for workarounds.
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-stone-200">
        <table className="w-full text-sm">
          <thead className="bg-stone-100 text-stone-600 text-left">
            <tr>
              <th className="px-3 py-2 font-semibold">Piece</th>
              <th className="px-3 py-2 font-semibold">Length (LPTP)</th>
              <th className="px-3 py-2 font-semibold">Left end</th>
              <th className="px-3 py-2 font-semibold">Right end</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {pieces.map((piece) => (
              <tr key={piece.name} className="bg-white hover:bg-stone-50">
                <td className="px-3 py-3 font-medium text-stone-800">{piece.name}</td>
                <td className="px-3 py-3 font-mono text-stone-700">
                  {toFraction(piece.lengthIn)}
                  <span className="text-stone-400 text-xs ml-1">
                    ({piece.lengthIn.toFixed(2)}")
                  </span>
                </td>
                <td className="px-3 py-3">
                  <CutCell {...piece.leftCut} />
                </td>
                <td className="px-3 py-3">
                  <CutCell {...piece.rightCut} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-xs text-stone-400 space-y-1">
        <p><strong>LPTP</strong> = long-point to long-point (outer corner to outer corner)</p>
        <p>Miter angle = degrees of rotation from a straight crosscut on your miter saw (0° = square cut)</p>
        {hasCompound && (
          <p>Bevel angle = blade tilt in addition to the miter rotation</p>
        )}
      </div>
    </div>
  );
}
