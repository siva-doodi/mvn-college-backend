const express = require("express");

const router = express.Router();

const {
    getOrganizationSubBySlug,
} = require("../../controllers/college-website/organizationSubController");

router.get("/:slug", getOrganizationSubBySlug);

module.exports = router;