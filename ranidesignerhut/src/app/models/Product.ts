import mongoose from "mongoose";

const ProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },

    slug: { type: String, required: true },

    price: { type: Number, required: true },

    salePrice: Number,

    shortDescription: String,
    longDescription: String,

    images: [String],

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: false,
      default: null,
    },

    stock: {
      type: Number,
      default: 0,
    },

    material: String,
    stone: String,
    sku: String,

    isFeatured: {
      type: Boolean,
      default: false,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    designerChoices: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "DesignerChoice",
      default: [],
    },
  },
  { timestamps: true }
);

// ✅ Validate that product has at least a category OR a designer choice (can have both!)
ProductSchema.pre("save", function (this: any) {
  const hasCategory = !!this.category;
  const hasDesigner = this.designerChoices && this.designerChoices.length > 0;

  if (!hasCategory && !hasDesigner) {
    throw new Error("Product must have at least a category or a designer choice.");
  }
});

export default mongoose.models.Product ||
  mongoose.model("Product", ProductSchema);
