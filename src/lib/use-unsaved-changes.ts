"use client";

import { useState, useCallback } from "react";

/**
 * Hook pencegahan kehilangan input pada modal form (Nielsen #3 & #5):
 * Saat user mencoba menutup modal dengan kondisi isDirty === true,
 * sistem meminta konfirmasi sebelum membuang perubahan.
 */
export function useUnsavedChanges(isDirty: boolean, onClose: () => void) {
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  const requestClose = useCallback(() => {
    if (isDirty) {
      setShowDiscardConfirm(true);
    } else {
      onClose();
    }
  }, [isDirty, onClose]);

  const confirmDiscard = useCallback(() => {
    setShowDiscardConfirm(false);
    onClose();
  }, [onClose]);

  const cancelDiscard = useCallback(() => {
    setShowDiscardConfirm(false);
  }, []);

  return {
    showDiscardConfirm,
    requestClose,
    confirmDiscard,
    cancelDiscard,
  };
}
