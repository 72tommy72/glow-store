/** The noun forms a count can take, in each language. */
export type CountForms = {
    ar: { one: string; two: string; few: string; many: string };
    en: { one: string; other: string };
};

/**
 * A total with its noun: "5 طلبات", "1 رسالة", "67 منتجًا".
 *
 * Arabic agrees the noun with the numeral: one takes the singular, two the
 * dual, three to ten the plural, and eleven and up the singular again. Gluing a
 * single plural onto every total gives "1 رسائل", so the label picks the form.
 */
export const countLabel = (count: number, forms: CountForms, locale: "ar" | "en"): string => {
    if (locale !== "ar") return `${count} ${count === 1 ? forms.en.one : forms.en.other}`;
    const n = Math.abs(count);
    const noun = n === 1 ? forms.ar.one : n === 2 ? forms.ar.two : n >= 3 && n <= 10 ? forms.ar.few : forms.ar.many;
    return `${count} ${noun}`;
};
