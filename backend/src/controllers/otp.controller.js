import { sendOtpSchema, verifyOtpSchema } from '../validators/otp.validator.js';
import { sendSimulatedOtp, verifySimulatedOtp } from '../services/otp.service.js';

export async function sendOtp(req, res, next) {
  try {
    const parsed = sendOtpSchema.parse(req.body);
    const result = await sendSimulatedOtp(parsed);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function verifyOtp(req, res, next) {
  try {
    const parsed = verifyOtpSchema.parse(req.body);
    const result = await verifySimulatedOtp(parsed);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
