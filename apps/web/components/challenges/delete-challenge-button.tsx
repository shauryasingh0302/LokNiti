"use client";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@repo/ui/components/alert-dialog";
import { Button } from "@repo/ui/components/button";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ApiError, deleteChallenge } from "../../lib/api";

// Shared "withdraw my report" control, used by the issue detail page and the
// My Reports list so both confirm the same way and describe the same
// consequences. Rendering is the caller's decision — only show it when the
// API said `can_delete`; the server re-checks ownership regardless.

export function DeleteChallengeButton({
  challengeId,
  title,
  onDeleted,
  variant = "outline",
  className,
  label = "Delete report",
}: {
  challengeId: string;
  title: string;
  onDeleted?: () => void;
  variant?: "outline" | "ghost";
  className?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteChallenge(challengeId);
      toast.success("Report deleted");
      setOpen(false);
      onDeleted?.();
    } catch (err) {
      // A claimed report comes back as 409 with an explanation worth showing
      // verbatim, so surface the server's message rather than a generic one.
      toast.error(err instanceof ApiError ? err.message : "Could not delete this report");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant={variant}
        className={className ?? "rounded-sm text-red-600 hover:bg-red-50 hover:text-red-700"}
        onClick={(e) => {
          // These buttons sit inside link-wrapped cards on the reports list.
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
      >
        <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden />
        {label}
      </Button>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this report?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{title}&rdquo; will be removed permanently, along with any photos you
              uploaded and its AI assessment. Supports from other citizens will be lost. This
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Keep report</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                // Keep the dialog open while the request is in flight so the
                // pending state stays visible and errors can be shown.
                e.preventDefault();
                void handleDelete();
              }}
              disabled={deleting}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {deleting ? "Deleting…" : "Delete report"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
