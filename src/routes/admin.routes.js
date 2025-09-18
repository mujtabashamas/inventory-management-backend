const express = require("express");
const router = express.Router();

const { waitlist, getWaitlist } = require("../controllers/admin.controller");

// Public: add an email to admin waitlist
// router.post("/waitlist", waitlist);

// Public: fetch waitlist entries
router.get("/waitlist", getWaitlist);

module.exports = router;
