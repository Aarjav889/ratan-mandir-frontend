"use client";

import { useEffect, useRef } from "react";

// Simple contentEditable editor (document.execCommand is deprecated but
// universally supported and avoids a heavy editor dependency). The backend
// sanitises the HTML again on save.

const toolBtn =
  "min-w-[44px] h-11 rounded-lg border border-[#D9C9A3] bg-card px-3 text-sm font-bold text-ink hover:bg-ivoryDeep";

export default function RichTextEditor({
  initialHtml,
  onChange,
}: {
  initialHtml: string;
  onChange: (html: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.innerHTML = initialHtml;
    // Only seed once on mount; later edits live in the DOM.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emit = () => onChange(ref.current?.innerHTML ?? "");

  const run = (command: string, value?: string) => {
    ref.current?.focus();
    document.execCommand(command, false, value);
    emit();
  };

  const closestNote = (): HTMLElement | null => {
    const sel = window.getSelection();
    let node: Node | null = sel?.anchorNode ?? null;
    while (node && node !== ref.current) {
      if (node instanceof HTMLElement && node.tagName === "DIV" && node.classList.contains("note")) return node;
      node = node.parentNode;
    }
    return null;
  };

  const toggleNote = () => {
    ref.current?.focus();
    const existing = closestNote();
    if (existing) {
      document.execCommand("formatBlock", false, "p");
    } else {
      document.execCommand("formatBlock", false, "div");
      const sel = window.getSelection();
      let node: Node | null = sel?.anchorNode ?? null;
      while (node && node !== ref.current) {
        if (node instanceof HTMLElement && node.tagName === "DIV") {
          node.classList.add("note");
          break;
        }
        node = node.parentNode;
      }
    }
    emit();
  };

  const addLink = () => {
    const url = window.prompt("Link address (https://...)");
    if (url && /^(https?:\/\/|mailto:|\/)/i.test(url.trim())) run("createLink", url.trim());
  };

  // mousedown preventDefault keeps the text selection while pressing a button.
  const keep = (e: React.MouseEvent) => e.preventDefault();

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2" role="toolbar" aria-label="Formatting">
        <button type="button" className={toolBtn} onMouseDown={keep} onClick={() => run("formatBlock", "h2")}>
          Heading
        </button>
        <button type="button" className={toolBtn} onMouseDown={keep} onClick={() => run("bold")}>
          Bold
        </button>
        <button type="button" className={toolBtn} onMouseDown={keep} onClick={() => run("italic")}>
          Italic
        </button>
        <button type="button" className={toolBtn} onMouseDown={keep} onClick={() => run("insertUnorderedList")}>
          List
        </button>
        <button type="button" className={toolBtn} onMouseDown={keep} onClick={addLink}>
          Link
        </button>
        <button type="button" className={toolBtn} onMouseDown={keep} onClick={toggleNote}>
          Note box
        </button>
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Article"
        onInput={emit}
        onBlur={emit}
        className="journal-body min-h-[320px] rounded-[10px] border border-[#D9C9A3] bg-white px-3.5 py-3 text-[15px] leading-[1.7] outline-none focus:border-gold"
      />
    </div>
  );
}
