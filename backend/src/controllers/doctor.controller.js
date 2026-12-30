import { doctorCreateSchema, doctorUpdateSchema } from '../validators/hospital.validator.js';
import {
  listDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor,
} from '../services/doctor.service.js';

export async function getAll(req, res, next) {
  try {
    const includeInactive = req.user?.role === 'admin' && req.query.include_inactive === 'true';
    const data = await listDoctors({
      business_id: req.user?.business_id,
      department_id: req.query.department_id,
      search: req.query.search,
      language: req.query.language,
      includeInactive,
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getOne(req, res, next) {
  try {
    const data = await getDoctorById(req.params.id, { business_id: req.user?.business_id });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function create(req, res, next) {
  try {
    const parsed = doctorCreateSchema.parse(req.body);
    const data = await createDoctor(parsed, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const parsed = doctorUpdateSchema.parse(req.body);
    const data = await updateDoctor(req.params.id, parsed, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    const data = await deleteDoctor(req.params.id, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
