"use client";

import { Heart } from "lucide-react";
import { useWishlist } from "@/app/context/WishlistContext";

export default function WishlistButton({ productId, product }: any) {
  const { isWishlisted, toggleWishlist } = useWishlist();

  const wishlisted = isWishlisted(productId);

  return (
    <button
      type="button"
      onClick={() => toggleWishlist(productId, product)}
      className="flex items-center gap-2 border px-6 py-3 rounded hover:bg-gray-100 transition"
      title={wishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
    >
      <Heart
        size={18}
        className={
          wishlisted
            ? "fill-red-500 text-red-500"
            : "text-black"
        }
      />
      {wishlisted ? "Wishlisted ❤️" : "Add to Wishlist"}
    </button>
  );
}
