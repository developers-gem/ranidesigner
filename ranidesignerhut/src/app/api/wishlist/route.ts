import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Wishlist from "@/app/models/Wishlist";
import "@/app/models/Product";
import mongoose from "mongoose";

// ✅ ADD TO WISHLIST
export async function POST(req: Request) {
  try {
    await connectDB();
    const body = await req.json();
    const { userId, productId } = body;

    if (!userId || !productId) {
      return NextResponse.json(
        { error: "userId and productId are required" },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return NextResponse.json(
        { error: "Invalid productId" },
        { status: 400 }
      );
    }

    // Prevent duplicate entries
    const existing = await Wishlist.findOne({ userId, productId });
    if (existing) {
      return NextResponse.json(existing);
    }

    const item = await Wishlist.create({ userId, productId });
    return NextResponse.json(item);
  } catch (error: any) {
    console.error("POST Wishlist error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to add to wishlist" },
      { status: 500 }
    );
  }
}

// ✅ GET WISHLIST
export async function GET(req: Request) {
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json([]);
    }

    const items = await Wishlist.find({ userId })
      .populate("productId")
      .sort({ createdAt: -1 });

    // Filter out items where productId was deleted
    const validItems = items.filter((item: any) => item.productId != null);

    return NextResponse.json(validItems);
  } catch (error: any) {
    console.error("GET Wishlist error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch wishlist" },
      { status: 500 }
    );
  }
}

// ✅ REMOVE FROM WISHLIST
export async function DELETE(req: Request) {
  try {
    await connectDB();

    const body = await req.json();
    const { userId, productId } = body;

    if (!userId || !productId) {
      return NextResponse.json(
        { error: "userId and productId are required" },
        { status: 400 }
      );
    }

    // Delete all matching entries (cleans up any existing duplicates)
    await Wishlist.deleteMany({
      userId,
      productId,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("DELETE Wishlist error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to remove from wishlist" },
      { status: 500 }
    );
  }
}
