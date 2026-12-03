import fs from "node:fs";
import path from "node:path";
import dns from "node:dns";
import { v2 as cloudinary } from "cloudinary";
import mongoose from "mongoose";

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function sanitizeBaseName(filename) {
  const withoutExt = filename.replace(/\.[^/.]+$/, "");
  const cleaned = withoutExt
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
  return cleaned || "asset";
}

async function main() {
  const projectRoot = process.cwd();
  loadEnvFile(path.join(projectRoot, ".env"));

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const mongoUri = process.env.MONGODB_URI?.trim();

  if (!cloudName || !apiKey || !apiSecret || apiSecret === "YOUR_CLOUDINARY_API_SECRET") {
    throw new Error(
      "Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET in .env"
    );
  }
  if (!mongoUri) {
    throw new Error("Missing MONGODB_URI in .env");
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  try {
    dns.setServers(["8.8.8.8", "8.8.4.4"]);
  } catch {}

  await mongoose.connect(mongoUri, { dbName: "rani-jeweller" });
  const db = mongoose.connection.db;
  const uploadsDir = path.join(projectRoot, "public", "uploads");
  const uploadedCache = new Map();

  async function migrateUrl(url) {
    if (!url || typeof url !== "string") return url;
    if (url.startsWith("http://") || url.startsWith("https://")) return url;

    let fileName = null;
    if (url.startsWith("/uploads/")) {
      fileName = url.slice("/uploads/".length);
    } else if (!url.startsWith("/") && fs.existsSync(path.join(uploadsDir, url))) {
      fileName = url;
    }

    if (!fileName) return url;
    if (uploadedCache.has(fileName)) return uploadedCache.get(fileName);

    const localPath = path.join(uploadsDir, fileName);
    if (!fs.existsSync(localPath)) {
      console.warn(`File not found on disk, skipping: ${localPath}`);
      return url;
    }

    const result = await cloudinary.uploader.upload(localPath, {
      folder: "ranidesignerhut",
      public_id: `${Date.now()}-${sanitizeBaseName(fileName)}`,
      resource_type: "auto",
    });

    uploadedCache.set(fileName, result.secure_url);
    console.log(`Uploaded ${fileName} -> ${result.secure_url}`);
    return result.secure_url;
  }

  // 1. Products
  const productsCol = db.collection("products");
  const products = await productsCol.find({ images: { $exists: true, $ne: [] } }).toArray();
  let updatedProducts = 0;
  for (const prod of products) {
    if (!Array.isArray(prod.images)) continue;
    const nextImages = [];
    let changed = false;
    for (const img of prod.images) {
      const migrated = await migrateUrl(img);
      if (migrated !== img) changed = true;
      nextImages.push(migrated);
    }
    if (changed) {
      await productsCol.updateOne({ _id: prod._id }, { $set: { images: nextImages } });
      updatedProducts++;
    }
  }

  // 2. Categories
  const categoriesCol = db.collection("categories");
  const categories = await categoriesCol.find({ image: { $exists: true } }).toArray();
  let updatedCategories = 0;
  for (const cat of categories) {
    const migrated = await migrateUrl(cat.image);
    if (migrated !== cat.image) {
      await categoriesCol.updateOne({ _id: cat._id }, { $set: { image: migrated } });
      updatedCategories++;
    }
  }

  // 3. Designer Choices
  const dcCol = db.collection("designerchoices");
  const choices = await dcCol.find({ image: { $exists: true } }).toArray();
  let updatedChoices = 0;
  for (const dc of choices) {
    const migrated = await migrateUrl(dc.image);
    if (migrated !== dc.image) {
      await dcCol.updateOne({ _id: dc._id }, { $set: { image: migrated } });
      updatedChoices++;
    }
  }

  // 4. Orders
  const ordersCol = db.collection("orders");
  const orders = await ordersCol.find({ "items.0": { $exists: true } }).toArray();
  let updatedOrders = 0;
  for (const order of orders) {
    if (!Array.isArray(order.items)) continue;
    let changed = false;
    const nextItems = [];
    for (const item of order.items) {
      const migrated = await migrateUrl(item.image);
      if (migrated !== item.image) changed = true;
      nextItems.push({ ...item, image: migrated });
    }
    if (changed) {
      await ordersCol.updateOne({ _id: order._id }, { $set: { items: nextItems } });
      updatedOrders++;
    }
  }

  console.log("Migration complete:", {
    uniqueFilesUploaded: uploadedCache.size,
    updatedProducts,
    updatedCategories,
    updatedChoices,
    updatedOrders,
  });

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
