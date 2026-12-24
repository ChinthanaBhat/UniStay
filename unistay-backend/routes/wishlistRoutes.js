const express = require("express");
const {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} = require("../controllers/wishlistController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.use(protect, authorize("student", "admin"));

router.get("/", getWishlist);
router.post("/:propertyId", addToWishlist);
router.delete("/:propertyId", removeFromWishlist);

module.exports = router;

