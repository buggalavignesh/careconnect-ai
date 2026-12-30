import {
  departmentCreateSchema,
  departmentUpdateSchema,
} from '../validators/hospital.validator.js';
import {
  listDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from '../services/department.service.js';

export async function getAll(req, res, next) {
  try {
    const includeInactive = req.user?.role === 'admin' && req.query.include_inactive === 'true';
    const data = await listDepartments({
      business_id: req.user?.business_id,
      includeInactive,
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function create(req, res, next) {
  try {
    const parsed = departmentCreateSchema.parse(req.body);
    const data = await createDepartment(parsed, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const parsed = departmentUpdateSchema.parse(req.body);
    const data = await updateDepartment(req.params.id, parsed, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    const data = await deleteDepartment(req.params.id, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
