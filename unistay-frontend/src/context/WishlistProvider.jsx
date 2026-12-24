import { useCallback, useEffect, useMemo, useState } from "react";
import api, { errorMessage } from "../api/client";
import useAuth from "../hooks/useAuth";
import useToast from "../hooks/useToast";
import { WishlistContext } from "./wishlistContext";

export default function WishlistProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const canUseWishlist = Boolean(
    user && (user.role === "student" || user.role === "admin")
  );

  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    if (!canUseWishlist) {
      return undefined;
    }

    let cancelled = false;
    api
      .get("/wishlist")
      .then((res) => {
        if (!cancelled) {
          setProperties(res.data.properties || []);
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [canUseWishlist]);

  const savedProperties = useMemo(
    () => (canUseWishlist ? properties : []),
    [canUseWishlist, properties]
  );

  const savedIds = useMemo(
    () => new Set(savedProperties.map((p) => p._id)),
    [savedProperties]
  );

  const isSaved = useCallback(
    (propertyId) => savedIds.has(propertyId),
    [savedIds]
  );

  const toggleSave = useCallback(
    async (listing) => {
      if (!canUseWishlist || !listing?._id) return;
      const id = listing._id;
      const currentlySaved = savedIds.has(id);
      setBusyId(id);
      setError("");
      try {
        if (currentlySaved) {
          await api.delete(`/wishlist/${id}`);
          setProperties((prev) => prev.filter((p) => p._id !== id));
          toast?.showToast("Removed from wishlist.");
        } else {
          await api.post(`/wishlist/${id}`);
          setProperties((prev) =>
            prev.some((p) => p._id === id) ? prev : [listing, ...prev]
          );
          toast?.showToast("Saved to wishlist.", "success");
        }
      } catch (err) {
        const msg = errorMessage(err);
        setError(msg);
        toast?.showToast(msg, "error");
      } finally {
        setBusyId("");
      }
    },
    [canUseWishlist, savedIds, toast]
  );

  const value = useMemo(
    () => ({
      canUseWishlist,
      properties: savedProperties,
      savedIds,
      loading,
      error,
      busyId,
      isSaved,
      toggleSave,
    }),
    [canUseWishlist, savedProperties, savedIds, loading, error, busyId, isSaved, toggleSave]
  );

  return (
    <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
  );
}

