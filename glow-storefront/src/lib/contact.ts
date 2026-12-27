/**
 * The shop's contact details.
 *
 * They are not in the catalogue, the designs or anything the owner has given,
 * so they stay empty rather than being invented. Filling them is one edit: set
 * VITE_CONTACT_EMAIL and VITE_CONTACT_PHONE in the environment and the footer
 * turns them into real mailto: and tel: links. While they are empty the footer
 * shows plain text - no placeholder address, no dead link.
 */
const read = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

export const contactEmail = read(import.meta.env.VITE_CONTACT_EMAIL);
export const contactPhone = read(import.meta.env.VITE_CONTACT_PHONE);

/** Digits only, so tel: works from any device. */
export const contactPhoneHref = contactPhone.replace(/[^\d+]/g, "");

export const hasContact = Boolean(contactEmail || contactPhone);
