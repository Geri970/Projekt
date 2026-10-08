// percent.js – darabszámokból százalékos szeletek (kördiagramhoz). Nem nyúl a DOM-hoz.

// slices: [{ name, count }] -> [{ name, percent }], a százalékok összege pontosan 100.
// Üres lista, ha az összes darabszám 0.
export function toPercentSlices(slices) {
  const total = slices.reduce((sum, { count }) => sum + count, 0);
  if (total === 0) {
    return [];
  }

  const rounded = slices.map(({ name, count }) => ({ name, count, percent: Math.round((count / total) * 100) }));

  // A kerekítés miatt az összeg eltérhet 100-tól; a különbséget a legnagyobb szelet kapja
  const difference = 100 - rounded.reduce((sum, { percent }) => sum + percent, 0);
  const largest = rounded.reduce((best, slice) => (slice.count > best.count ? slice : best), rounded[0]);
  largest.percent += difference;

  return rounded.map(({ name, percent }) => ({ name, percent }));
}
