import { Loader2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
} from "@/components/ui/alert-dialog";

import { Button } from "@/components/ui/button";

interface ResetDemoDialogProps {
  open: boolean;
  isResetting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function ResetDemoDialog({
  open,
  isResetting,
  onOpenChange,
  onConfirm,
}: ResetDemoDialogProps) {
  function handleClose() {
    if (isResetting) {
      return;
    }

    onOpenChange(false);
  }

  if (!open) {
    return null;
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isResetting) {
          onOpenChange(nextOpen);
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reset demo data?</AlertDialogTitle>

          <AlertDialogDescription>
            This will restore the demo to its initial state. Changes made during
            the demo, including saved optimization results, will be lost.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isResetting}
            onClick={handleClose}
          >
            Cancel
          </Button>

          <Button
            type="button"
            variant="destructive"
            disabled={isResetting}
            onClick={onConfirm}
          >
            {isResetting && (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            )}

            {isResetting ? "Resetting..." : "Reset demo"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
