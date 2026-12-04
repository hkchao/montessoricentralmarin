import type { DocContent } from "@/content/defaults";

/** The places PDFs appear, with the built-in PDFs each one starts with, in display order. */
export const docAreas = {
  "admissions.downloads": ["application", "enrollment", "reEnrollment", "tuition", "calendar"],
  "admissions.tuition": ["tuition"],
  "home.calendar": ["calendar"],
} as const;

export type DocArea = keyof typeof docAreas;

type Docs = Record<string, DocContent>;

// A PDF an admin adds to an area is stored under "<area>.added.<time added>".
const ADDED = ".added.";

export function addedDocKey(area: DocArea) {
  return `${area}${ADDED}${Date.now()}`;
}

/** Every PDF that belongs to an area, removed ones included: built-in ones first, then added ones oldest first. */
export function areaDocKeys(docs: Docs, area: DocArea): string[] {
  const prefix = `${area}${ADDED}`;
  const added = Object.keys(docs)
    .filter((key) => key.startsWith(prefix))
    .sort((a, b) => Number(a.slice(prefix.length)) - Number(b.slice(prefix.length)));
  return [...docAreas[area], ...added];
}

export function isHiddenIn(doc: DocContent, area: string) {
  return doc.hiddenIn?.includes(area) ?? false;
}

export function hideDocIn(doc: DocContent, area: DocArea): DocContent {
  return isHiddenIn(doc, area) ? doc : { ...doc, hiddenIn: [...(doc.hiddenIn ?? []), area].sort() };
}

/** Leaves no empty hiddenIn behind, so undoing a removal puts the PDF back exactly as it was. */
export function showDocIn(doc: DocContent, area: DocArea): DocContent {
  const { hiddenIn = [], ...rest } = doc;
  const left = hiddenIn.filter((item) => item !== area);
  return left.length ? { ...rest, hiddenIn: left } : rest;
}

/** An added PDF lives in one area only, so removing it there removes it altogether. */
export function isRemovedAddedDoc(key: string, doc: DocContent) {
  const at = key.lastIndexOf(ADDED);
  return at > 0 && isHiddenIn(doc, key.slice(0, at));
}

/** Drops added PDFs that were removed. Built-in ones keep their entry, or the default would show again. */
export function pruneRemovedDocs(docs: Docs): Docs {
  return Object.fromEntries(Object.entries(docs).filter(([key, doc]) => !isRemovedAddedDoc(key, doc)));
}
