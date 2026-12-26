"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatAmount, formatAmountWhole } from "@/lib/format";
import Link from "next/link";
import { Popover } from "@base-ui/react/popover";
import { RefreshCw, Users, ArrowDownLeft, Check, X, ChevronDown, MessageSquare, Search } from "lucide-react";
import { GuideButton } from "@/components/layout/GuideButton";
import { getLessonNouns, DEFAULT_LESSON_NOUN_KEY, resolveLessonNoun } from "@/lib/lesson-noun";
import { useI18n } from "@/lib/i18n/context";
import { intlLocale } from "@/lib/i18n/types";

interface ActiveClient {
  id: string;
  name: string;
  offset: number;
  offsetFormatted: string;
  lessonPrice: number;
  conductedCount: number;
  totalOwed: number;
  totalPaid: number;
  computedBalance: number;
  balanceAdjustmentKopecks: number;
  credit: number;
  debt: number;
  openRequestCount: number;
  openRequestTotal: number;
}

interface StudentOption {
  id: string;
  name: string;
  offsetFormatted: string;
}

interface TxItem {
  id: string;
  studentId: string | null;
  studentName: string;
  amountReceived: number;
  amountReal: number;
  confirmedAt: string;
  source: string;
  isIgnored: boolean;
  notes?: string | null;
}

interface PaymentsData {
  clients: ActiveClient[];
  allStudents: StudentOption[];
  transactions: TxItem[];
  bankConnected: boolean;
}

// ── Inline balance editor ──────────────────────────────────────────────────────

interface BalanceCellProps {
  client: ActiveClient;
  onSaved: (updated: ActiveClient) => void;
}

function BalanceCell({ client, onSaved }: BalanceCellProps) {
  const { locale, dict } = useI18n();
  const t = dict.payments;
  const c = dict.common;

  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const effectiveBalance = client.credit > 0 ? client.credit : -client.debt;

  function startEdit() {
    setValue((effectiveBalance / 100).toFixed(2));
    setEditing(true);
    setTimeout(() => inputRef.current?.select(), 0);
  }

  function cancel() {
    setEditing(false);
    setValue("");
  }

  async function save() {
    const amount = parseFloat(value.replace(",", "."));
    if (isNaN(amount)) {
      toast.error(t.invalidAmount);
      return;
    }
    const desiredKopecks = Math.round(amount * 100);
    const newAdjustment = desiredKopecks - client.computedBalance;

    setSaving(true);
    try {
      const res = await fetch(`/api/students/${client.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ balanceAdjustmentKopecks: newAdjustment }),
      });
      if (!res.ok) throw new Error();

      const newEffective = client.computedBalance + newAdjustment;
      const updated: ActiveClient = {
        ...client,
        balanceAdjustmentKopecks: newAdjustment,
        credit: newEffective > 0 ? newEffective : 0,
        debt: newEffective < 0 ? -newEffective : 0,
      };
      onSaved(updated);
      setEditing(false);
      setValue("");
      toast.success(t.balanceUpdated);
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
      <div className="flex items-center justify-end gap-1">
        <input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKey}
          placeholder="0.00"
          className="w-28 h-7 text-right text-sm border border-primary rounded px-2 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
          disabled={saving}
        />
        <button onClick={save} disabled={saving} className="p-1 rounded text-emerald-600 hover:bg-emerald-50 transition-colors">
          <Check className="h-3.5 w-3.5" />
        </button>
        <button onClick={cancel} disabled={saving} className="p-1 rounded text-muted-foreground hover:bg-muted transition-colors">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={startEdit}
      className="w-full text-right group"
      title={t.balanceTooltip}
    >
      {client.credit > 0 ? (
        <span className="text-[1.2em] font-semibold leading-none text-emerald-600 group-hover:underline decoration-dashed underline-offset-2">
          +{formatAmountWhole(client.credit, locale)}
        </span>
      ) : client.debt > 0 ? (
        <span className="text-[1.2em] font-semibold leading-none text-destructive group-hover:underline decoration-dashed underline-offset-2">
          −{formatAmountWhole(client.debt, locale)}
        </span>
      ) : (
        <span className="text-muted-foreground/30 group-hover:text-primary group-hover:font-bold transition-colors text-lg leading-none">+</span>
      )}
    </button>
  );
}

// ── Inline price cell ──────────────────────────────────────────────────────────

function PriceCell({ client, bankConnected, onSaved }: { client: ActiveClient; bankConnected: boolean; onSaved: (updated: ActiveClient) => void }) {
  const { locale, dict } = useI18n();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const displayKopecks = bankConnected ? client.lessonPrice + client.offset : client.lessonPrice;

  function startEdit() {
    setValue(String(Math.floor(client.lessonPrice / 100)));
    setEditing(true);
    setTimeout(() => inputRef.current?.select(), 0);
  }

  function cancel() { setEditing(false); }

  async function save() {
    const num = parseInt(value, 10);
    if (isNaN(num) || num < 0) { cancel(); return; }
    setSaving(true);
    try {
      const res = await fetch(`/api/students/${client.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonPrice: num }),
      });
      if (!res.ok) throw new Error();
      onSaved({ ...client, lessonPrice: num * 100 });
      toast.success(dict.students.priceUpdated);
      setEditing(false);
    } catch {
      toast.error(dict.common.saveError);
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
      <div className="flex items-center justify-end gap-1">
        <input
          ref={inputRef}
          type="number"
          min="0"
          step="1"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKey}
          className="w-20 h-7 text-right text-sm border border-primary rounded px-2 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
          disabled={saving}
        />
        <button onClick={save} disabled={saving} className="p-1 rounded text-emerald-600 hover:bg-emerald-50 transition-colors">
          <Check className="h-3.5 w-3.5" />
        </button>
        <button onClick={cancel} disabled={saving} className="p-1 rounded text-muted-foreground hover:bg-muted transition-colors">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <button onClick={startEdit} className="w-full text-right group" title={dict.payments.clickToEdit}>
      <span className="font-medium tabular-nums group-hover:underline decoration-dashed underline-offset-2">
        {formatAmount(displayKopecks, locale)}
      </span>
    </button>
  );
}

// ── Request cell ──────────────────────────────────────────────────────────────

function RequestCell({ client, onSaved }: { client: ActiveClient; onSaved: (updated: ActiveClient) => void }) {
  const { locale, dict } = useI18n();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function startEdit() {
    setValue(client.openRequestTotal > 0 ? String(Math.round(client.openRequestTotal / 100)) : "");
    setEditing(true);
    setTimeout(() => inputRef.current?.select(), 0);
  }

  function cancel() { setEditing(false); setValue(""); }

  async function save() {
    const amount = parseFloat(value.replace(",", "."));
    const amountKopecks = isNaN(amount) || amount <= 0 ? 0 : Math.round(amount * 100);
    setSaving(true);
    try {
      await fetch("/api/payments/request", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: client.id }),
      });

      if (amountKopecks > 0) {
        const res = await fetch("/api/payments/request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ studentId: client.id, amountBase: amount, silent: true }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          toast.error(err.error ?? dict.students.requestCreateError);
          setSaving(false);
          return;
        }
      }

      onSaved({ ...client, openRequestCount: amountKopecks > 0 ? 1 : 0, openRequestTotal: amountKopecks });
      setEditing(false);
      setValue("");
      toast.success(amountKopecks > 0 ? dict.payments.requestUpdated : dict.payments.requestsCancelled);
    } catch {
      toast.error(dict.common.error);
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
      <div className="flex items-center justify-end gap-1">
        <input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKey}
          placeholder="0"
          className="w-24 h-7 text-right text-sm border border-primary rounded px-2 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
          disabled={saving}
        />
        <button onClick={save} disabled={saving} className="p-1 rounded text-emerald-600 hover:bg-emerald-50 transition-colors">
          <Check className="h-3.5 w-3.5" />
        </button>
        <button onClick={cancel} disabled={saving} className="p-1 rounded text-muted-foreground hover:bg-muted transition-colors">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <button onClick={startEdit} className="w-full text-right group" title={dict.payments.clickToEdit}>
      {client.openRequestCount > 0 ? (
        <span className="font-semibold text-amber-600 tabular-nums group-hover:underline decoration-dashed underline-offset-2">
          {formatAmountWhole(client.openRequestTotal, locale)}
          {client.openRequestCount > 1 && (
            <span className="text-xs font-normal text-muted-foreground ml-1">×{client.openRequestCount}</span>
          )}
        </span>
      ) : (
        <span className="text-muted-foreground/30 group-hover:text-primary group-hover:font-bold transition-colors text-lg leading-none">+</span>
      )}
    </button>
  );
}

// ── Credit-to-client popover for ignored transactions ─────────────────────────

interface CreditClientPopoverProps {
  tx: TxItem;
  students: StudentOption[];
  bankConnected: boolean;
  disabled?: boolean;
  onAssign: (tx: TxItem, student: StudentOption) => void;
}

function CreditClientPopover({
  tx,
  students,
  bankConnected,
  disabled,
  onAssign,
}: CreditClientPopoverProps) {
  const { locale, dict } = useI18n();
  const t = dict.payments;
  const dateLoc = intlLocale(locale);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const showSearch = students.length > 5;
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = normalizedQuery
    ? students.filter(
        (s) =>
          s.name.toLowerCase().includes(normalizedQuery) ||
          s.offsetFormatted.toLowerCase().includes(normalizedQuery)
      )
    : students;

  const suggested = tx.studentId ? filtered.find((s) => s.id === tx.studentId) ?? null : null;
  const others = filtered
    .filter((s) => s.id !== suggested?.id)
    .sort((a, b) => a.name.localeCompare(b.name, dateLoc));

  const ordered = suggested ? [suggested, ...others] : others;

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) setQuery("");
  }

  function handleSelect(student: StudentOption) {
    setOpen(false);
    setQuery("");
    onAssign(tx, student);
  }

  function handleListKeyDown(e: React.KeyboardEvent) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>("button[data-student-item]");
    if (!buttons || buttons.length === 0) return;
    e.preventDefault();
    const list = Array.from(buttons);
    const activeIndex = list.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown") {
      const next = activeIndex < 0 ? 0 : (activeIndex + 1) % list.length;
      list[next].focus();
    } else {
      const prev = activeIndex <= 0 ? list.length - 1 : activeIndex - 1;
      list[prev].focus();
    }
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger
        type="button"
        disabled={disabled}
        className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-md transition-colors whitespace-nowrap border text-emerald-600 border-emerald-200 hover:bg-emerald-50 hover:border-emerald-300 data-[popup-open]:bg-emerald-50 data-[popup-open]:border-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 disabled:opacity-50"
      >
        <span>{t.assignTx}</span>
        <ChevronDown
          className={`h-3 w-3 opacity-75 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          side="bottom"
          align="end"
          sideOffset={6}
          collisionPadding={8}
          className="isolate z-50"
        >
          <Popover.Popup
            initialFocus={(openType) =>
              showSearch && openType !== "touch"
                ? searchRef.current
                : openType === "keyboard"
            }
            onKeyDown={handleListKeyDown}
            className="w-64 max-w-[calc(100vw-1rem)] rounded-lg border border-border bg-popover text-popover-foreground shadow-lg ring-1 ring-foreground/5 outline-none overflow-hidden origin-(--transform-origin) duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
          >
            <div className="px-3 py-2 border-b border-border/60 bg-muted/30 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">{t.assignTxTitle}</span>
              <span className="text-xs font-semibold text-emerald-600 tabular-nums">
                +{formatAmount(tx.amountReal, locale)}
              </span>
            </div>

            {showSearch && (
              <div className="p-2 border-b border-border/50">
                <div className="relative">
                  <Search
                    className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && ordered.length === 1) {
                        e.preventDefault();
                        handleSelect(ordered[0]);
                      }
                    }}
                    placeholder={t.assignSearchPlaceholder}
                    className="w-full h-8 rounded-md border border-input bg-background pl-8 pr-2.5 text-xs outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>
            )}

            <div ref={listRef} className="max-h-60 overflow-y-auto p-1">
              {ordered.length === 0 ? (
                <p className="px-2.5 py-4 text-center text-xs text-muted-foreground">
                  {t.assignNoClients}
                </p>
              ) : (
                ordered.map((student, idx) => {
                  const isSuggested = suggested?.id === student.id;
                  const showDividerAfter = isSuggested && others.length > 0;
                  return (
                    <div key={student.id}>
                      <button
                        type="button"
                        data-student-item=""
                        onClick={() => handleSelect(student)}
                        className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-left text-sm hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground focus-visible:outline-none transition-colors"
                      >
                        <span className="min-w-0 flex items-center gap-1.5">
                          <span className="truncate font-medium">{student.name}</span>
                          {isSuggested && tx.notes && (
                            <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              {t.assignSuggestedHint}
                            </span>
                          )}
                        </span>
                        {bankConnected && (
                          <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                            {student.offsetFormatted}
                          </span>
                        )}
                      </button>
                      {showDividerAfter && idx === 0 && (
                        <hr aria-hidden="true" className="my-1 border-0 h-px bg-border/60" />
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function PaymentsPage() {
  const { locale, dict } = useI18n();
  const t = dict.payments;
  const c = dict.common;

  const [data, setData] = useState<PaymentsData>({ clients: [], allStudents: [], transactions: [], bankConnected: false });
  const [loading, setLoading] = useState(true);
  const [polling, setPolling] = useState(false);
  const [savingTxId, setSavingTxId] = useState<string | null>(null);

  const [msgOpen, setMsgOpen] = useState(false);
  const [paymentDetails, setPaymentDetails] = useState("");
  const [postLessonNote, setPostLessonNote] = useState("");
  const [lessonNoun, setLessonNoun] = useState(DEFAULT_LESSON_NOUN_KEY);
  const [savingMsg, setSavingMsg] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const noun = resolveLessonNoun(lessonNoun, locale);
  const nounsList = getLessonNouns(locale);
  const dateLoc = intlLocale(locale);

  useEffect(() => {
    fetch("/api/teachers")
      .then((r) => r.json())
      .then((d) => {
        if (d) {
          setPaymentDetails(d.paymentDetails ?? "");
          setPostLessonNote(d.postLessonNote ?? "");
          setLessonNoun(d.lessonNoun ?? DEFAULT_LESSON_NOUN_KEY);
        }
        setSettingsLoaded(true);
      })
      .catch(() => setSettingsLoaded(true));
  }, []);

  async function saveMessage(e: React.FormEvent) {
    e.preventDefault();
    setSavingMsg(true);
    try {
      const res = await fetch("/api/teachers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentDetails, postLessonNote, lessonNoun }),
      });
      if (!res.ok) throw new Error();
      toast.success(t.msgSaved);
    } catch {
      toast.error(c.saveError);
    } finally {
      setSavingMsg(false);
    }
  }

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/payments");
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/payments")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => { if (active && json) setData(json); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function updateClient(updated: ActiveClient) {
    setData((prev) => ({
      ...prev,
      clients: prev.clients.map((cl) => (cl.id === updated.id ? updated : cl)),
    }));
  }

  async function excludeTransaction(tx: TxItem) {
    setSavingTxId(tx.id);
    setData((prev) => ({
      ...prev,
      transactions: prev.transactions.map((item) =>
        item.id === tx.id ? { ...item, isIgnored: true } : item
      ),
    }));
    try {
      const res = await fetch(`/api/payments/${tx.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isIgnored: true }),
      });
      if (!res.ok) throw new Error();
      const fresh = await fetch("/api/payments");
      if (fresh.ok) {
        const freshData = await fresh.json();
        setData(freshData);
      }
      toast.success(t.txExcluded);
    } catch {
      setData((prev) => ({
        ...prev,
        transactions: prev.transactions.map((item) =>
          item.id === tx.id ? tx : item
        ),
      }));
      toast.error(c.error);
    } finally {
      setSavingTxId(null);
    }
  }

  async function assignTransaction(tx: TxItem, student: StudentOption) {
    setSavingTxId(tx.id);
    setData((prev) => ({
      ...prev,
      transactions: prev.transactions.map((item) =>
        item.id === tx.id
          ? { ...item, isIgnored: false, studentId: student.id, studentName: student.name, notes: null }
          : item
      ),
    }));
    try {
      const res = await fetch(`/api/payments/${tx.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: student.id, isIgnored: false }),
      });
      if (!res.ok) throw new Error();
      const fresh = await fetch("/api/payments");
      if (fresh.ok) {
        const freshData = await fresh.json();
        setData(freshData);
      }
      toast.success(`${t.txCreditedPrefix} ${student.name}`);
    } catch {
      setData((prev) => ({
        ...prev,
        transactions: prev.transactions.map((item) =>
          item.id === tx.id ? tx : item
        ),
      }));
      toast.error(c.error);
    } finally {
      setSavingTxId(null);
    }
  }

  async function poll() {
    setPolling(true);
    try {
      const res = await fetch("/api/payments/poll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const result = await res.json();
      if (result.matched > 0) {
        toast.success(`${t.foundPaymentsPrefix} ${result.matched}`);
      } else {
        toast.info(t.noNewPayments);
      }
      await loadData();
    } finally {
      setPolling(false);
    }
  }

  const { clients, allStudents, transactions, bankConnected } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t.title}</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {t.subtitle}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {bankConnected && (
            <Button size="sm" variant="outline" onClick={() => poll()} disabled={polling}>
              <RefreshCw className={`h-4 w-4 mr-2 ${polling ? "animate-spin" : ""}`} />
              {t.checkBtn}
            </Button>
          )}
          <GuideButton />
        </div>
      </div>

      {/* Warning: no payment details */}
      {settingsLoaded && !paymentDetails && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <span className="text-sm text-amber-800">
            ⚠️ {t.noDetailsWarning}
          </span>
        </div>
      )}

      {/* Student message editor */}
      <div className="border border-border/50 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setMsgOpen((o) => !o)}
          className="w-full flex items-center gap-3 px-5 py-4 bg-card hover:bg-muted/40 transition-colors text-left"
        >
          <MessageSquare className="h-4 w-4 text-muted-foreground shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">{t.msgEditorPrefix} {noun.gen}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t.msgEditorSubPrefix} {noun.gen}
            </p>
          </div>
          <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform shrink-0 ${msgOpen ? "rotate-180" : ""}`} />
        </button>

        {msgOpen && (
          <div className="border-t border-border/50 bg-card px-5 py-5">
            <form onSubmit={saveMessage} className="space-y-5">
              <div className="space-y-2">
                <div className="flex gap-3 items-start">
                  <span className="text-xs text-muted-foreground font-mono mt-2.5 w-4 shrink-0">1</span>
                  <div className="flex-1 rounded-lg bg-muted/50 border border-border/40 px-3 py-2.5 text-sm text-foreground leading-7">
                    {t.msgLine1Before}{" "}
                    <select
                      value={noun.key === "custom" ? lessonNoun : noun.key}
                      onChange={(e) => setLessonNoun(e.target.value)}
                      title={t.msgNounTitle}
                      className="inline-block rounded-md border border-input bg-white dark:bg-background px-2 py-0.5 text-sm font-semibold text-primary focus:outline-none focus:ring-2 focus:ring-primary/30 align-baseline"
                    >
                      {noun.key === "custom" && <option value={lessonNoun}>{lessonNoun}</option>}
                      {nounsList.map((n) => (
                        <option key={n.key} value={n.key}>{n.acc}</option>
                      ))}
                    </select>{" "}
                    {t.msgLine1Mid}{" "}
                    <span className="font-semibold text-primary">{t.msgLine1Sum}</span> {t.msgLine1After}
                  </div>
                </div>

                <div className="flex gap-3 items-start">
                  <span className="text-xs text-muted-foreground font-mono mt-2.5 w-4 shrink-0">2</span>
                  <textarea
                    value={paymentDetails}
                    onChange={(e) => setPaymentDetails(e.target.value)}
                    rows={2}
                    placeholder="4444 1111 2222 3333"
                    className="flex-1 rounded-lg border border-input bg-white dark:bg-background px-3 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground/50"
                  />
                </div>

                <div className="flex gap-3 items-start">
                  <span className="text-xs text-muted-foreground font-mono mt-2.5 w-4 shrink-0">3</span>
                  {bankConnected ? (
                    <div className="flex-1 rounded-lg bg-muted/50 border border-border/40 px-3 py-2.5 text-sm font-bold text-foreground">
                      {t.msgLine3Text}
                    </div>
                  ) : (
                    <div className="flex-1 rounded-lg bg-muted/20 border border-dashed border-border/50 px-3 py-2.5 text-sm">
                      <span className="text-muted-foreground/60 line-through">
                        {t.msgLine3Text}
                      </span>
                      <span className="mt-1.5 block text-xs text-amber-700">
                        {t.msgLine3Inactive}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex gap-3 items-start">
                  <span className="text-xs text-muted-foreground font-mono mt-2.5 w-4 shrink-0">4</span>
                  <Input
                    value={postLessonNote}
                    onChange={(e) => setPostLessonNote(e.target.value)}
                    placeholder={t.msgLine4Placeholder}
                    className="flex-1 bg-white dark:bg-background"
                  />
                </div>
              </div>

              <Button type="submit" disabled={savingMsg}>
                {savingMsg ? c.saving : t.saveMsgBtn}
              </Button>
            </form>
          </div>
        )}
      </div>

      {/* Active clients table */}
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-base">{t.activeClientsTitle}</CardTitle>
            {!loading && (
              <span className="ml-auto text-xs text-muted-foreground">
                {clients.length === 1
                  ? t.oneClient
                  : `${clients.length} ${t.manyClientsSuffix}`}
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <p className="text-sm text-muted-foreground px-6 pb-6">{c.loadingEllipsis}</p>
          ) : clients.length === 0 ? (
            <p className="text-sm text-muted-foreground px-6 pb-6">
              {t.noActivePrefix} {noun.genPl} {t.noActiveSuffix}
            </p>
          ) : (
            <>
              <div className="sm:hidden divide-y divide-border/30">
                {clients.map((cl) => (
                  <div key={cl.id} className="px-4 py-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <Link href={`/dashboard/students/${cl.id}`} className="font-medium hover:text-primary hover:underline underline-offset-2 transition-colors">{cl.name}</Link>
                      <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded text-muted-foreground">{cl.offsetFormatted}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                      <div>
                        <p className="mb-1">{t.priceCol} ✎</p>
                        <PriceCell client={cl} bankConnected={bankConnected} onSaved={updateClient} />
                      </div>
                      <div>
                        <p className="mb-1">{t.balanceCol} ✎</p>
                        <BalanceCell client={cl} onSaved={updateClient} />
                      </div>
                      <div>
                        <p className="mb-1">{t.requestShort} ✎</p>
                        <RequestCell client={cl} onSaved={updateClient} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/40 bg-muted/30">
                      <th className="px-4 py-2.5 text-left font-medium text-muted-foreground text-xs w-16">ID</th>
                      <th className="px-4 py-2.5 text-left font-medium text-muted-foreground text-xs">{t.clientCol}</th>
                      <th className="px-4 py-2.5 text-right font-medium text-muted-foreground text-xs w-36">{t.priceCol} ✎</th>
                      <th className="px-4 py-2.5 text-right font-medium text-muted-foreground text-xs w-40">{t.balanceCol} ✎</th>
                      <th className="px-4 py-2.5 text-right font-medium text-muted-foreground text-xs w-40">{t.requestCol}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clients.map((cl) => (
                      <tr key={cl.id} className="border-b border-border/30 last:border-0 hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3">
                          <span className="font-mono text-xs font-semibold bg-muted px-2 py-0.5 rounded text-muted-foreground">{cl.offsetFormatted}</span>
                        </td>
                        <td className="px-4 py-3">
                          <Link href={`/dashboard/students/${cl.id}`} className="font-medium hover:text-primary hover:underline underline-offset-2 transition-colors">
                            {cl.name}
                          </Link>
                        </td>
                        <td className="px-4 py-3"><PriceCell client={cl} bankConnected={bankConnected} onSaved={updateClient} /></td>
                        <td className="px-4 py-3"><BalanceCell client={cl} onSaved={updateClient} /></td>
                        <td className="px-4 py-3"><RequestCell client={cl} onSaved={updateClient} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Transaction history */}
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <ArrowDownLeft className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-base">{t.txTitle}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <p className="text-sm text-muted-foreground px-6 pb-6">{c.loadingEllipsis}</p>
          ) : transactions.length === 0 ? (
            <p className="text-sm text-muted-foreground px-6 pb-6">
              {t.noTx}
            </p>
          ) : (
            <>
              <div className="sm:hidden divide-y divide-border/30">
                {transactions.map((tx) => (
                  <div key={tx.id} className={`px-4 py-3 flex items-center justify-between gap-3 ${tx.isIgnored ? "opacity-50" : ""}`}>
                    <div className="min-w-0">
                      <p className={`text-sm font-medium truncate ${tx.isIgnored ? "line-through text-muted-foreground" : ""}`}>{tx.studentName}</p>
                      {tx.isIgnored && tx.notes && <p className="text-xs text-amber-600">{tx.notes}</p>}
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {new Date(tx.confirmedAt).toLocaleString(dateLoc, { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-sm font-semibold ${tx.isIgnored ? "text-muted-foreground" : "text-emerald-600"}`}>
                        +{formatAmount(tx.amountReal, locale)}
                      </span>
                      {tx.isIgnored ? (
                        <CreditClientPopover
                          tx={tx}
                          students={allStudents}
                          bankConnected={bankConnected}
                          disabled={savingTxId === tx.id}
                          onAssign={assignTransaction}
                        />
                      ) : (
                        <button
                          type="button"
                          disabled={savingTxId === tx.id}
                          onClick={() => excludeTransaction(tx)}
                          className="text-xs px-2 py-1 rounded-md transition-colors whitespace-nowrap border text-muted-foreground border-border hover:text-destructive hover:border-destructive/40 hover:bg-destructive/5 disabled:opacity-50"
                        >
                          {t.notPaymentTx}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/40 bg-muted/30">
                      <th className="px-4 py-2.5 text-left font-medium text-muted-foreground text-xs">{t.dateTimeCol}</th>
                      <th className="px-4 py-2.5 text-left font-medium text-muted-foreground text-xs">{t.clientCol}</th>
                      <th className="px-4 py-2.5 text-right font-medium text-muted-foreground text-xs w-36">{t.amountCol}</th>
                      <th className="px-4 py-2.5 w-32" />
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => (
                      <tr key={tx.id} className={`border-b border-border/30 last:border-0 transition-colors ${tx.isIgnored ? "bg-muted/30 opacity-60 hover:opacity-80" : "hover:bg-muted/20"}`}>
                        <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                          {new Date(tx.confirmedAt).toLocaleString(dateLoc, { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`font-medium ${tx.isIgnored ? "line-through text-muted-foreground" : ""}`}>{tx.studentName}</span>
                          {tx.isIgnored && tx.notes && <p className="text-xs text-amber-600 mt-0.5">{tx.notes}</p>}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className={`font-semibold ${tx.isIgnored ? "text-muted-foreground" : "text-emerald-600"}`}>+{formatAmount(tx.amountReal, locale)}</span>
                        </td>
                        <td className="px-3 py-3 text-right">
                          {tx.isIgnored ? (
                            <CreditClientPopover
                              tx={tx}
                              students={allStudents}
                              bankConnected={bankConnected}
                              disabled={savingTxId === tx.id}
                              onAssign={assignTransaction}
                            />
                          ) : (
                            <button
                              type="button"
                              disabled={savingTxId === tx.id}
                              onClick={() => excludeTransaction(tx)}
                              className="text-xs px-2 py-1 rounded-md transition-colors border whitespace-nowrap text-muted-foreground border-border hover:text-destructive hover:border-destructive/40 hover:bg-destructive/5 disabled:opacity-50"
                            >
                              {t.notPaymentTx}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
