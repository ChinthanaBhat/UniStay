const express = require("express");
const {
  listPosts,
  createPost,
  deletePost,
  sendConnectRequest,
  getMyRequests,
  respondToRequest,
} = require("../controllers/roommateController");
const validate = require("../middleware/validate");
const {
  createRoommatePostSchema,
  roommateQuerySchema,
  connectRequestSchema,
  respondRequestSchema,
} = require("../validators/roommateValidators");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.use(protect, authorize("student", "admin"));

router.get("/", validate(roommateQuerySchema, "query"), listPosts);
router.post("/", validate(createRoommatePostSchema), createPost);
router.get("/requests", getMyRequests);
router.patch("/requests/:requestId", validate(respondRequestSchema), respondToRequest);
router.post("/:id/connect", validate(connectRequestSchema), sendConnectRequest);
router.delete("/:id", deletePost);

module.exports = router;

