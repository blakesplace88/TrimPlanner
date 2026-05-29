import { toFraction } from '../lib/geometry';
import type { CutPiece } from '../types';

interface Props {
  pieces: CutPiece[];
  stairAngleDeg: number;
}

interface Step {
  title: string;
  detail: string;
}

function buildSteps(pieces: CutPiece[], angleDeg: number): Step[] {
  const bottomRail = pieces.find((p) => p.name === 'Bottom Rail')!;
  const topRail = pieces.find((p) => p.name === 'Top Rail')!;
  const leftStile = pieces.find((p) => p.name === 'Left Stile')!;
  const rightStile = pieces.find((p) => p.name === 'Right Stile')!;

  return [
    {
      title: 'Mark the panel layout on the wall',
      detail:
        `Use a level to draw the bottom edge of the panel, then mark both stile positions using a plumb bob or digital level. Snap chalk lines along the stringer direction for the top rail position. ` +
        `Double-check measurements before cutting — mark outer edges of the frame, not the inner opening.`,
    },
    {
      title: `Cut the bottom rail to ${toFraction(bottomRail.lengthIn)}`,
      detail:
        `Set your miter saw to ${bottomRail.leftCut.miterDeg.toFixed(1)}° for the left end. Make the cut. ` +
        `Flip the board end-for-end (or reset the saw to ${bottomRail.rightCut.miterDeg.toFixed(1)}° mirrored) and cut the right end at ${toFraction(bottomRail.lengthIn)} measured long-point to long-point. ` +
        `Both ends are standard 45° cuts — the bottom rail is level, so all corners are 90°.`,
    },
    {
      title: `Cut the left stile to ${toFraction(leftStile.lengthIn)}`,
      detail:
        `Bottom end: ${leftStile.leftCut.miterDeg.toFixed(1)}° miter (standard 45°). ` +
        `Top end: ${leftStile.rightCut.miterDeg.toFixed(1)}° miter — ` +
        (leftStile.rightCut.outOfRange
          ? `⚠ this exceeds standard saw range, see Miter Saw Tips below. `
          : `set your saw to ${leftStile.rightCut.miterDeg.toFixed(1)}°. `) +
        `Measure LPTP = ${toFraction(leftStile.lengthIn)}. The top cut leans toward the stringer side.`,
    },
    {
      title: `Cut the right stile to ${toFraction(rightStile.lengthIn)}`,
      detail:
        `Bottom end: ${rightStile.leftCut.miterDeg.toFixed(1)}° miter (standard 45°). ` +
        `Top end: ${rightStile.rightCut.miterDeg.toFixed(1)}° miter — ` +
        (rightStile.rightCut.outOfRange
          ? `⚠ this exceeds standard saw range, see Miter Saw Tips below. `
          : `set your saw to ${rightStile.rightCut.miterDeg.toFixed(1)}°. `) +
        `Measure LPTP = ${toFraction(rightStile.lengthIn)}.`,
    },
    {
      title: `Cut the top rail (angled piece) to ${toFraction(topRail.lengthIn)}`,
      detail:
        `This piece follows the stair angle (${angleDeg.toFixed(1)}°). ` +
        `Left end: ${topRail.leftCut.miterDeg.toFixed(1)}° miter. ` +
        `Right end: ${topRail.rightCut.miterDeg.toFixed(1)}° miter` +
        (topRail.rightCut.outOfRange ? ` ⚠ (out of range — see tips)` : '') +
        `. The top rail is the trickiest piece — cut slowly and test-fit before final cut. ` +
        `LPTP = ${toFraction(topRail.lengthIn)}.`,
    },
    {
      title: 'Dry-fit all four pieces on the wall',
      detail:
        `Hold each piece in position without adhesive. Check that miter joints close tightly at each corner. ` +
        `Use a utility knife to back-trim any joints that gap. A slight back-bevel (1–2°) on the cut face will help tight joints. ` +
        `Confirm the frame is plumb and level before nailing.`,
    },
    {
      title: 'Nail and finish',
      detail:
        `Apply construction adhesive to the back of each piece, then nail with 2" finish nails into studs or use panel adhesive alone for lightweight MDF. ` +
        `Fill nail holes and joints with paintable caulk. Sand smooth and paint to match the wall.`,
    },
  ];
}

export default function Instructions({ pieces, stairAngleDeg: angleDeg }: Props) {
  const steps = buildSteps(pieces, angleDeg);

  return (
    <ol className="space-y-3">
      {steps.map((step, i) => (
        <li key={i} className="flex gap-3">
          <span className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-700 text-white text-xs font-bold flex items-center justify-center mt-0.5">
            {i + 1}
          </span>
          <div>
            <div className="font-medium text-stone-800 text-sm">{step.title}</div>
            <div className="text-stone-500 text-sm mt-0.5 leading-relaxed">{step.detail}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}
