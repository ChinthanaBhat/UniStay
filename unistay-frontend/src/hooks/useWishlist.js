import { useContext } from "react";
import { WishlistContext } from "../context/wishlistContext";

export default function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used inside WishlistProvider");
  return ctx;
}

