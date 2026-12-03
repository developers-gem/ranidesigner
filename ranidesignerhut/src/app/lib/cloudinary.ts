import { v2 as cloudinary, UploadApiResponse } from "cloudinary";

const DEFAULT_FOLDER = "ranidesignerhut";

function configureCloudinary() {
  const cloudinaryUrl = process.env.CLOUDINARY_URL?.trim();
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (cloudName && apiKey && apiSecret && apiSecret !== "YOUR_CLOUDINARY_API_SECRET") {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    return;
  }

  if (cloudinaryUrl && !cloudinaryUrl.includes("<your_api_secret>")) {
    cloudinary.config({
      cloudinary_url: cloudinaryUrl,
      secure: true,
    });
    return;
  }

  throw new Error(
    "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env."
  );
}

function sanitizeBaseName(filename?: string): string {
  if (!filename) return "image";
  const withoutExt = filename.replace(/\.[^/.]+$/, "");
  const cleaned = withoutExt
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
  return cleaned || "image";
}

export async function uploadToCloudinary(
  buffer: Buffer,
  options?: { folder?: string; filename?: string }
): Promise<UploadApiResponse> {
  configureCloudinary();

  const folder = options?.folder || DEFAULT_FOLDER;
  const publicId = `${Date.now()}-${sanitizeBaseName(options?.filename)}`;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        if (!result) {
          reject(new Error("Cloudinary returned an empty upload result"));
          return;
        }
        resolve(result);
      }
    );

    stream.end(buffer);
  });
}

export function extractPublicIdFromUrl(url: string): string | null {
  if (!url || !url.includes("res.cloudinary.com")) {
    return null;
  }

  // Matches .../upload/(optional transformations)/(optional v12345)/<public_id>.<ext>
  const uploadMarker = "/upload/";
  const idx = url.indexOf(uploadMarker);
  if (idx === -1) return null;

  let afterUpload = url.slice(idx + uploadMarker.length);
  // Strip query string if any
  afterUpload = afterUpload.split("?")[0];

  const segments = afterUpload.split("/");
  // Drop transformation segments or version segment (v123456)
  const versionIndex = segments.findIndex((seg) => /^v\d+$/.test(seg));
  const publicIdSegments =
    versionIndex !== -1 ? segments.slice(versionIndex + 1) : segments;

  if (publicIdSegments.length === 0) return null;

  const joined = publicIdSegments.join("/");
  return joined.replace(/\.[^/.]+$/, "");
}

export async function deleteFromCloudinary(urlOrPublicId: string): Promise<void> {
  configureCloudinary();

  const publicId = urlOrPublicId.startsWith("http")
    ? extractPublicIdFromUrl(urlOrPublicId)
    : urlOrPublicId;

  if (!publicId) return;

  await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
}
