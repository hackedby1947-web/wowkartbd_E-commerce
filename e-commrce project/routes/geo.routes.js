import express from "express";
import {
  getDivisions,
  getDistricts,
  getUpazilas,
  getUnions
} from "../controllers/geo.controller.js";

const router = express.Router();

router.get("/divisions", getDivisions);
router.get("/districts", getDistricts);
router.get("/districts/:division_id", getDistricts);
router.get("/upazilas", getUpazilas);
router.get("/upazilas/:district_id", getUpazilas);
router.get("/unions", getUnions);
router.get("/unions/upazila/:upazila_id", getUnions);

export default router;