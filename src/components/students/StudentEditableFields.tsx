"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, X, Pencil, StickyNote, CreditCard, Phone } from "lucide-react";
import { formatAmount } from "@/lib/format";
import { useI18n } from "@/lib/i18n/context";

interface Props {
  studentId: string;
  lessonPrice: number;   // kopecks
  groupLessonPrice: number | null;
  notes: string | null;
}

// ── Inline price ───────────────────────────────────────────────────────────────

function PriceField({
  studentId,
  lessonPrice,
  unitLabel = "заняття",
}: { studentId: string; lessonPrice: number; unitLabel?: string }) {
  const { locale, dict } = useI18n();
  const t = dict.students;
  const c = dict.common;

  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(lessonPrice / 100));
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function startEdit() {
    setValue(String(lessonPrice / 100));
    setEditing(true);
    setTimeout(() => { inputRef.current?.focus(); inputRef.current?.select(); }, 0);
  }

  function cancel() {
    setEditing(false);
    setValue(String(lessonPrice / 100));
  }

  async function save() {
    const num = parseFloat(value.replace(",", "."));
    if (isNaN(num) || num < 0) { cancel(); return; }
    setSaving(true);
    try {
      const res = await fetch(`/api/students/${studentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonPrice: num }),
      });
      if (!res.ok) throw new Error();
      toast.success(t.priceUpdated);
      setEditing(false);
      router.refresh();
    } catch {
      toast.error(c.saveError);
    } finally {
      setSaving(false);
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === "Enter") save();
    if (e.key === "Escape") cancel();
  }

  if (editing) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <input
          ref={inputRef}
          type="number"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKey}
          min="0"
          step="50"
          disabled={saving}
          className="w-24 h-7 px-2 text-sm font-semibold border border-primary rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        <span className="text-sm text-muted-foreground">/ {unitLabel}</span>
        <button onClick={save} disabled={saving} className="text-emerald-600 hover:text-emerald-700 transition-colors" title={c.save}>
          <Check className="h-4 w-4" />
        </button>
        <button onClick={cancel} className="text-muted-foreground hover:text-foreground transition-colors" title={c.cancel}>
          <X className="h-4 w-4" />
        </button>
      </span>
    );
  }

  return (
    <button
      onClick={startEdit}
      className="group/price inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 -mx-2 hover:bg-muted/60 transition-colors"
      title={t.clickToChangePrice}
    >
      <span className="text-sm font-semibold text-foreground underline decoration-dashed decoration-muted-foreground/40 underline-offset-2">
        {formatAmount(lessonPrice, locale)}
      </span>
      <span className="text-sm text-muted-foreground">/ {unitLabel}</span>
      <Pencil className="h-3 w-3 text-muted-foreground/0 group-hover/price:text-muted-foreground transition-colors" />
    </button>
  );
}

// ── Inline group price ─────────────────────────────────────────────────────────

export function GroupPriceField({
  studentId,
  groupLessonPrice,
  groupUnitGen = "групового заняття",
}: { studentId: string; groupLessonPrice: number | null; groupUnitGen?: string }) {
  const { locale, dict } = useI18n();
  const t = dict.students;
  const c = dict.common;

  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(groupLessonPrice ? String(groupLessonPrice / 100) : "");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function startEdit() {
    setValue(groupLessonPrice ? String(groupLessonPrice / 100) : "");
    setEditing(true);
    setTimeout(() => { inputRef.current?.focus(); inputRef.current?.select(); }, 0);
  }

  function cancel() {
    setEditing(false);
    setValue(groupLessonPrice ? String(groupLessonPrice / 100) : "");
  }

  async function save() {
    const trimmed = value.trim();
    const num = trimmed ? parseFloat(trimmed.replace(",", ".")) : null;
    if (trimmed && (!num || num <= 0)) { cancel(); return; }
    setSaving(true);
    try {
      const res = await fetch(`/api/students/${studentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupLessonPrice: num }),
      });
      if (!res.ok) throw new Error();
      toast.success(`${t.groupPriceUpdatedPrefix} ${groupUnitGen} ${t.groupPriceUpdatedSuffix}`);
      setEditing(false);
      router.refresh();
    } catch {
      toast.error(c.saveError);
    } finally {
      setSaving(false);
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === "Enter") save();
    if (e.key === "Escape") cancel();
  }

  if (editing) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <input
          ref={inputRef}
          type="number"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKey}
          min="1"
          step="50"
          disabled={saving}
          placeholder={t.notSetPlaceholder}
          className="w-24 h-7 px-2 text-sm font-semibold border border-primary rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        <span className="text-sm text-muted-foreground">/ {c.group}</span>
        <button onClick={save} disabled={saving} className="text-emerald-600 hover:text-emerald-700 transition-colors" title={c.save}>
          <Check className="h-4 w-4" />
        </button>
        <button onClick={cancel} className="text-muted-foreground hover:text-foreground transition-colors" title={c.cancel}>
          <X className="h-4 w-4" />
        </button>
      </span>
    );
  }

  return (
    <button
      onClick={startEdit}
      className="group/gprice inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 -mx-2 hover:bg-muted/60 transition-colors"
      title={`${t.clickToChangePrice} (${groupUnitGen})`}
    >
      <span className="text-sm font-semibold text-foreground underline decoration-dashed decoration-muted-foreground/40 underline-offset-2">
        {groupLessonPrice ? formatAmount(groupLessonPrice, locale) : "—"}
      </span>
      <span className="text-sm text-muted-foreground">/ {c.group}</span>
      <Pencil className="h-3 w-3 text-muted-foreground/0 group-hover/gprice:text-muted-foreground transition-colors" />
    </button>
  );
}

// ── Inline notes ───────────────────────────────────────────────────────────────

function NotesField({ studentId, notes }: { studentId: string; notes: string | null }) {
  const { dict } = useI18n();
  const t = dict.students;
  const c = dict.common;

  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(notes ?? "");
  const [saving, setSaving] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function startEdit() {
    setValue(notes ?? "");
    setEditing(true);
    setTimeout(() => {
      textareaRef.current?.focus();
      const len = textareaRef.current?.value.length ?? 0;
      textareaRef.current?.setSelectionRange(len, len);
    }, 0);
  }

  function cancel() {
    setEditing(false);
    setValue(notes ?? "");
  }

  async function save() {
    setSaving(true);
    try {
      const res = await fetch(`/api/students/${studentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: value.trim() || null }),
      });
      if (!res.ok) throw new Error();
      toast.success(t.notesSaved);
      setEditing(false);
      router.refresh();
    } catch {
      toast.error(c.saveError);
    } finally {
      setSaving(false);
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") save();
    if (e.key === "Escape") cancel();
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <StickyNote className="h-3.5 w-3.5" />
        {t.notesLabel}
      </div>

      {editing ? (
        <div className="space-y-2">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKey}
            disabled={saving}
            rows={4}
            placeholder={t.notesFieldPlaceholder}
            className="w-full rounded-lg border border-primary bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground/50"
          />
          <div className="flex items-center gap-2">
            <button
              onClick={save}
              disabled={saving}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              {saving ? c.saving : c.save}
            </button>
            <button
              onClick={cancel}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1.5"
            >
              {c.cancel}
            </button>
            <span className="ml-auto text-[10px] text-muted-foreground/50">{c.ctrlEnterSave}</span>
          </div>
        </div>
      ) : (
        <button
          onClick={startEdit}
          className="group/notes w-full text-left rounded-lg border border-border/40 bg-muted/20 hover:bg-muted/40 hover:border-border/70 transition-colors px-3 py-2.5 min-h-[72px]"
          title={t.editNotesTitle}
        >
          {notes ? (
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{notes}</p>
              <Pencil className="h-3.5 w-3.5 text-muted-foreground/0 group-hover/notes:text-muted-foreground shrink-0 mt-0.5 transition-colors" />
            </div>
          ) : (
            <div className="flex items-center gap-2 h-full">
              <p className="text-sm text-muted-foreground/50 italic">{t.noNotesPlaceholder}</p>
              <Pencil className="h-3.5 w-3.5 text-muted-foreground/0 group-hover/notes:text-muted-foreground/50 transition-colors" />
            </div>
          )}
        </button>
      )}
    </div>
  );
}

// ── Inline payment details ─────────────────────────────────────────────────────

export function PaymentDetailsField({ studentId, paymentDetails }: { studentId: string; paymentDetails: string | null }) {
  const { dict } = useI18n();
  const t = dict.students;
  const c = dict.common;

  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(paymentDetails ?? "");
  const [saving, setSaving] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function startEdit() {
    setValue(paymentDetails ?? "");
    setEditing(true);
    setTimeout(() => {
      textareaRef.current?.focus();
      const len = textareaRef.current?.value.length ?? 0;
      textareaRef.current?.setSelectionRange(len, len);
    }, 0);
  }

  function cancel() {
    setEditing(false);
    setValue(paymentDetails ?? "");
  }

  async function save() {
    setSaving(true);
    try {
      const res = await fetch(`/api/students/${studentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentDetails: value.trim() || null }),
      });
      if (!res.ok) throw new Error();
      toast.success(t.detailsSaved);
      setEditing(false);
      router.refresh();
    } catch {
      toast.error(c.saveError);
    } finally {
      setSaving(false);
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") save();
    if (e.key === "Escape") cancel();
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <CreditCard className="h-3.5 w-3.5" />
        {t.individualDetailsLabel}
        {paymentDetails && (
          <span className="ml-1 text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">{t.activeBadge}</span>
        )}
      </div>

      {editing ? (
        <div className="space-y-2">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKey}
            disabled={saving}
            rows={3}
            placeholder={t.detailsFieldPlaceholder}
            className="w-full rounded-lg border border-primary bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground/50"
          />
          <div className="flex items-center gap-2">
            <button
              onClick={save}
              disabled={saving}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              {saving ? c.saving : c.save}
            </button>
            <button
              onClick={cancel}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1.5"
            >
              {c.cancel}
            </button>
            <span className="ml-auto text-[10px] text-muted-foreground/50">{c.ctrlEnterSave}</span>
          </div>
        </div>
      ) : (
        <button
          onClick={startEdit}
          className="group/pd w-full text-left rounded-lg border border-border/40 bg-muted/20 hover:bg-muted/40 hover:border-border/70 transition-colors px-3 py-2.5 min-h-[56px]"
          title={t.editDetailsTitle}
        >
          {paymentDetails ? (
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{paymentDetails}</p>
              <Pencil className="h-3.5 w-3.5 text-muted-foreground/0 group-hover/pd:text-muted-foreground shrink-0 mt-0.5 transition-colors" />
            </div>
          ) : (
            <div className="flex items-center gap-2 h-full">
              <p className="text-sm text-muted-foreground/50 italic">{t.noDetailsPlaceholder}</p>
              <Pencil className="h-3.5 w-3.5 text-muted-foreground/0 group-hover/pd:text-muted-foreground/50 transition-colors" />
            </div>
          )}
        </button>
      )}
    </div>
  );
}

// ── Inline phone ───────────────────────────────────────────────────────────────

export function PhoneField({ studentId, phone }: { studentId: string; phone: string | null }) {
  const { dict } = useI18n();
  const t = dict.students;
  const c = dict.common;

  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(phone ?? "");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function startEdit() {
    setValue(phone ?? "");
    setEditing(true);
    setTimeout(() => { inputRef.current?.focus(); inputRef.current?.select(); }, 0);
  }

  function cancel() {
    setEditing(false);
    setValue(phone ?? "");
  }

  async function save() {
    setSaving(true);
    try {
      const res = await fetch(`/api/students/${studentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: value.trim() || null }),
      });
      if (!res.ok) throw new Error();
      toast.success(t.phoneSaved);
      setEditing(false);
      router.refresh();
    } catch {
      toast.error(c.saveError);
    } finally {
      setSaving(false);
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === "Enter") save();
    if (e.key === "Escape") cancel();
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <Phone className="h-3.5 w-3.5" />
        {t.phoneLabel}
      </div>

      {editing ? (
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="tel"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKey}
            disabled={saving}
            placeholder="+380 99 000 00 00"
            className="flex-1 h-9 rounded-lg border border-primary bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground/50"
          />
          <button onClick={save} disabled={saving} className="text-emerald-600 hover:text-emerald-700 transition-colors" title={c.save}>
            <Check className="h-4 w-4" />
          </button>
          <button onClick={cancel} className="text-muted-foreground hover:text-foreground transition-colors" title={c.cancel}>
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : phone ? (
        <div className="group/phone flex items-center justify-between gap-2 rounded-lg border border-border/40 bg-muted/20 hover:border-border/70 transition-colors px-3 py-2.5">
          <a
            href={`tel:${phone.replace(/\s/g, "")}`}
            className="flex items-center gap-2 text-sm text-foreground hover:text-primary hover:underline"
            title={t.callTitle}
          >
            <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            {phone}
          </a>
          <button
            onClick={startEdit}
            className="text-muted-foreground/0 group-hover/phone:text-muted-foreground hover:text-foreground transition-colors shrink-0"
            title={t.editPhoneTitle}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <button
          onClick={startEdit}
          className="group/phone w-full text-left rounded-lg border border-border/40 bg-muted/20 hover:bg-muted/40 hover:border-border/70 transition-colors px-3 py-2.5 flex items-center gap-2"
          title={t.addPhoneTitle}
        >
          <p className="text-sm text-muted-foreground/50 italic">{t.noPhonePlaceholder}</p>
          <Pencil className="h-3.5 w-3.5 text-muted-foreground/0 group-hover/phone:text-muted-foreground/50 transition-colors" />
        </button>
      )}
    </div>
  );
}

export function StudentEditableFields({ studentId, lessonPrice, notes }: Props) {
  return { PriceField: () => <PriceField studentId={studentId} lessonPrice={lessonPrice} />,
           NotesField: () => <NotesField studentId={studentId} notes={notes} /> };
}

export { PriceField, NotesField };
