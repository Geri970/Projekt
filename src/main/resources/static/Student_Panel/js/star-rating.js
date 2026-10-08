// star-rating.js – az 5 csillagos értékelő: a rádiógombok (billentyűzettel is használhatók)
// kiválasztott értékéig kitöltjük a csillagokat.

export function initStarRating(container) {
  const inputs = [...container.querySelectorAll('input[type="radio"]')];

  function paint() {
    const selected = inputs.findIndex((input) => input.checked);
    container.querySelectorAll('label').forEach((label, index) => {
      label.classList.toggle('is-filled', index <= selected);
    });
  }

  container.addEventListener('change', paint);
  paint();
}
