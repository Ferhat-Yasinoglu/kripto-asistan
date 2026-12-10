// Test masasının metinleri, dile göre. Bilinmeyen dil Türkçeye düşer.

import tr from './tr.js';
import en from './en.js';
import de from './de.js';
import fa from './fa.js';

const ALL = { tr, en, de, fa };

export const deskText = (lang) => ALL[lang] || tr;
