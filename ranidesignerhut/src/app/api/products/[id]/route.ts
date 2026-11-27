import { NextResponse } from "next/server";
import Product from "@/app/models/Product";
import { connectDB } from "@/app/lib/mongodb";
import "@/app/models/Category";
import "@/app/models/DesignerChoice";
import mongoose from "mongoose";

// ✅ GET SINGLE PRODUCT
export async function GET(req: Request, { params }: any) {
  try {
    await connectDB();

    const { id } = await params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid product ID" },
        { status: 400 }
      );
    }

    const product = await Product.findById(id)
      .populate("category")
      .populate("designerChoices");

    if (!product) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(product);
  } catch (error: any) {
    console.error("GET Product error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch product" },
      { status: 500 }
    );
  }
}

// ✅ UPDATE PRODUCT
export async function PUT(req: Request, { params }: any) {
  try {
    await connectDB();

    const { id } = await params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid product ID" },
        { status: 400 }
      );
    }

    const body = await req.json();

    const updateData: any = {
      ...body,
      isOnSale: Boolean(body.isOnSale || Number(body.salePrice) > 0),
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
      price: Number(body.price),
      salePrice: Number(body.salePrice || 0),
      stock: Number(body.stock || 0),
    };

    // Normalize category
    const categoryId = body.category?._id || body.category;
    if (!categoryId) {
      updateData.category = null;
    } else {
      updateData.category = categoryId;
    }

    // Normalize designerChoices
    if (Array.isArray(body.designerChoices)) {
      updateData.designerChoices = body.designerChoices
        .map((dc: any) => (typeof dc === "object" && dc?._id ? dc._id : dc))
        .filter((dcId: any) => dcId && mongoose.Types.ObjectId.isValid(dcId));
    } else {
      updateData.designerChoices = [];
    }

    // Validate that product has at least category or designer choice (can have both!)
    const hasCategory = !!updateData.category;
    const hasDesigner = updateData.designerChoices && updateData.designerChoices.length > 0;

    if (!hasCategory && !hasDesigner) {
      return NextResponse.json(
        { error: "Product must have at least a category or a designer choice." },
        { status: 400 }
      );
    }

    const product = await Product.findByIdAndUpdate(id, updateData, { new: true })
      .populate("category")
      .populate("designerChoices");

    if (!product) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(product);
  } catch (error: any) {
    console.error("PUT Product error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update product" },
      { status: 400 }
    );
  }
}

// ✅ DELETE PRODUCT
export async function DELETE(req: Request, { params }: any) {
  try {
    await connectDB();

    const { id } = await params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid product ID" },
        { status: 400 }
      );
    }

    const deleted = await Product.findByIdAndDelete(id);

    if (!deleted) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Deleted successfully" });
  } catch (error: any) {
    console.error("DELETE Product error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete product" },
      { status: 500 }
    );
  }
}
