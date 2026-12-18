/** Aggregate earned and possible points by configured question type. */
export function aggregateByType(sessions, typeOrder) {
  const totals = Object.fromEntries(typeOrder.map((type) => [type, { score:0, maxScore:0 }]));
  for (const session of sessions || []) {
    for (const type of typeOrder) {
      const values = session.byType?.[type];
      if (!values) continue;
      totals[type].score += Number(values.score) || 0;
      totals[type].maxScore += Number(values.maxScore) || 0;
    }
  }
  return typeOrder.filter((type) => totals[type].maxScore > 0).map((type) => ({
    type,
    pct:Math.round((totals[type].score / totals[type].maxScore) * 100),
  }));
}
