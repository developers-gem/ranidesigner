"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatCurrency } from "@/app/lib/format";
import toast from "react-hot-toast";

export default function ProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedDesignerChoice, setSelectedDesignerChoice] = useState("");
  const [showSaleOnly, setShowSaleOnly] = useState(false);

  const [allCategories, setAllCategories] = useState<any[]>([]);
  const [allDesignerChoices, setAllDesignerChoices] = useState<any[]>([]);

  useEffect(() => {
    fetchProducts();
    fetchFilters();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/products");
      const data = await res.json();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch products");
    } finally {
      setLoading(false);
    }
  };

  const fetchFilters = async () => {
    try {
      const [catRes, dcRes] = await Promise.all([
        fetch("/api/categories"),
        fetch("/api/designer-choice"),
      ]);
      const catData = await catRes.json();
      const dcData = await dcRes.json();
      setAllCategories(Array.isArray(catData) ? catData : []);
      setAllDesignerChoices(Array.isArray(dcData) ? dcData : []);
    } catch (err) {
      console.error(err);
    }
  };

  const deleteProduct = async (id: string) => {
    try {
      setDeletingId(id);

      const res = await fetch(`/api/products/${id}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data?.error || "Delete failed ❌");
        return;
      }

      setProducts((prev) => prev.filter((p) => p._id !== id));
      toast.success("Product deleted 🗑️");
    } catch (error) {
      console.error(error);
      toast.error("Something went wrong ⚠️");
    } finally {
      setDeletingId(null);
    }
  };

  const toggleStatus = async (product: any) => {
    try {
      const nextActive = !product.isActive;
      // Optimistic update
      setProducts((prev) =>
        prev.map((p) => (p._id === product._id ? { ...p, isActive: nextActive } : p))
      );

      const res = await fetch(`/api/products/${product._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isActive: nextActive,
        }),
      });

      if (!res.ok) {
        toast.error("Failed to update status");
        fetchProducts();
      } else {
        toast.success(nextActive ? "Product is now active" : "Product is now hidden");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error updating status");
      fetchProducts();
    }
  };

  const filteredProducts = products.filter((p: any) => {
    const matchesSearch = p.name?.toLowerCase().includes(search.toLowerCase());

    const matchesCategory = selectedCategory
      ? p.category?.name === selectedCategory || p.category?._id === selectedCategory
      : true;

    const matchesDesignerChoice = selectedDesignerChoice
      ? p.designerChoices?.some(
        (dc: any) =>
          dc.name === selectedDesignerChoice ||
          dc._id === selectedDesignerChoice ||
          dc.slug === selectedDesignerChoice
      )
      : true;

    const isOnSale = Number(p.salePrice) > 0;
    const matchesSale = showSaleOnly ? isOnSale : true;

    return matchesSearch && matchesCategory && matchesDesignerChoice && matchesSale;
  });

  return (
    <div className="pb-16">
      {/* HEADER */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-semibold">Products</h1>
          <p className="text-sm text-gray-500 mt-1">
            Total {products.length} products ({filteredProducts.length} filtered)
          </p>
        </div>

        <Link
          href="/admin/products/add"
          className="bg-black hover:bg-gray-800 text-white px-5 py-2.5 rounded-lg font-medium transition shadow-sm"
        >
          + Add Product
        </Link>
      </div>

      {/* FILTERS */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        {/* 🔍 SEARCH */}
        <input
          type="text"
          placeholder="Search products by name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border px-3.5 py-2 w-72 rounded-lg text-sm focus:outline-none focus:border-black bg-white"
        />

        {/* 🏷 CATEGORY FILTER */}
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="border px-3.5 py-2 rounded-lg text-sm focus:outline-none focus:border-black bg-white"
        >
          <option value="">All Categories</option>
          {allCategories.map((cat) => (
            <option key={cat._id} value={cat.name}>
              {cat.name}
            </option>
          ))}
        </select>

        {/* ✨ DESIGNER CHOICE FILTER */}
        <select
          value={selectedDesignerChoice}
          onChange={(e) => setSelectedDesignerChoice(e.target.value)}
          className="border px-3.5 py-2 rounded-lg text-sm focus:outline-none focus:border-black bg-white"
        >
          <option value="">All Designer Choices</option>
          {allDesignerChoices.map((dc) => (
            <option key={dc._id} value={dc.name}>
              {dc.name}
            </option>
          ))}
        </select>

        {/* 🔥 SALE FILTER */}
        <label className="flex items-center gap-2 text-sm cursor-pointer select-none border px-3 py-2 rounded-lg bg-white">
          <input
            type="checkbox"
            checked={showSaleOnly}
            onChange={(e) => setShowSaleOnly(e.target.checked)}
            className="accent-black rounded"
          />
          <span className="font-medium text-red-600">On Sale Only</span>
        </label>
      </div>

      {/* TABLE */}
      <div className="bg-white border rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-gray-100 text-xs font-semibold text-gray-600 uppercase border-b">
            <tr>
              <th className="p-4">Product</th>
              <th className="p-4">Category</th>
              <th className="p-4">Designer Choice</th>
              <th className="p-4">Price</th>
              <th className="p-4 text-center">Stock</th>
              {/* <th className="p-4 text-center">Status</th> */}
              <th className="p-4 text-right pr-18">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-gray-500 text-sm">
                  Loading products...
                </td>
              </tr>
            ) : filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-gray-500 text-sm">
                  No products found matching your filters.
                </td>
              </tr>
            ) : (
              filteredProducts.map((p: any) => {
                const inStock = p.stock > 0;
                const isOnSale = Number(p.salePrice) > 0;
                const discount = isOnSale
                  ? Math.round(((p.price - p.salePrice) / p.price) * 100)
                  : 0;

                const viewUrl = p.category?.slug
                  ? `/products/${p.category.slug}/${p.slug}`
                  : p.designerChoices?.[0]?.slug
                    ? `/products/${p.designerChoices[0].slug}/${p.slug}`
                    : `/products/all/${p.slug}`;

                return (
                  <tr key={p._id} className="hover:bg-gray-50/80 transition">
                    {/* PRODUCT INFO */}
                    <td className="p-4 flex items-center gap-3">
                      <img
                        src={p.images?.[0] || "/placeholder.png"}
                        alt={p.name}
                        className="w-14 h-14 object-cover rounded-lg border shadow-sm flex-shrink-0"
                      />

                      <div className="min-w-0">
                        <p className="font-medium text-sm text-gray-900 truncate max-w-xs flex items-center gap-2">
                          {p.name}
                          {isOnSale && (
                            <span className="text-[10px] bg-red-500 text-white px-1.5 py-0.5 rounded font-semibold">
                              SALE
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {p.sku ? `SKU: ${p.sku}` : `Slug: ${p.slug}`}
                        </p>
                      </div>
                    </td>

                    {/* 🏷 CATEGORY */}
                    <td className="p-4 text-sm">
                      {p.category?.name ? (
                        <span className="inline-block px-2.5 py-1 text-xs bg-amber-100 text-amber-800 rounded-md font-medium">
                          {p.category.name}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs italic">None</span>
                      )}
                    </td>

                    {/* ✨ DESIGNER CHOICES */}
                    <td className="p-4 text-sm">
                      {p.designerChoices && p.designerChoices.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 max-w-[220px]">
                          {p.designerChoices.map((dc: any) => (
                            <span
                              key={dc._id || dc}
                              className="px-2 py-0.5 text-xs bg-purple-100 text-purple-700 rounded font-medium"
                            >
                              {dc.name || "Designer Choice"}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-gray-400 text-xs italic">None</span>
                      )}
                    </td>

                    {/* 💰 PRICE */}
                    <td className="p-4 text-sm">
                      {isOnSale ? (
                        <div className="flex flex-col">
                          <span className="font-semibold text-red-600">
                            {formatCurrency(p.salePrice)}
                          </span>
                          <span className="text-xs line-through text-gray-400">
                            {formatCurrency(p.price)}
                          </span>
                          <span className="text-[10px] text-green-600 font-semibold">
                            {discount}% OFF
                          </span>
                        </div>
                      ) : (
                        <span className="font-medium">{formatCurrency(p.price)}</span>
                      )}
                    </td>

                    {/* 📦 STOCK */}
                    <td className="p-4 text-center">
                      {inStock ? (
                        <span className="px-2.5 py-1 text-xs rounded-full bg-green-100 text-green-700 font-medium">
                          {p.stock} in stock
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 text-xs rounded-full bg-red-100 text-red-600 font-medium">
                          Out of stock
                        </span>
                      )}
                    </td>

                    {/* 👁 STATUS TOGGLE */}
                    {/* <td className="p-4 text-center">
                      <button
                        type="button"
                        onClick={() => toggleStatus(p)}
                        title={p.isActive ? "Click to Hide" : "Click to Make Active"}
                        className={`w-11 h-6 flex items-center rounded-full p-1 transition mx-auto ${p.isActive ? "bg-green-600" : "bg-gray-300"
                          }`}
                      >
                        <div
                          className={`bg-white w-4 h-4 rounded-full shadow transform transition ${p.isActive ? "translate-x-5" : ""
                            }`}
                        />
                      </button>
                    </td> */}

                    {/* ACTIONS */}
                    <td className="p-4 text-right pr-6 space-x-3 text-sm font-medium">
                      <Link
                        href={viewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-600 hover:text-emerald-800 transition"
                      >
                        View
                      </Link>

                      <Link
                        href={`/admin/products/edit/${p._id}`}
                        className="text-blue-600 hover:text-blue-800 transition"
                      >
                        Edit
                      </Link>

                      <button
                        type="button"
                        disabled={deletingId === p._id}
                        onClick={() => {
                          if (confirm(`Delete "${p.name}"? This cannot be undone.`)) {
                            deleteProduct(p._id);
                          }
                        }}
                        className="text-red-600 hover:text-red-800 transition disabled:opacity-50"
                      >
                        {deletingId === p._id ? "Deleting..." : "Delete"}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

