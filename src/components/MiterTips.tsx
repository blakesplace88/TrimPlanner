import { tipsForAngle } from '../lib/sawTips';
import type { CutPiece, ProfileInputs } from '../types';

interface Props {
  pieces: CutPiece[];
  profile: ProfileInputs;
}

export default function MiterTips({ pieces, profile }: Props) {
  // Collect unique out-of-range angles
  const outOfRangeAngles = new Map<string, { miterDeg: number; pieces: string[] }>();

  for (const piece of pieces) {
    for (const cut of [piece.leftCut, piece.rightCut]) {
      if (cut.outOfRange) {
        const key = cut.miterDeg.toFixed(1);
        if (!outOfRangeAngles.has(key)) {
          outOfRangeAngles.set(key, { miterDeg: cut.miterDeg, pieces: [] });
        }
        outOfRangeAngles.get(key)!.pieces.push(piece.name);
      }
    }
  }

  if (outOfRangeAngles.size === 0) return null;

  return (
    <div className="space-y-4">
      {[...outOfRangeAngles.values()].map(({ miterDeg, pieces: affectedPieces }) => {
        const tips = tipsForAngle(miterDeg, profile.type);
        const uniquePieces = [...new Set(affectedPieces)];
        return (
          <div key={miterDeg} className="space-y-3">
            <p className="text-sm text-red-700 font-medium">
              Angle {miterDeg.toFixed(1)}° needed for: {uniquePieces.join(', ')}
            </p>
            <div className="space-y-2">
              {tips.map((tip, i) => (
                <div
                  key={i}
                  className="border border-stone-200 rounded-lg overflow-hidden"
                >
                  <div className="bg-stone-50 px-4 py-2 flex items-start gap-2">
                    <span className="text-amber-700 font-bold text-sm shrink-0">
                      Option {i + 1}
                    </span>
                    <span className="font-medium text-stone-800 text-sm">{tip.title}</span>
                  </div>
                  <div className="px-4 py-3 text-sm text-stone-600 leading-relaxed">
                    {tip.detail}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
