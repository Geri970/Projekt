// document-picker.js – a fájlválasztó terület: kiválasztás a gépről vagy ráhúzással, a kiválasztott fájl megjelenítése és eltávolítása.
// Csak a kiválasztott fájlt kezeli, az ellenőrzést a school-validate.js végzi.

import { formatFileSize } from '../../Shared/js/format.js';

// Visszaad: { getFile, clear }. onChange: akkor hívódik, ha a kiválasztás megváltozott (pl. a hibaüzenet törléséhez).
export function createDocumentPicker({ input, dropzone, fileBox, fileName, removeButton, onChange }) {
  let selectedFile = null;

  function show() {
    fileBox.hidden = selectedFile === null;
    fileName.textContent = selectedFile === null ? '' : `${selectedFile.name} · ${formatFileSize(selectedFile.size)}`;
    onChange();
  }

  function select(file) {
    selectedFile = file;
    show();
  }

  input.addEventListener('change', () => select(input.files[0] ?? null));

  removeButton.addEventListener('click', () => {
    input.value = '';
    select(null);
  });

  // Ráhúzás: a böngésző alapból megnyitná a fájlt, ezt megakadályozzuk, és a fájlt az input mezőbe tesszük
  ['dragenter', 'dragover'].forEach((type) => dropzone.addEventListener(type, (event) => {
    event.preventDefault();
    dropzone.classList.add('is-dragover');
  }));
  ['dragleave', 'drop'].forEach((type) => dropzone.addEventListener(type, () => dropzone.classList.remove('is-dragover')));
  dropzone.addEventListener('drop', (event) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file !== undefined) {
      input.files = event.dataTransfer.files;
      select(file);
    }
  });

  return {
    getFile: () => selectedFile,
    clear() {
      input.value = '';
      select(null);
    },
  };
}
