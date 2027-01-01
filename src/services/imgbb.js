const IMGBB_API_KEY = "7d046976a4f32d80d0817d80a8327076";

export async function uploadImage(file) {
  if (!file) throw new Error("No file selected.");
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Image must be smaller than 5MB.");
  }

  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`,
    {
      method: "POST",
      body: formData
    }
  );

  const data = await response.json();
  if (!data.success) {
    throw new Error(data.error?.message || "Image upload failed.");
  }

  return data.data.url;
}

// keep backward-compatible name
export const uploadProfileImage = uploadImage;