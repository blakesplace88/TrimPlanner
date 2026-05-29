export const SAW_MAX_MITER = 47; // degrees — conservative default for most saws

export interface Tip {
  title: string;
  detail: string;
}

export function tipsForAngle(
  miterDeg: number,
  profileType: 'flat' | 'profiled'
): Tip[] {
  if (miterDeg <= SAW_MAX_MITER) return [];

  const complement = (90 - miterDeg).toFixed(1);
  const tips: Tip[] = [
    {
      title: `Set saw to ${complement}° and flip the board`,
      detail:
        `Your saw can't reach ${miterDeg.toFixed(1)}°. Instead, set the miter to ${complement}°, ` +
        `then flip the board end-for-end AND face-down on the saw table. ` +
        `The resulting cut will be geometrically equivalent to the ${miterDeg.toFixed(1)}° miter ` +
        `but from the opposite direction. Mark which end is which before cutting.`,
    },
    {
      title: 'Use a high-capacity sliding saw',
      detail:
        `Some 12" sliding miter saws (e.g. DeWalt DWS780, Festool Kapex) reach 60° on one side. ` +
        `Check your saw's spec sheet — if it goes past ${miterDeg.toFixed(1)}°, you can cut directly.`,
    },
  ];

  if (profileType === 'profiled') {
    tips.push({
      title: 'Cope the joint instead',
      detail:
        `For profiled moulding, coping is often cleaner than mitering at acute angles. ` +
        `Butt the stile square against the wall. Then use a coping saw or jigsaw to undercut ` +
        `the top rail's profile so it overlaps the stile face. No extreme miter needed.`,
    });
  }

  tips.push({
    title: 'Back-cut with a sliding bevel and handsaw',
    detail:
      `Set a sliding bevel gauge to ${miterDeg.toFixed(1)}° using a digital angle finder. ` +
      `Mark the cut line on the board face and cut by hand with a fine-tooth pull saw. ` +
      `Clean up with a sharp chisel or block plane.`,
  });

  return tips;
}

export function hasOutOfRangeAngle(cuts: { miterDeg: number }[]): boolean {
  return cuts.some((c) => c.miterDeg > SAW_MAX_MITER);
}
