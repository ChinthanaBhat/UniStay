import { useCallback, useMemo, useState } from "react";
import { CompareContext } from "./compareContext";
import useToast from "../hooks/useToast";

const MAX_COMPARE = 3;

export default function CompareProvider({ children }) {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const toast = useToast();

  const ids = useMemo(() => new Set(items.map((p) => p._id)), [items]);

  const isComparing = useCallback((id) => ids.has(id), [ids]);

  const toggleCompare = useCallback(
    (listing) => {
      if (!listing?._id) return;
      setItems((prev) => {
        if (prev.some((p) => p._id === listing._id)) {
          return prev.filter((p) => p._id !== listing._id);
        }
        if (prev.length >= MAX_COMPARE) {
          toast?.showToast(`You can compare up to ${MAX_COMPARE} listings at once.`, "error");
          return prev;
        }
        return [...prev, listing];
      });
    },
    [toast]
  );

  const clearCompare = useCallback(() => {
    setItems([]);
    setOpen(false);
  }, []);

  const value = useMemo(
    () => ({
      items,
      open,
      setOpen,
      isComparing,
      toggleCompare,
      clearCompare,
      maxCompare: MAX_COMPARE,
    }),
    [items, open, isComparing, toggleCompare, clearCompare]
  );

  return (
    <CompareContext.Provider value={value}>{children}</CompareContext.Provider>
  );
}

