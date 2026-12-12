
const REQUIRED_FIELDS = {
  college_name: "College name",
  college_name_telugu: "College name (Telugu)",
  affiliation: "University affiliation",
  accreditation: "NAAC accreditation",
  recognition: "UGC recognition",
  identification: "Government identification",
  address: "College address",
};

const FIELD_LIMITS = {
  college_name: 255,
  college_name_telugu: 500,
  affiliation: 1000,
  accreditation: 1000,
  recognition: 1000,
  identification: 1000,
  address: 500,
};

const REQUIRED_IMAGES = [
  "college_logo",
  "university_logo",
];

const ALL_IMAGES = [
  ...REQUIRED_IMAGES,
  "bannerimg1",
  "bannerimg2",
  "bannerimg3",
  "bannerimg4",
  "bannerimg5",
  "bannerimg6",
  "bannerimg7",
];

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

export const validateCollegeProfile = (data, files = {}) => {
  const errors = {};

  Object.entries(REQUIRED_FIELDS).forEach(([field, label]) => {
    const value = String(data[field] ?? "").trim();

    if (!value) {
      errors[field] = `${label} is required.`;
      return;
    }

    if (value.length > FIELD_LIMITS[field]) {
      errors[field] =
        `${label} cannot exceed ${FIELD_LIMITS[field]} characters.`;
    }
  });

  const collegeName = String(data.college_name ?? "").trim();

  if (collegeName && collegeName.length < 3) {
    errors.college_name =
      "College name must contain at least 3 characters.";
  }

  REQUIRED_IMAGES.forEach((field) => {
    if (!files[field] && !data[field]) {
      errors[field] =
        `${field === "college_logo" ? "College logo" : "University logo"} is required.`;
    }
  });

  ALL_IMAGES.forEach((field) => {
    const file = files[field];

    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      errors[field] = "Only JPG, PNG, WEBP and GIF images are allowed.";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      errors[field] = "Image size must not exceed 5 MB.";
    }
  });

  return errors;
};
