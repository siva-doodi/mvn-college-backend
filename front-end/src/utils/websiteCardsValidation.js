
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

export const validateWebsiteCard = (form) => {
  const errors = {};

  if (!form.title?.trim()) {
    errors.title = "Title is required";
  } else if (form.title.trim().length > 255) {
    errors.title = "Title cannot exceed 255 characters";
  }

  if (form.subtitle?.length > 255) {
    errors.subtitle = "Subtitle cannot exceed 255 characters";
  }

  if (!form.slug?.trim()) {
    errors.slug = "Slug is required";
  } else if (form.slug.trim().length > 255) {
    errors.slug = "Slug cannot exceed 255 characters";
  } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim())) {
    errors.slug =
      "Use lowercase letters, numbers and hyphens only";
  }

  if (form.img1 instanceof File) {
    if (!ALLOWED_IMAGE_TYPES.includes(form.img1.type)) {
      errors.img1 = "Only JPG, PNG, WEBP and GIF images are allowed";
    } else if (form.img1.size > MAX_IMAGE_SIZE) {
      errors.img1 = "Image size must not exceed 5 MB";
    }
  }

  return errors;
};
