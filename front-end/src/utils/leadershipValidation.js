
const REQUIRED_FIELDS = {
    title: "Title",
    person_name: "Person name",
};

const FIELD_LIMITS = {
    section_label: 255,
    title: 255,
    person_name: 255,
    designation: 255,
    organization: 255,
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
];

export const validateLeadership = (data) => {
    const errors = {};

    // Required fields
    Object.entries(REQUIRED_FIELDS).forEach(([field, label]) => {
        if (!String(data[field] ?? "").trim()) {
            errors[field] = `${label} is required.`;
        }
    });

    // Character limits
    Object.entries(FIELD_LIMITS).forEach(([field, limit]) => {
        const value = String(data[field] ?? "");

        if (value.length > limit) {
            errors[field] =
                `${field.replaceAll("_", " ")} cannot exceed ${limit} characters.`;
        }
    });

    // Image validation
    if (
        typeof File !== "undefined" &&
        data.profile_image instanceof File
    ) {
        if (!ALLOWED_IMAGE_TYPES.includes(data.profile_image.type)) {
            errors.profile_image =
                "Only JPG, PNG, WEBP and GIF images are allowed.";
        } else if (data.profile_image.size > MAX_IMAGE_SIZE) {
            errors.profile_image =
                "Image size must not exceed 5 MB.";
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
