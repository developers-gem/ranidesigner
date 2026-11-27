import { NextResponse } from "next/server";
import Product from "@/app/models/Product";
import { connectDB } from "@/app/lib/mongodb";
import "@/app/models/Category";
import "@/app/models/DesignerChoice";
import mongoose from "mongoose";

function generateSlug(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// ✅ GET PRODUCTS
export async function GET(req: Request) {
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const ids = searchParams.get("ids");
    const search = searchParams.get("search");

    let query: any = {};

    if (ids) {
      const idArray = ids
        .split(",")
        .map((id) => id.trim())
        .filter((id) => mongoose.Types.ObjectId.isValid(id));
      query._id = { $in: idArray };
    } else if (search) {
      query.name = { $regex: search, $options: "i" };
    }

    const products = await Product.find(query)
      .populate("category")
      .populate("designerChoices")
      .sort({ createdAt: -1 });

    return NextResponse.json(products);
  } catch (error: any) {
    console.error("GET Products error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch products" },
      { status: 500 }
    );
  }
}

// ✅ CREATE PRODUCT
export async function POST(req: Request) {
  try {
    await connectDB();

    const data = await req.json();

    if (!data.name || data.price === undefined || data.price === "") {
      return NextResponse.json(
        { error: "Product name and price are required." },
        { status: 400 }
      );
    }

    let baseSlug = generateSlug(data.name);
    let slug = baseSlug;
    let count = 1;
    while (await Product.findOne({ slug })) {
      slug = `${baseSlug}-${count}`;
      count++;
    }

    const categoryId = data.category?._id || data.category;
    const designerChoices = Array.isArray(data.designerChoices)
      ? data.designerChoices
          .map((dc: any) => (typeof dc === "object" && dc?._id ? dc._id : dc))
          .filter((dcId: any) => dcId && mongoose.Types.ObjectId.isValid(dcId))
      : [];

    const hasCategory = !!categoryId;
    const hasDesigner = designerChoices.length > 0;

    if (!hasCategory && !hasDesigner) {
      return NextResponse.json(
        { error: "Product must have at least a category or a designer choice." },
        { status: 400 }
      );
    }

    const productData: any = {
      ...data,
      slug,
      category: hasCategory ? categoryId : null,
      designerChoices,
      isOnSale: Boolean(data.isOnSale || Number(data.salePrice) > 0),
      isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
      price: Number(data.price),
      salePrice: Number(data.salePrice || 0),
      stock: Number(data.stock || 0),
    };

    const product = await Product.create(productData);
    return NextResponse.json(product, { status: 201 });
  } catch (error: any) {
    console.error("POST Product error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create product" },
      { status: 400 }
    );
  }
}
