// school-labels.js – az iskola-típusok és a beosztások kulcsai és magyar feliratai (a kulcsok a szerverével egyeznek).

export const SCHOOL_TYPES = [
  { value: 'ALTALANOS_ISKOLA', label: 'Általános iskola' },
  { value: 'GIMNAZIUM', label: 'Gimnázium' },
  { value: 'TECHNIKUM', label: 'Technikum' },
  { value: 'SZAKGIMNAZIUM', label: 'Szakgimnázium' },
  { value: 'SZAKKEPZO_ISKOLA', label: 'Szakképző iskola' },
  { value: 'EGYEB', label: 'Egyéb' },
];

export const POSITIONS = [
  { value: 'TANAR', label: 'Tanár' },
  { value: 'IGAZGATO', label: 'Igazgató' },
  { value: 'IGAZGATOHELYETTES', label: 'Igazgatóhelyettes' },
  { value: 'TITKAR', label: 'Titkár' },
  { value: 'EGYEB', label: 'Egyéb' },
];

// Egy kulcs felirata; ismeretlen vagy hiányzó kulcsnál üres szöveg
export function labelOf(options, value) {
  return options.find((option) => option.value === value)?.label ?? '';
}
