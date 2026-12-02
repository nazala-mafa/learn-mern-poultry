import { en } from "./en";
import { id } from "./id";

export type Dictionary = typeof id;

export const LANGUAGES = [
  { value: "id", label: "Bahasa Indonesia" },
  { value: "en", label: "English" },
] as const;

export type Language = (typeof LANGUAGES)[number]["value"];

const STORAGE_KEY = "language";

/** The saved language; Indonesian until the user picks another. */
export const language: Language = localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "id";

/**
 * Texts of the current language. It is fixed for the life of the page, so it is safe to use in
 * module-level constants (columns, routes); changing the language reloads the page.
 */
export const t: Dictionary = { id, en }[language];

document.documentElement.lang = language;

export function setLanguage(next: Language) {
  localStorage.setItem(STORAGE_KEY, next);
  window.location.reload();
}
