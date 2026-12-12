
const REQUIRED_FIELDS = {
    section_label: "Section label",
    title: "College title",
    subtitle: "Subtitle",
    image_title: "Image title",
    image_location: "Image location",
    desc1: "Description 1",
    desc2: "Description 2",
    desc3: "Description 3",
    stat1_value: "Statistic 1 value",
    stat1_label: "Statistic 1 label",
    stat2_value: "Statistic 2 value",
    stat2_label: "Statistic 2 label",
    stat3_value: "Statistic 3 value",
    stat3_label: "Statistic 3 label",
};

const FIELD_LIMITS = {
    section_label: 255,
    title: 255,
    subtitle: 255,
    image_title: 255,
    image_location: 255,
    stat1_value: 50,
    stat1_label: 255,
    stat2_value: 50,
    stat2_label: 255,
    stat3_value: 50,
    stat3_label: 255,
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
];

export const validateAboutUs = (data) => {
    const errors = {};

    // Check every required text field
    Object.entries(REQUIRED_FIELDS).forEach(([field, label]) => {
        const value = String(data[field] ?? "").trim();

        if (!value) {
            errors[field] = `${label} is required.`;
        }
    });

    // Check image is required
    if (!data.image) {
        errors.image = "About Us image is required.";
    }

    // Check character limits
    Object.entries(FIELD_LIMITS).forEach(([field, limit]) => {
        const value = String(data[field] ?? "");

        if (value.length > limit) {
            errors[field] =
                `${REQUIRED_FIELDS[field]} cannot exceed ${limit} characters.`;
        }
    });

    // Check uploaded image type and size
    if (
        typeof File !== "undefined" &&
        data.image instanceof File
    ) {
        if (!ALLOWED_IMAGE_TYPES.includes(data.image.type)) {
            errors.image =
                "Only JPG, PNG, WEBP and GIF images are allowed.";
        } else if (data.image.size > MAX_IMAGE_SIZE) {
            errors.image =
                "Image size must not exceed 5 MB.";
        }
    }

    return errors;
};
