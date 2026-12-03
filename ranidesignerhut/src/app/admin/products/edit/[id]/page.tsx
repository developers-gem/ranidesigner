"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Upload, X } from "lucide-react";
import toast from "react-hot-toast";

export default function EditProduct() {
  const router = useRouter();
  const params = useParams();
  const productId = params?.id as string;

  const [form, setForm] = useState<any>(null);
  const [images, setImages] = useState<string[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [designerChoices, setDesignerChoices] = useState<any[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  /* FETCH DATA */
  useEffect(() => {
    if (!productId) return;

    const fetchData = async () => {
      try {
        setInitialLoading(true);

        const [productRes, catRes, dcRes] = await Promise.all([
          fetch(`/api/products/${productId}`),
          fetch("/api/categories"),
          fetch("/api/designer-choice"),
        ]);

        const productData = await productRes.json();
        const catData = await catRes.json();
        const dcData = await dcRes.json();

        if (!productRes.ok) {
          toast.error(productData?.error || "Product not found");
          router.push("/admin/products");
          return;
        }

        setCategories(Array.isArray(catData) ? catData : []);
        setDesignerChoices(Array.isArray(dcData) ? dcData : []);

        const catId = productData.category?._id || productData.category || "";
        const dcIds = Array.isArray(productData.designerChoices)
          ? productData.designerChoices.map((dc: any) => dc?._id || dc)
          : [];

        setForm({
          ...productData,
          category: catId,
          designerChoices: dcIds,
          price: productData.price !== undefined ? productData.price : "",
          salePrice: productData.salePrice !== undefined ? productData.salePrice : "",
          stock: productData.stock !== undefined ? productData.stock : 0,
          stone: productData.stone || "",
          sku: productData.sku || "",
          shortDescription: productData.shortDescription || "",
          longDescription: productData.longDescription || "",
          isOnSale: Number(productData.salePrice) > 0,
          isActive: productData.isActive !== undefined ? productData.isActive : true,
        });

        setImages(productData.images || []);
      } catch (err) {
        console.error("Failed to load product details:", err);
        toast.error("Failed to load product details");
      } finally {
        setInitialLoading(false);
      }
    };

    fetchData();
  }, [productId, router]);

  /* HANDLE INPUT CHANGE */
  const handleChange = (e: any) => {
    const { name, value } = e.target;
    setForm((prev: any) => ({ ...prev, [name]: value }));
  };

  /* IMAGE UPLOAD */
  const uploadImage = async (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error || "Image upload failed");
        return;
      }

      setImages((prev) => [...prev, data.url]);
      toast.success("Image uploaded!");
    } catch (err) {
      console.error(err);
      toast.error("Error uploading image");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  /* SUBMIT */
  const handleSubmit = async (e: any) => {
    e.preventDefault();

    if (!form.name.trim()) {
      toast.error("Product name is required");
      return;
    }

    if (!form.price || Number(form.price) <= 0) {
      toast.error("Valid original price is required");
      return;
    }

    if (form.isOnSale && Number(form.salePrice) >= Number(form.price)) {
      toast.error("Sale price must be less than original price");
      return;
    }

    const hasCategory = Boolean(form.category);
    const hasDesigner = Array.isArray(form.designerChoices) && form.designerChoices.length > 0;

    if (!hasCategory && !hasDesigner) {
      toast.error("Please select a Category, a Designer Choice, or both.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        ...form,
        category: form.category || null,
        designerChoices: form.designerChoices || [],
        price: Number(form.price),
        salePrice: Number(form.salePrice || 0),
        stock: Number(form.stock || 0),
        isOnSale: Number(form.salePrice) > 0,
        isActive: Boolean(form.isActive),
        images,
      };

      const res = await fetch(`/api/products/${productId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data?.error || "Failed to update product");
        return;
      }

      toast.success("Product updated successfully! 🎉");
      router.push("/admin/products");
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong updating product");
    } finally {
      setSaving(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="max-w-6xl mx-auto py-20 text-center">
        <p className="text-gray-500">Loading product details...</p>
      </div>
    );
  }

  if (!form) return null;

  return (
    <div className="max-w-6xl mx-auto pb-16">
      {/* HEADER */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/products"
            className="p-2 border rounded-lg hover:bg-gray-100 transition"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-3xl font-semibold">Edit Product</h1>
            <p className="text-sm text-gray-500">Slug: {form.slug}</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-2 space-y-6">
          {/* BASIC INFO */}
          <div className="bg-white border rounded-xl p-6 shadow-sm space-y-4">
            <h2 className="font-semibold text-lg">Basic Information</h2>

            <div>
              <label className="block mb-1 text-sm font-medium">Product Name *</label>
              <input
                name="name"
                value={form.name}
                className="border p-3 w-full rounded-lg focus:outline-none focus:border-black"
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label className="block mb-1 text-sm font-medium">
                Short Description (Card Summary)
              </label>
              <textarea
                name="shortDescription"
                value={form.shortDescription}
                className="border p-3 w-full rounded-lg focus:outline-none focus:border-black"
                rows={2}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className="block mb-1 text-sm font-medium">
                Long Description (Product Details) *
              </label>
              <textarea
                name="longDescription"
                value={form.longDescription}
                className="border p-3 w-full rounded-lg focus:outline-none focus:border-black"
                rows={5}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* PRODUCT IMAGES */}
          <div className="bg-white border rounded-xl p-6 shadow-sm space-y-4">
            <h2 className="font-semibold text-lg">Product Images</h2>

            <label className="border-2 border-dashed border-gray-300 rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer hover:border-black transition">
              <Upload size={28} className="text-gray-400 mb-2" />
              <span className="text-sm font-medium">
                {uploadingImage ? "Uploading image..." : "Click to upload an image"}
              </span>
              <span className="text-xs text-gray-500 mt-1">PNG, JPG, WEBP up to 10MB</span>
              <input
                type="file"
                accept="image/*"
                onChange={uploadImage}
                disabled={uploadingImage}
                className="hidden"
              />
            </label>

            {images.length > 0 && (
              <div className="flex gap-4 mt-4 flex-wrap">
                {images.map((img, i) => (
                  <div key={i} className="relative group">
                    <img
                      src={img}
                      alt={`Product ${i + 1}`}
                      className="w-24 h-24 object-cover rounded-lg border shadow-sm"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow hover:bg-red-600 transition"
                      title="Remove image"
                    >
                      <X size={14} />
                    </button>
                    {i === 0 && (
                      <span className="absolute bottom-1 left-1 bg-black/75 text-white text-[10px] px-1.5 py-0.5 rounded">
                        Cover
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* DETAILS (STONE & SKU) */}
          <div className="bg-white border rounded-xl p-6 shadow-sm space-y-4">
            <h2 className="font-semibold text-lg">Attributes</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block mb-1 text-sm font-medium">Stone / Material</label>
                <input
                  name="stone"
                  value={form.stone}
                  placeholder="e.g. Kundan / Polki / Emerald"
                  className="border p-3 w-full rounded-lg focus:outline-none focus:border-black"
                  onChange={handleChange}
                />
              </div>

              <div>
                <label className="block mb-1 text-sm font-medium">SKU (Product Code)</label>
                <input
                  name="sku"
                  value={form.sku}
                  placeholder="e.g. RN-NK-001"
                  className="border p-3 w-full rounded-lg focus:outline-none focus:border-black"
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-6">
          {/* PRICING */}
          <div className="bg-white border rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="font-semibold text-lg">Pricing</h3>

            <div>
              <label className="block mb-1 text-sm font-medium">Original Price (£) *</label>
              <input
                name="price"
                type="number"
                step="0.01"
                value={form.price}
                className="border p-3 w-full rounded-lg focus:outline-none focus:border-black"
                onChange={handleChange}
                required
              />
            </div>

            {/* SALE TOGGLE */}
            <div className="flex items-center justify-between pt-2">
              <span className="text-sm font-medium">Put On Sale</span>
              <button
                type="button"
                onClick={() =>
                  setForm((prev: any) => ({
                    ...prev,
                    isOnSale: !prev.isOnSale,
                    salePrice: prev.isOnSale ? "" : prev.salePrice,
                  }))
                }
                className={`w-12 h-6 flex items-center rounded-full p-1 transition ${
                  form.isOnSale ? "bg-red-500" : "bg-gray-300"
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow transform transition ${
                    form.isOnSale ? "translate-x-6" : ""
                  }`}
                />
              </button>
            </div>

            {form.isOnSale && (
              <div>
                <label className="block mb-1 text-sm font-medium">Sale Price (£)</label>
                <input
                  name="salePrice"
                  type="number"
                  step="0.01"
                  value={form.salePrice}
                  className="border p-3 w-full rounded-lg focus:outline-none focus:border-black"
                  onChange={(e) => {
                    const value = e.target.value;
                    setForm({
                      ...form,
                      salePrice: value,
                      isOnSale: Number(value) > 0,
                    });
                  }}
                />

                {form.price && form.salePrice && Number(form.salePrice) < Number(form.price) && (
                  <p className="text-green-600 text-xs font-semibold mt-2">
                    {Math.round(
                      ((Number(form.price) - Number(form.salePrice)) / Number(form.price)) * 100
                    )}
                    % OFF
                  </p>
                )}
              </div>
            )}
          </div>

          {/* INVENTORY */}
          <div className="bg-white border rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="font-semibold text-lg">Inventory</h3>

            <div>
              <label className="block mb-1 text-sm font-medium">Stock Quantity *</label>
              <input
                name="stock"
                type="number"
                value={form.stock}
                className="border p-3 w-full rounded-lg focus:outline-none focus:border-black"
                onChange={handleChange}
                required
              />
            </div>

            <div className="text-sm font-medium">
              {Number(form.stock) > 0 ? (
                <span className="text-green-600">In Stock ✅</span>
              ) : (
                <span className="text-red-500">Out of Stock ❌</span>
              )}
            </div>
          </div>

          {/* 🏷 CATEGORY */}
          <div className="bg-white border rounded-xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-lg">Category</h3>
              <span className="text-xs text-gray-500">Optional if Designer Choice chosen</span>
            </div>

            <select
              name="category"
              value={form.category}
              className="border p-3 w-full rounded-lg focus:outline-none focus:border-black bg-white"
              onChange={handleChange}
            >
              <option value="">-- No Category (None) --</option>
              {categories.map((c: any) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* ✨ DESIGNER CHOICES */}
          <div className="bg-white border rounded-xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-lg">Designer Choice</h3>
              <span className="text-xs text-gray-500">Optional if Category chosen</span>
            </div>
            <p className="text-xs text-gray-500">
              You can select both a Category and one or more Designer Choices for the same product!
            </p>

            <div className="space-y-2 max-h-48 overflow-y-auto border p-3 rounded-lg bg-gray-50/50">
              {designerChoices.length === 0 ? (
                <p className="text-xs text-gray-400">No Designer Choices created yet.</p>
              ) : (
                designerChoices.map((dc: any) => {
                  const isChecked = form.designerChoices?.includes(dc._id);
                  return (
                    <label
                      key={dc._id}
                      className={`flex items-center gap-2.5 text-sm cursor-pointer p-2 rounded-md transition ${
                        isChecked ? "bg-amber-100/70 font-medium" : "hover:bg-gray-100"
                      }`}
                    >
                      <input
                        type="checkbox"
                        value={dc._id}
                        checked={isChecked}
                        onChange={(e) => {
                          const val = e.target.value;
                          setForm((prev: any) => {
                            const current = prev.designerChoices || [];
                            if (e.target.checked) {
                              return {
                                ...prev,
                                designerChoices: [...current, val],
                              };
                            } else {
                              return {
                                ...prev,
                                designerChoices: current.filter((id: string) => id !== val),
                              };
                            }
                          });
                        }}
                        className="rounded accent-black"
                      />
                      <span>{dc.name}</span>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          {/* VISIBILITY */}
          <div className="bg-white border rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="font-semibold text-lg">Visibility</h3>

            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">
                {form.isActive ? "Active (Visible on site)" : "Hidden (Draft)"}
              </span>

              <button
                type="button"
                onClick={() => setForm({ ...form, isActive: !form.isActive })}
                className={`w-12 h-6 flex items-center rounded-full p-1 transition ${
                  form.isActive ? "bg-green-600" : "bg-gray-300"
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow transform transition ${
                    form.isActive ? "translate-x-6" : ""
                  }`}
                />
              </button>
            </div>
          </div>

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={saving}
            className="w-full bg-black hover:bg-gray-800 text-white py-3.5 rounded-xl font-medium transition shadow disabled:opacity-50"
          >
            {saving ? "Updating Product..." : "Update Product"}
          </button>
        </div>
      </form>
    </div>
  );
}
