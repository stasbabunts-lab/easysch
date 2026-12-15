"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Pencil, Archive, CreditCard, AlertCircle } from "lucide-react";
import { formatAmount } from "@/lib/format";
import { useI18n } from "@/lib/i18n/context";

interface Student {
  id: string;
  name: string;
  lessonPrice: number;
  paymentOffset: number;
  notes?: string | null;
}

export function StudentActions({
  student,
  hasPaymentDetails,
  bankConnected,
  noun = { nom: "заняття", gen: "заняття", plural: "заняття", eachGen: "кожного заняття" },
}: {
  student: Student;
  hasPaymentDetails: boolean;
  bankConnected: boolean;
  noun?: { nom: string; gen: string; plural: string; eachGen: string };
}) {
  const { locale, dict } = useI18n();
  const t = dict.students;
  const c = dict.common;

  const router = useRouter();
  const [payDialog, setPayDialog] = useState(false);
  const [editDialog, setEditDialog] = useState(false);
  const [loading, setLoading] = useState(false);

  async function createPaymentRequest(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/payments/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId: student.id,
        amountBase: fd.get("amount"),
        description: fd.get("description"),
      }),
    });
    setLoading(false);
    if (res.ok) {
      const req = await res.json();
      const uniqueAmount = formatAmount(req.amountTotal, locale);
      toast.success(`${t.requestCreatedPrefix} ${uniqueAmount}`);
      setPayDialog(false);
      router.refresh();
    } else {
      toast.error(t.requestCreateError);
    }
  }

  async function editStudent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const res = await fetch(`/api/students/${student.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"),
        lessonPrice: fd.get("lessonPrice"),
        notes: fd.get("notes"),
      }),
    });
    setLoading(false);
    if (res.ok) {
      toast.success(t.dataUpdated);
      setEditDialog(false);
      router.refresh();
    } else {
      toast.error(c.error);
    }
  }

  async function archiveStudent() {
    if (!confirm(
      `${t.archiveConfirm1} "${student.name}"?\n\n${t.archiveConfirm2}${noun.plural}${t.archiveConfirm3}`
    )) return;
    const res = await fetch(`/api/students/${student.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isArchived: true }),
    });
    if (res.ok) {
      toast.success(t.archivedToast);
      router.push("/dashboard/students");
    } else {
      toast.error(t.archiveError);
    }
  }

  return (
    <div className="flex gap-2 shrink-0">
      <Button
        size="sm"
        variant="secondary"
        onClick={() => {
          if (!hasPaymentDetails) {
            toast.error(t.needDetailsError);
            return;
          }
          setPayDialog(true);
        }}
        title={!hasPaymentDetails ? t.needDetailsTitle : undefined}
      >
        {!hasPaymentDetails && <AlertCircle className="h-4 w-4 mr-2 text-amber-500" />}
        {hasPaymentDetails && <CreditCard className="h-4 w-4 mr-2" />}
        {t.requestPaymentBtn}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button size="sm" variant="ghost" />}>
          <MoreHorizontal className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setEditDialog(true)}>
            <Pencil className="h-4 w-4 mr-2" /> {c.edit}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={archiveStudent}>
            <Archive className="h-4 w-4 mr-2" /> {t.archiveAction}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Payment request dialog */}
      <Dialog open={payDialog} onOpenChange={setPayDialog}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>{t.payRequestTitle}</DialogTitle></DialogHeader>
          <form onSubmit={createPaymentRequest} className="space-y-4">
            <p className="text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
              💡 {t.payRequestHintPrefix} {noun.eachGen}{t.payRequestHintSuffix}
            </p>
            <div className="space-y-2">
              <Label>{t.amountLabel}</Label>
              <Input name="amount" type="number" defaultValue={student.lessonPrice / 100} min="1" step="1" required />
              {bankConnected && (
                <p className="text-xs text-muted-foreground">
                  {t.uniqueOffsetHintPrefix}{student.paymentOffset} {c.kop}{t.uniqueOffsetHintSuffix}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label>{t.commentLabel}</Label>
              <Input name="description" placeholder={t.commentPlaceholder} />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? dict.schedule.creating : t.createRequestBtn}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={editDialog} onOpenChange={setEditDialog}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>{t.editClientTitle}</DialogTitle></DialogHeader>
          <form onSubmit={editStudent} className="space-y-4">
            <div className="space-y-2">
              <Label>{t.nameLabel}</Label>
              <Input name="name" defaultValue={student.name} required />
            </div>
            <div className="space-y-2">
              <Label>{t.priceLabelPrefix} {noun.gen}</Label>
              <Input name="lessonPrice" type="number" defaultValue={student.lessonPrice / 100} required />
            </div>
            <div className="space-y-2">
              <Label>{t.notesLabel}</Label>
              <Textarea name="notes" defaultValue={student.notes ?? ""} rows={2} />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>{c.save}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
