const express = require("express");
const {
  getAnalytics,
  listProperties,
  setPropertyStatus,
  listHosts,
  setHostVerification,
  listStudentApprovals,
  decideStudentApproval,
  listUsers,
  setUserStatus,
  listAdminCampuses,
  createCampus,
  deleteCampus,
  listReports,
  resolveReport,
} = require("../controllers/adminController");
const validate = require("../middleware/validate");
const { resolveReportSchema } = require("../validators/reportValidators");
const {
  listingStatusSchema,
  hostVerificationSchema,
  studentApprovalQuerySchema,
  studentApprovalDecisionSchema,
  adminListQuerySchema,
  hostListQuerySchema,
  userListQuerySchema,
  userStatusSchema,
  createCampusSchema,
} = require("../validators/adminValidators");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

// Every admin route requires a logged-in admin.
router.use(protect, authorize("admin"));

router.get("/analytics", getAnalytics);
router.get("/listings", validate(adminListQuerySchema, "query"), listProperties);
router.patch("/listings/:id/status", validate(listingStatusSchema), setPropertyStatus);
router.get("/hosts", validate(hostListQuerySchema, "query"), listHosts);
router.patch("/hosts/:id/verify", validate(hostVerificationSchema), setHostVerification);
router.get("/student-approvals", validate(studentApprovalQuerySchema, "query"), listStudentApprovals);
router.patch("/student-approvals/:id", validate(studentApprovalDecisionSchema), decideStudentApproval);
router.get("/users", validate(userListQuerySchema, "query"), listUsers);
router.patch("/users/:id/status", validate(userStatusSchema), setUserStatus);
router.get("/campuses", listAdminCampuses);
router.post("/campuses", validate(createCampusSchema), createCampus);
router.delete("/campuses/:id", deleteCampus);
router.get("/reports", listReports);
router.patch("/reports/:id", validate(resolveReportSchema), resolveReport);

module.exports = router;