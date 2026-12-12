
const REQUIRED_FIELDS = {
    title: "Title",
    designation: "Designation",
    desc1: "Description 1",
    desc2: "Description 2",
    desc3: "Description 3",
};

export const validateOrganizationDetails = (form) => {
    const errors = {};

    Object.entries(REQUIRED_FIELDS).forEach(([field, label]) => {
        if (!form[field]?.trim()) {
            errors[field] = `${label} is required`;
        }
    });

    if (form.title?.trim().length > 255) {
        errors.title = "Title must not exceed 255 characters";
    }

    if (form.designation?.trim().length > 150) {
        errors.designation =
            "Designation must not exceed 150 characters";
    }

    if (
        typeof File !== "undefined" &&
        form.img1 instanceof File
    ) {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif",
        ];

        if (!allowedTypes.includes(form.img1.type)) {
            errors.img1 =
                "Only JPG, PNG, WEBP and GIF images are allowed";
        } else if (form.img1.size > 5 * 1024 * 1024) {
            errors.img1 =
                "Image size must not exceed 5 MB";
        }
    }

    return errors;
};
