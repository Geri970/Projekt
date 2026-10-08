// notice-types.js – a hirdetmény típusai (Fontos / Információ / Esemény) és megjelenítésük.
// A modifier a CSS-ben a színeket adja (.notice--important, .notice--info, .notice--event).

export const NOTICE_TYPE = {
  IMPORTANT: 'FONTOS',
  INFO: 'INFORMACIO',
  EVENT: 'ESEMENY',
};

const TYPE_VIEWS = {
  [NOTICE_TYPE.IMPORTANT]: { label: 'Fontos', modifier: 'important', icon: 'megaphone' },
  [NOTICE_TYPE.INFO]: { label: 'Információ', modifier: 'info', icon: 'info' },
  [NOTICE_TYPE.EVENT]: { label: 'Esemény', modifier: 'event', icon: 'calendar' },
};

// Ismeretlen vagy hiányzó típus esetén "Információ" (mint a szerveren)
export function getTypeKey(notice) {
  return notice.tipus in TYPE_VIEWS ? notice.tipus : NOTICE_TYPE.INFO;
}

export function getTypeView(notice) {
  return TYPE_VIEWS[getTypeKey(notice)];
}
