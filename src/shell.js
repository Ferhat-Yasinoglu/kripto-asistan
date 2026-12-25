// Sayfanın ortak parçaları: ad, depo adresi, öznitelik kaçışı, site işareti ve dil adları.

import { esc } from './i18n.js';

export const NAME = 'Kripto Asistan';
export const REPO = 'https://github.com/Ferhat-Yasinoglu/kripto-asistan';
export const attr = (s) => esc(s).replace(/"/g, '&quot;');

// İşaret: mavi kare içinde yükselip alçalan çizgi ve sonunda sarı bir coin.
export const MARK = '<svg class="mark" viewBox="0 0 48 48" width="36" height="36" fill="none" aria-hidden="true"><rect width="48" height="48" rx="13" fill="#1a3cff"/><path d="M9 33l9-10 8 6 10-13" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="37" cy="15" r="5.5" fill="#ffd91a"/></svg>';

export const NAMES = { tr: 'Türkçe', de: 'Deutsch', en: 'English', fa: 'فارسی' };
