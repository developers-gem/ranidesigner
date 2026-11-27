"use client";

import { useState } from "react";
import { useWishlist } from "@/app/context/WishlistContext";
import { useCart } from "@/app/context/CartContext";
import QuickViewDrawer from "@/app/components/QuickViewDrawer";
import { formatCurrency } from "@/app/lib/format";
import Link from "next/link";

export default function WishlistPage() {
  const { wishlistProducts, removeFromWishlist, loading } = useWishlist();
  const { addToCart, cart, setIsCartOpen } = useCart();
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const handleRemove = async (productId: string) => {
    setRemovingId(productId);
    await removeFromWishlist(productId);
    setRemovingId(null);
  };

  return (
    <div className="max-w-7xl mx-auto pt-32 px-6 lg:px-10 mb-10 min-h-[60vh]">
      <h1 className="text-3xl font-semibold mb-8">Your Wishlist ❤️</h1>

      {loading && wishlistProducts.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-gray-500">Loading your wishlist...</p>
        </div>
      ) : wishlistProducts.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-gray-500 mb-3">Your wishlist is empty 💔</p>
          <Link
            href="/products"
            className="inline-block bg-black text-white px-6 py-2.5 rounded-lg hover:bg-gray-800 transition"
          >
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
          {wishlistProducts.map((product: any) => {
            if (!product || !product._id) return null;

            const isInCart = cart.some(
              (item: any) => item._id === product._id
            );
            const inStock = product.stock > 0;
            const isOnSale = Number(product.salePrice) > 0;

            return (
              <div
                key={product._id}
                className="bg-white rounded-xl shadow hover:shadow-lg transition p-3 flex flex-col justify-between"
              >
                {/* IMAGE */}
                <div className="relative">
                  <img
                    src={product.images?.[0] || "/placeholder.png"}
                    alt={product.name || "Product"}
                    className="w-full h-48 object-cover rounded-lg cursor-pointer"
                    onClick={() => setSelectedProduct(product)}
                  />

                  {/* REMOVE BUTTON */}
                  <button
                    onClick={() => handleRemove(product._id)}
                    disabled={removingId === product._id}
                    title="Remove from Wishlist"
                    className="absolute top-2 right-2 bg-white/90 p-2 rounded-full shadow text-red-500 hover:scale-110 transition disabled:opacity-50"
                  >
                    ✕
                  </button>
                </div>

                {/* INFO */}
                <div className="mt-3 flex-1 flex flex-col justify-between">
                  <div>
                    <p
                      className="text-sm font-medium line-clamp-2 cursor-pointer hover:underline"
                      onClick={() => setSelectedProduct(product)}
                    >
                      {product.name}
                    </p>

                    {/* PRICE */}
                    <div className="mt-1">
                      {isOnSale ? (
                        <div className="flex gap-2 items-center">
                          <span className="text-red-600 font-semibold text-sm">
                            {formatCurrency(product.salePrice)}
                          </span>
                          <span className="text-xs line-through text-gray-400">
                            {formatCurrency(product.price)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm font-semibold">
                          {formatCurrency(product.price)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* BUTTONS */}
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => setSelectedProduct(product)}
                      className="flex-1 border py-2 rounded text-sm hover:bg-gray-50 transition"
                    >
                      View
                    </button>

                    <button
                      disabled={!inStock}
                      onClick={() => {
                        if (isInCart) {
                          setIsCartOpen(true);
                        } else {
                          addToCart(product);
                        }
                      }}
                      className={`flex-1 py-2 rounded text-sm transition ${!inStock
                        ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                        : isInCart
                          ? "bg-red-600 text-white hover:bg-red-700"
                          : "bg-black text-white hover:bg-gray-800"
                        }`}
                    >
                      {!inStock ? "Out" : isInCart ? "Go to Cart" : "Add"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* QUICK VIEW */}
      {selectedProduct && (
        <QuickViewDrawer
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
}
