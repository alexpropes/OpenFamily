import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Auto-import every locale file: ./locales/<lng>/<namespace>.json
// Dropping a new JSON file in that folder is enough — no manual wiring needed.
const modules = import.meta.glob('./locales/*/*.json', { eager: true });

type NamespaceBundle = Record<string, unknown>;
const resources: Record<string, Record<string, NamespaceBundle>> = {};

for (const filePath in modules) {
    const match = filePath.match(/\.\/locales\/([^/]+)\/([^/]+)\.json$/);
    if (!match) continue;
    const [, lng, ns] = match;
    const mod = modules[filePath] as { default: NamespaceBundle };
    if (!resources[lng]) resources[lng] = {};
    resources[lng][ns] = mod.default;
}

// Locked to English for household use.
export const SUPPORTED_LANGUAGES: string[] = ['en'];

const namespaces = Array.from(
    new Set(Object.values(resources).flatMap((r) => Object.keys(r)))
);

void i18n
    .use(initReactI18next)
    .init({
        resources,
        lng: 'en',
        supportedLngs: ['en'],
        fallbackLng: 'en',
        load: 'languageOnly',
        nonExplicitSupportedLngs: true,
        ns: namespaces.length ? namespaces : ['common'],
        defaultNS: 'common',
        interpolation: { escapeValue: false },
        returnNull: false,
        // A string left empty by a translation in progress is shown in English,
        // like one that is missing.
        returnEmptyString: false,
        saveMissing: import.meta.env.DEV,
        missingKeyHandler: (_lngs: readonly string[], ns: string, key: string) => {
            if (import.meta.env.DEV) {
                console.warn(`[i18n] missing key: ${ns}:${key}`);
            }
        },
    });

// index.html ships a hard-coded <html lang>, which would stay wrong for every
// other language — screen readers announce the page in it and search engines
// use it. Keep it in sync with the language actually rendered.
const syncDocumentLang = () => {
    const lng = (i18n.resolvedLanguage || i18n.language || 'en').split('-')[0];
    if (typeof document !== 'undefined') document.documentElement.lang = lng;
};
i18n.on('languageChanged', syncDocumentLang);
syncDocumentLang();

export default i18n;
