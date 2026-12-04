"use client";

import { useRef, useState, type ReactNode } from "react";
import { upload } from "@vercel/blob/client";
import { ButtonLink } from "@/components/Button";
import { useContent } from "@/components/admin/ContentProvider";
import type { DocContent } from "@/content/defaults";
import {
  addedDocKey,
  areaDocKeys,
  docOrderKey,
  hideDocIn,
  isHiddenIn,
  showDocIn,
  type DocArea,
} from "@/content/doc-areas";

const MAX_PDF_BYTES = 20 * 1024 * 1024;

const rowCls =
  "group flex items-center gap-4 rounded-2xl border border-line bg-cream px-5 py-4 transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:border-navy/30 hover:shadow-soft";
const typeCls = "text-xs font-semibold uppercase tracking-wider text-muted";
const dashedCls =
  "cursor-pointer border border-dashed border-sun bg-sun/10 font-semibold text-navy transition-colors hover:bg-sun/20";
const pillCls = `inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 ${dashedCls}`;
const chipCls =
  "shrink-0 cursor-pointer rounded-full border border-navy/20 bg-white px-3 py-1 text-xs font-semibold text-navy hover:bg-navy-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-sun/60";
const arrowCls =
  "grid size-7 cursor-pointer place-items-center rounded-full border border-navy/20 bg-white text-navy hover:bg-navy-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-sun/60 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-white";

function uploadPath(file: File) {
  const clean = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  return `docs/${Date.now()}-${clean}`;
}

function labelFromFileName(name: string) {
  return name.replace(/\.pdf$/i, "").replace(/_+/g, " ").replace(/\s+/g, " ").trim() || name;
}

async function uploadPdf(file: File, docKey: string): Promise<DocContent> {
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("Please choose a PDF.");
  }
  if (file.size > MAX_PDF_BYTES) throw new Error("PDFs must be 20 MB or smaller.");
  const blob = await upload(uploadPath(file), file, {
    access: "public",
    handleUploadUrl: "/api/admin/upload",
    clientPayload: JSON.stringify({ kind: "doc", docKey }),
    contentType: "application/pdf",
  });
  return { label: labelFromFileName(file.name), href: blob.url, fileName: file.name };
}

/** The PDFs to show in an area, and the admin edits that change them. */
function useDocArea(area: DocArea) {
  const { content, published, editing, updateDoc, setText, undo } = useContent();
  const orderKey = docOrderKey(area);
  const items = areaDocKeys(content.docs, area, content.text[orderKey]).flatMap((key) => {
    const doc = content.docs[key];
    if (!isHiddenIn(doc, area)) return [{ key, doc, removed: false }];
    // In admin, a removal stays on screen until it is published, so it can be undone.
    const live = published.docs[key];
    return editing && live && !isHiddenIn(live, area) ? [{ key, doc, removed: true }] : [];
  });
  const saveOrder = (keys: string[]) => {
    const unordered = areaDocKeys(content.docs, area).filter((key) => keys.includes(key));
    // Where they sit with no saved order anyway, and none is live: that leaves nothing to save.
    if (!published.text[orderKey] && keys.join(",") === unordered.join(",")) undo("text", orderKey);
    else setText(orderKey, keys.join(","));
  };
  return {
    items,
    editing,
    add: async (file: File) => {
      const key = addedDocKey(area);
      updateDoc(key, await uploadPdf(file, key));
    },
    replace: async (key: string, file: File) => {
      const uploaded = await uploadPdf(file, key);
      updateDoc(key, (doc) => ({ ...doc, ...uploaded }));
    },
    remove: (key: string) => {
      updateDoc(key, (doc) => hideDocIn(doc, area));
      // A PDF that was never published goes for good, so it leaves the order it was moved into as well.
      if (!published.docs[key] && content.text[orderKey]) {
        saveOrder(items.map((item) => item.key).filter((item) => item !== key));
      }
    },
    restore: (key: string) => updateDoc(key, (doc) => showDocIn(doc, area)),
    /** Swaps a PDF with the one shown above it (-1) or below it (1). */
    move: (key: string, by: -1 | 1) => {
      const keys = items.map((item) => item.key);
      const from = keys.indexOf(key);
      const to = from + by;
      if (to < 0 || to >= keys.length) return;
      [keys[from], keys[to]] = [keys[to], keys[from]];
      saveOrder(keys);
    },
  };
}

/** Opens the PDF picker and shows how the upload went. */
function PdfButton({
  onPick,
  done = "",
  title,
  className,
  children,
}: {
  onPick: (file: File) => Promise<void>;
  /** Shown once the upload succeeds. */
  done?: string;
  title?: string;
  className: string;
  children: ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");

  return (
    <>
      <button type="button" title={title} onClick={() => input.current?.click()} className={className}>
        {children}
        {message && <span className="text-xs font-semibold text-sun-deep">{message}</span>}
      </button>
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={async (event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (!file) return;
          setMessage("Uploading...");
          try {
            await onPick(file);
            setMessage(done);
          } catch (err) {
            setMessage(err instanceof Error ? err.message : "Upload failed.");
          }
        }}
      />
    </>
  );
}

function DocIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="size-5 shrink-0 text-sage">
      <path
        d="M5.5 2.5h6l3 3v11a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M11.5 2.5v3h3M7.5 10h5M7.5 13h5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="size-4 shrink-0">
      <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

/**
 * The admin controls beside a PDF: Remove and, once its area holds more than one, arrows that move it up
 * or down among the others. They stay together when a narrow row wraps.
 */
function DocControls({
  label,
  index,
  count,
  onMove,
  onRemove,
}: {
  label: string;
  index: number;
  count: number;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}) {
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      {count > 1 &&
        ([-1, 1] as const).map((by) => {
          const direction = by < 0 ? "up" : "down";
          return (
            <button
              key={by}
              type="button"
              disabled={index + by < 0 || index + by >= count}
              onClick={() => onMove(by)}
              aria-label={`Move ${label} ${direction}`}
              title={`Move ${direction}`}
              className={arrowCls}
            >
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={by < 0 ? "size-4" : "size-4 rotate-180"}>
                <path d="m5 12 5-5 5 5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          );
        })}
      <button type="button" onClick={onRemove} aria-label={`Remove ${label}`} className={chipCls}>
        Remove
      </button>
    </span>
  );
}

/** A list of PDF download rows. In admin, each row can be replaced, moved or removed, and new ones added at the bottom. */
export function DocDownloadList({
  area,
  typeLabel,
  className,
}: {
  area: DocArea;
  typeLabel: ReactNode;
  className?: string;
}) {
  const { items, editing, add, replace, remove, restore, move } = useDocArea(area);

  return (
    <ul className={className}>
      {items.map(({ key, doc, removed }, index) => (
        <li key={key}>
          {!editing ? (
            <a href={doc.href} target="_blank" rel="noreferrer" download={doc.fileName} className={rowCls}>
              <DocIcon />
              <span className="flex-1 font-semibold text-navy">{doc.label}</span>
              <span className={typeCls}>{typeLabel}</span>
            </a>
          ) : removed ? (
            <div className="flex items-center gap-4 rounded-2xl border border-dashed border-line px-5 py-4">
              <span className="opacity-50">
                <DocIcon />
              </span>
              <span className="flex-1 font-semibold text-navy/50 line-through">{doc.label}</span>
              <span className="text-xs font-semibold uppercase tracking-wider text-sun-deep">Removed</span>
              <button
                type="button"
                onClick={() => restore(key)}
                aria-label={`Undo removing ${doc.label}`}
                className={chipCls}
              >
                Undo
              </button>
            </div>
          ) : (
            // On a narrow screen the controls wrap below the name rather than squeeze it.
            <div className={`${rowCls} flex-wrap`}>
              <PdfButton
                onPick={(file) => replace(key, file)}
                done="Replaced"
                title="Replace this PDF"
                className="flex min-w-0 grow basis-48 cursor-pointer items-center gap-4 text-left"
              >
                <DocIcon />
                <span className="flex-1 font-semibold text-navy">{doc.label}</span>
                <span className={typeCls}>{typeLabel}</span>
              </PdfButton>
              <DocControls
                label={doc.label}
                index={index}
                count={items.length}
                onMove={(by) => move(key, by)}
                onRemove={() => remove(key)}
              />
            </div>
          )}
        </li>
      ))}
      {editing && (
        <li>
          <PdfButton onPick={add} className={`flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 ${dashedCls}`}>
            <PlusIcon /> Add PDF
          </PdfButton>
        </li>
      )}
    </ul>
  );
}

/** One download button per PDF in an area. In admin, each can be replaced, moved or removed, and new ones added below. */
export function DocButtonGroup({
  area,
  prefix,
  variant,
  size,
  className = "",
  groupClassName = "items-start",
}: {
  area: DocArea;
  /** Wording before each PDF's name, such as "Download". */
  prefix: ReactNode;
  variant?: "primary" | "navy" | "ghost" | "ghost-light" | "link";
  size?: "md" | "lg";
  className?: string;
  /** Alignment of the stack once the area holds more than one button. */
  groupClassName?: string;
}) {
  const { items, editing, add, replace, remove, restore, move } = useDocArea(area);
  const groupCls = `flex flex-col gap-3 ${groupClassName}`;

  if (!editing) {
    const buttons = items.map(({ key, doc }) => (
      <ButtonLink key={key} href={doc.href} variant={variant} size={size} className={className} download={doc.fileName}>
        {prefix} {doc.label}
      </ButtonLink>
    ));
    // A lone button stays a bare link, so it sits in the page layout exactly as it did before areas could grow.
    return buttons.length > 1 ? <div className={groupCls}>{buttons}</div> : buttons;
  }

  return (
    <div className={groupCls}>
      {items.map(({ key, doc, removed }, index) => (
        <div key={key} className="flex max-w-full flex-wrap items-center gap-2">
          {removed ? (
            <>
              <span className="rounded-full border border-dashed border-navy/25 px-5 py-2.5 font-semibold text-navy/50 line-through">
                {doc.label}
              </span>
              <button
                type="button"
                onClick={() => restore(key)}
                aria-label={`Undo removing ${doc.label}`}
                className={chipCls}
              >
                Undo
              </button>
            </>
          ) : (
            <>
              <PdfButton
                onPick={(file) => replace(key, file)}
                done="Replaced"
                title="Replace this PDF"
                className={`${pillCls} ${className}`}
              >
                {prefix} {doc.label}
              </PdfButton>
              <DocControls
                label={doc.label}
                index={index}
                count={items.length}
                onMove={(by) => move(key, by)}
                onRemove={() => remove(key)}
              />
            </>
          )}
        </div>
      ))}
      <PdfButton onPick={add} className={pillCls}>
        <PlusIcon /> Add PDF
      </PdfButton>
    </div>
  );
}
