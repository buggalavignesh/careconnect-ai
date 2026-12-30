import { loginSchema, registerSchema } from '../validators/auth.validator.js';
import { loginStaff, registerStaff } from '../services/auth.service.js';

export async function login(req, res, next) {
  try {
    const parsed = loginSchema.parse(req.body);
    const result = await loginStaff(parsed);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function register(req, res, next) {
  try {
    const parsed = registerSchema.parse(req.body);
    const result = await registerStaff(parsed);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export function me(req, res) {
  res.json({ success: true, data: { user: req.user } });
}
