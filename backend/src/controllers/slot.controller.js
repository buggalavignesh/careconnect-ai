import { slotQuerySchema, generateSlotsSchema } from '../validators/hospital.validator.js';
import { listSlots, generateSlots } from '../services/slot.service.js';

export async function getAll(req, res, next) {
  try {
    const parsed = slotQuerySchema.parse(req.query);
    const data = await listSlots({
      business_id: req.user?.business_id,
      doctor_id: parsed.doctor_id,
      date: parsed.date,
      include_unavailable: parsed.include_unavailable === 'true',
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function generate(req, res, next) {
  try {
    const parsed = generateSlotsSchema.parse(req.body);
    const data = await generateSlots(parsed, req.user);
    res.status(201).json({ success: true, data, count: data.length });
  } catch (err) {
    next(err);
  }
}
