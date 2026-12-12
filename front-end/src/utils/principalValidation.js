
const REQUIRED_FIELDS = {
    section_label: "Section label",
    title: "Principal title",
    designation: "Designation",
    qualification: "Qualification",
    image_title: "Image title",
    image_subtitle: "Image subtitle",
    desc1: "Description 1",
    desc2: "Description 2",
    desc3: "Description 3",
    organization: "Organization",
};

const FIELD_LIMITS = {
    section_label: 255,
    title: 255,
    designation: 255,
    qualification: 255,
    image_title: 255,
    image_subtitle: 255,
    organization: 255,
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
];

export const validatePrincipal = (data) => {
    const errors = {};

    // Required text fields
    Object.entries(REQUIRED_FIELDS).forEach(([field, label]) => {
        if (!String(data[field] ?? "").trim()) {
            errors[field] = `${label} is required.`;
        }
    });

    // Image validation
    if (!data.image) {
        errors.image = "Principal image is required.";
    }

    // Text field length validation
    Object.entries(FIELD_LIMITS).forEach(([field, limit]) => {
        const value = String(data[field] ?? "");

        if (value.length > limit) {
            errors[field] =
                `${REQUIRED_FIELDS[field]} cannot exceed ${limit} characters.`;
        }
    });

    // Validate only newly selected image files
    if (
        typeof File !== "undefined" &&
        data.image instanceof File
    ) {
        if (!ALLOWED_IMAGE_TYPES.includes(data.image.type)) {
            errors.image =
                "Only JPG, PNG, WEBP and GIF images are allowed.";
        } else if (data.image.size > MAX_IMAGE_SIZE) {
            errors.image = "Image size must not exceed 5 MB.";
        }
    }

    // Display order validation
    const displayOrder = Number(data.display_order);

    if (
        data.display_order === "" ||
        !Number.isInteger(displayOrder) ||
        displayOrder < 0
    ) {
        errors.display_order =
            "Display order must be a valid non-negative number.";
    }

    return errors;
};
