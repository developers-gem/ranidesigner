import { connectDB } from "@/app/lib/mongodb";
import Product from "@/app/models/Product";
import Category from "@/app/models/Category";
import DesignerChoice from "@/app/models/DesignerChoice";
import { notFound } from "next/navigation";
import ProductGallery from "@/app/components/ProductGallery";
import RelatedProducts from "@/app/components/RelatedProducts";
import WishlistButton from "@/app/components/WishlistButton";
import AddToCartButton from "@/app/components/AddToCartButton";
import { formatCurrency } from "@/app/lib/format";

export default async function ProductSlugPage({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}) {

  const { category, slug } = await params;

  await connectDB();

  const categoryDoc = await Category.findOne({
    slug: category,
  });

  let product = null;

  if (categoryDoc) {
    product = await Product.findOne({
      slug: slug,
      category: categoryDoc._id,
    })
      .populate("category")
      .populate("designerChoices");
  }

  if (!product) {
    const designerDoc = await DesignerChoice.findOne({
      slug: category,
    });
    if (designerDoc) {
      product = await Product.findOne({
        slug: slug,
        designerChoices: designerDoc._id,
      })
        .populate("category")
        .populate("designerChoices");
    }
  }

  // Fallback: search by product slug directly
  if (!product) {
    product = await Product.findOne({ slug: slug })
      .populate("category")
      .populate("designerChoices");
  }

  // ❌ Hidden product should not be accessible
  if (!product || !product.isActive) return notFound();

  const inStock = product.stock > 0;

  // ✅ FILTER RELATED PRODUCTS
  const relatedFilter: any = {
    _id: { $ne: product._id },
    isActive: true,
  };
  if (product.category) {
    relatedFilter.category = product.category;
  } else if (product.designerChoices && product.designerChoices.length > 0) {
    relatedFilter.designerChoices = { $in: product.designerChoices };
  }

  const relatedProducts = await Product.find(relatedFilter).limit(8);

  return (
    <div className="max-w-7xl mx-auto pt-32 px-6 lg:px-10 pb-16">

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mt-10">

        {/* IMAGE */}
        <ProductGallery images={product.images} />

        {/* INFO */}
        <div className="flex flex-col">

          {/* 🏷 CATEGORY & ✨ DESIGNER CHOICE BADGES */}
          {(product.category?.name || (product.designerChoices && product.designerChoices.length > 0)) && (
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {product.category?.name && (
                <span className="text-xs bg-amber-100 text-amber-900 px-3 py-1 rounded-full font-medium">
                  {product.category.name}
                </span>
              )}
              {product.designerChoices?.map((dc: any) => (
                <span
                  key={dc._id || dc}
                  className="text-xs bg-purple-100 text-purple-800 px-3 py-1 rounded-full font-medium"
                >
                  ✨ {dc.name}
                </span>
              ))}
            </div>
          )}

          <h1 className="text-2xl lg:text-3xl font-semibold mb-3">
            {product.name}
          </h1>

          {/* 💰 PRICE */}
          <div className="mb-4">
            {Number(product.salePrice) > 0 && (
              <span className="inline-block bg-red-500 text-white text-xs px-2 py-1 rounded mb-2">
                SALE
              </span>
            )}
            {Number(product.salePrice) > 0 ? (
              <div className="flex flex-col gap-1">

                <div className="flex items-center gap-3">
                  <span className="text-2xl font-bold text-red-600">
                    {formatCurrency(product.salePrice)}
                  </span>

                  <span className="text-lg line-through text-gray-400">
                    {formatCurrency(product.price)}
                  </span>
                </div>

                {/* 💸 DISCOUNT */}
                <span className="text-sm text-green-600 font-medium">
                  {Math.round(
                    ((product.price - product.salePrice) / product.price) * 100
                  )}% OFF
                </span>

              </div>
            ) : (
              <p className="text-2xl font-bold">
                {formatCurrency(product.price)}
              </p>
            )}

          </div>

          {/* 📦 STOCK STATUS */}
          <div className="mb-4">
            {inStock ? (
              <span className="text-green-600 font-medium text-sm">
                ● In Stock
              </span>
            ) : (
              <span className="text-red-500 font-medium text-sm">
                ● Out of Stock
              </span>
            )}
          </div>

          {/* DESCRIPTION */}
          <p className="text-gray-600 leading-relaxed mb-6">
            {product.longDescription}
          </p>

          {/* BUTTONS */}
          <div className="flex gap-4">

            {/* 🔒 Disable if out of stock */}
            {inStock ? (
              <AddToCartButton
                product={JSON.parse(JSON.stringify(product))}
              />
            ) : (
              <button className="bg-gray-300 text-gray-500 px-6 py-3 rounded cursor-not-allowed">
                Out of Stock
              </button>
            )}

            <WishlistButton
              productId={product._id.toString()}
              product={JSON.parse(JSON.stringify(product))}
            />

          </div>

        </div>
      </div>

      {/* RELATED */}
      <RelatedProducts products={relatedProducts} />

    </div>
  );
}