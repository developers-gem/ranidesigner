"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useAuth } from "@/app/context/AuthContext";

interface WishlistContextType {
  wishlist: string[];
  wishlistProducts: any[];
  toggleWishlist: (productId: string, product?: any) => Promise<void>;
  removeFromWishlist: (productId: string) => Promise<void>;
  isWishlisted: (productId: string) => boolean;
  loading: boolean;
  fetchWishlist: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextType>({
  wishlist: [],
  wishlistProducts: [],
  toggleWishlist: async () => { },
  removeFromWishlist: async () => { },
  isWishlisted: () => false,
  loading: false,
  fetchWishlist: async () => { },
});

export const WishlistProvider = ({ children }: any) => {
  const { user } = useAuth() as { user: any };
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // 1. Initial load from localStorage on client
  useEffect(() => {
    try {
      const stored = localStorage.getItem("wishlist");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setWishlist(parsed.map((id) => id.toString()));
        }
      }
    } catch (e) {
      console.error("Failed to parse wishlist from localStorage:", e);
    }
  }, []);

  // 2. Fetch and synchronize wishlist
  const fetchWishlist = useCallback(async () => {
    if (user?._id) {
      try {
        setLoading(true);
        // Get local IDs to sync
        const stored = localStorage.getItem("wishlist");
        const localIds: string[] = stored ? JSON.parse(stored) : [];

        const res = await fetch(`/api/wishlist?userId=${user._id}`);
        const data = await res.json();

        if (Array.isArray(data)) {
          const dbProducts = data
            .map((item: any) => item?.productId)
            .filter(Boolean);
          const dbIds: string[] = dbProducts.map((p: any) => p._id.toString());

          // Sync any guest items to user's database
          const missingInDb = localIds.filter((id) => id && !dbIds.includes(id));
          for (const mId of missingInDb) {
            try {
              await fetch("/api/wishlist", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId: user._id, productId: mId }),
              });
              dbIds.push(mId);
            } catch (err) {
              console.error("Failed to sync item to DB:", err);
            }
          }

          let finalProducts = dbProducts;
          if (missingInDb.length > 0) {
            const refreshed = await fetch(`/api/wishlist?userId=${user._id}`);
            const refreshedData = await refreshed.json();
            if (Array.isArray(refreshedData)) {
              finalProducts = refreshedData
                .map((item: any) => item?.productId)
                .filter(Boolean);
            }
          }

          const finalIds = finalProducts.map((p: any) => p._id.toString());
          setWishlist(finalIds);
          setWishlistProducts(finalProducts);
          localStorage.setItem("wishlist", JSON.stringify(finalIds));
        }
      } catch (err) {
        console.error("Failed to fetch user wishlist:", err);
      } finally {
        setLoading(false);
      }
    } else {
      // Guest mode: fetch product details for items in localStorage
      try {
        const stored = localStorage.getItem("wishlist");
        const localIds: string[] = stored ? JSON.parse(stored) : [];

        if (localIds.length > 0) {
          setLoading(true);
          const res = await fetch(`/api/products?ids=${localIds.join(",")}`);
          const data = await res.json();
          if (Array.isArray(data)) {
            setWishlistProducts(data);
          }
        } else {
          setWishlistProducts([]);
        }
      } catch (err) {
        console.error("Failed to fetch guest wishlist products:", err);
      } finally {
        setLoading(false);
      }
    }
  }, [user?._id]);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  // 3. Toggle Wishlist
  const toggleWishlist = async (productId: string, product?: any) => {
    if (!productId) return;
    const strId = productId.toString();
    const exists = wishlist.includes(strId);

    if (exists) {
      const next = wishlist.filter((id) => id !== strId);
      setWishlist(next);
      setWishlistProducts((prev) => prev.filter((p) => p?._id?.toString() !== strId));
      localStorage.setItem("wishlist", JSON.stringify(next));

      if (user?._id) {
        try {
          await fetch("/api/wishlist", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: user._id, productId: strId }),
          });
        } catch (err) {
          console.error("Failed to remove wishlist from DB:", err);
        }
      }
    } else {
      const next = [...wishlist, strId];
      setWishlist(next);
      if (product) {
        setWishlistProducts((prev) => {
          const alreadyInList = prev.some((p) => p?._id?.toString() === strId);
          return alreadyInList ? prev : [product, ...prev];
        });
      }
      localStorage.setItem("wishlist", JSON.stringify(next));

      if (user?._id) {
        try {
          await fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: user._id, productId: strId }),
          });
        } catch (err) {
          console.error("Failed to add wishlist to DB:", err);
        }
      }
    }
  };

  // 4. Remove from Wishlist
  const removeFromWishlist = async (productId: string) => {
    if (!productId) return;
    const strId = productId.toString();
    const next = wishlist.filter((id) => id !== strId);
    setWishlist(next);
    setWishlistProducts((prev) => prev.filter((p) => p?._id?.toString() !== strId));
    localStorage.setItem("wishlist", JSON.stringify(next));

    if (user?._id) {
      try {
        await fetch("/api/wishlist", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: user._id, productId: strId }),
        });
      } catch (err) {
        console.error("Failed to remove wishlist from DB:", err);
      }
    }
  };

  const isWishlisted = (productId: string) => {
    if (!productId) return false;
    return wishlist.includes(productId.toString());
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        wishlistProducts,
        toggleWishlist,
        removeFromWishlist,
        isWishlisted,
        loading,
        fetchWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);
