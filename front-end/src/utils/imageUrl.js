const BACKEND_URL = (
    process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000"
).replace(/\/$/, "");

export const getImageUrl = (image) => {
    if (!image || image instanceof File) return "";

    if (/^https?:\/\//i.test(image)) {
        return image;
    }

    if (image.startsWith("/uploads/")) {
        return `${BACKEND_URL}${image}`;
    }

    return image;
};