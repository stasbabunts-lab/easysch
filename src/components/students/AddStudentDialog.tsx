"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Plus, UserCheck } from "lucide-react";
import { StudentInviteBody } from "./StudentInvite";
import { useI18n } from "@/lib/i18n/context";

export function AddStudentDialog({
  noun = { gen: "заняття", plural: "заняття", groupGen: "групового заняття" },
}: {
  noun?: { gen: string; plural: string; groupGen: string };
}) {
  const { dict } = useI18n();
  const t = dict.students;
  const c = dict.common;

  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"form" | "invite">("form");
  const [studentName, setStudentName] = useState("");
  const [studentCode, setStudentCode] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") ?? "");
    const res = await fetch("/api/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        lessonPrice: fd.get("lessonPrice"),
        groupLessonPrice: fd.get("groupLessonPrice") || undefined,
        notes: fd.get("notes"),
      }),
    });
    setLoading(false);
    if (res.ok) {
      const student = await res.json();
      setStudentName(name);
      setStudentCode(student.code);
      setStep("invite");
      router.refresh();
    } else {
      const data = await res.json();
      toast.error(data.error ?? c.error);
    }
  }

  function handleClose(val: boolean) {
    setOpen(val);
    if (!val) {
      setTimeout(() => { setStep("form"); }, 200);
    }
  }

  return (
    <>
      <Button size="sm" onClick={() => { setStep("form"); setOpen(true); }}>
        <Plus className="h-4 w-4 mr-2" /> {t.addBtn}
      </Button>

      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">

          {step === "form" && (
            <>
              <DialogHeader>
                <DialogTitle>{t.newClientTitle}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>{t.nameLabel}</Label>
                  <Input name="name" placeholder={t.namePlaceholder} required />
                </div>
                <div className="space-y-2">
                  <Label>{t.priceLabelPrefix} {noun.gen}</Label>
                  <Input name="lessonPrice" type="number" min="0" step="1" placeholder="1500" required />
                </div>
                <div className="space-y-2">
                  <Label>{t.priceLabelPrefix} {noun.groupGen} <span className="text-muted-foreground font-normal">({c.optional})</span></Label>
                  <Input name="groupLessonPrice" type="number" min="1" step="1" placeholder="800" />
                </div>
                <div className="space-y-2">
                  <Label>{t.notesLabel} ({c.optional})</Label>
                  <Textarea name="notes" placeholder={t.notesPlaceholder} rows={2} />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? t.adding : t.add}
                </Button>
              </form>
            </>
          )}

          {step === "invite" && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <UserCheck className="h-5 w-5 text-emerald-500" />
                  {studentName} {t.addedSuffix}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4">
                <StudentInviteBody code={studentCode} nounPlural={noun.plural} />
                <Button
                  variant="ghost"
                  className="w-full"
                  onClick={() => handleClose(false)}
                >
                  {c.close}
                </Button>
              </div>
            </>
          )}

        </DialogContent>
      </Dialog>
    </>
  );
}
