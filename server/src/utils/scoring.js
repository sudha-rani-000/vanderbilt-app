/**
 * Scoring - limited to the "For Office Use Only" fields printed on the supplied form.
 *
 *  Counts:  "Total number of questions scored 2 or 3 in questions X-Y"
 *           "Total number of questions scored 4 or 5 in questions 36-43"
 *  Sum:     "Total Symptom Score for questions 1-18"       -> sum of item ratings 1..18   (label-derived)
 *  Average: "Average Performance Score"                    -> mean of item ratings 36..43 (label-derived)
 *
 * The form photographs do NOT include the official interpretation guidance (e.g. thresholds for
 * "meets criteria"), so NONE is implemented. No diagnosis or risk label is ever produced.
 */
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export function scoreAssessment(responses) {
  const get = (n) => {
    const v = responses?.[String(n)] ?? responses?.[n];
    if (!Number.isInteger(v)) throw new Error(`Missing or invalid response for item ${n}`);
    return v;
  };
  const count = (a, b, set) => range(a, b).filter((n) => set.includes(get(n))).length;
  const sum = (a, b) => range(a, b).reduce((s, n) => s + get(n), 0);
  const avg = (a, b) => Math.round((sum(a, b) / (b - a + 1)) * 100) / 100;

  return {
    count2or3_q1_9: count(1, 9, [2, 3]),
    count2or3_q10_18: count(10, 18, [2, 3]),
    totalSymptomScore_q1_18: sum(1, 18),
    count2or3_q19_28: count(19, 28, [2, 3]),
    count2or3_q29_35: count(29, 35, [2, 3]),
    count4or5_q36_43: count(36, 43, [4, 5]),
    averagePerformanceScore: avg(36, 43),
  };
}
