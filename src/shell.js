// Sayfanın ortak parçaları: ad, depo adresi, öznitelik kaçışı, pusula işareti ve dil adları.

import { esc } from './i18n.js';

export const NAME = 'Kripto Asistan';
export const REPO = 'https://github.com/Ferhat-Yasinoglu/kripto-asistan';
export const attr = (s) => esc(s).replace(/"/g, '&quot;');

// Pusula işareti: dış halka ağır ağır döner, ibre kuzeyi arar gibi salınır (yalnızca transform).
export const MARK = '<svg class="mark" viewBox="0 0 48 48" width="44" height="44" fill="none" aria-hidden="true"><g class="ring"><circle cx="24" cy="24" r="21" stroke="#8c6a1e"/><path d="M24 1v5M24 42v5M1 24h5M42 24h5" stroke="#d4a840"/><path d="M7.7 7.7l2.5 2.5M37.8 37.8l2.5 2.5M40.3 7.7l-2.5 2.5M10.2 37.8l-2.5 2.5" stroke="#6b4a12"/></g><circle cx="24" cy="24" r="16.5" stroke="#2e281b"/><g class="needle"><path d="m24 9 4 15-4 15-4-15z" fill="#1a1712" stroke="#8c6a1e"/><path d="m24 9 4 15h-8z" fill="#ffd36e"/></g><circle cx="24" cy="24" r="1.6" fill="#040405" stroke="#ffd36e"/></svg>';

export const NAMES = { tr: 'Türkçe', de: 'Deutsch', en: 'English', fa: 'فارسی' };
