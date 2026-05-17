exports.summarize = (recs) => {
  if (recs.length === 0) {
    return {
      message: "Aucune réclamation pour ce produit."
    };
  }

  let categoryCount = {};
  let negative = 0;

  recs.forEach((r) => {
    r.categories.forEach((cat) => {
      categoryCount[cat] = (categoryCount[cat] || 0) + 1;
    });

    if (r.sentiment === "negatif") negative++;
  });

  const sorted = Object.entries(categoryCount)
    .sort((a, b) => b[1] - a[1]);

  const top = sorted.slice(0, 2).map((s) => s[0]);

  const negativeRate = Math.round((negative / recs.length) * 100);

  return {
    summary: `La majorité des clients signalent des problèmes de ${top.join(
      " et "
    )}. ${negativeRate}% des réclamations sont négatives.`,
    topProblems: top,
    negativeRate
  };
};
