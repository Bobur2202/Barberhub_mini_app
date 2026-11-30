import uz from './uz.js';

const cache = { uz };

export async function loadTranslation(lang) {
  const safeLang = ['uz', 'ru', 'en'].includes(lang) ? lang : 'uz';
  if (cache[safeLang]) return cache[safeLang];

  let mod;
  if (safeLang === 'ru') {
    mod = await import('./ru.js');
  } else if (safeLang === 'en') {
    mod = await import('./en.js');
  } else {
    mod = { default: uz };
  }
  cache[safeLang] = mod.default;
  return mod.default;
}

export const defaultTranslation = uz;
