import {
  bookAppointmentSchema,
  rescheduleAppointmentSchema,
  staffUpdateAppointmentStatusSchema,
} from '../validators/appointment.validator.js';
import {
  bookAppointment,
  cancelPatientAppointment,
  getPatientAppointments,
  getPatientComplaintsPreview,
  listStaffAppointments,
  reschedulePatientAppointment,
  updateAppointmentStatusByStaff,
} from '../services/appointment.service.js';

export async function book(req, res, next) {
  try {
    const parsed = bookAppointmentSchema.parse(req.body);
    const appt = await bookAppointment({
      business_id: req.patient.business_id,
      patient_id: req.patient.id,
      doctor_id: parsed.doctor_id,
      slot_id: parsed.slot_id,
      reason: parsed.reason,
      source: 'website',
      actor_type: 'patient',
      actor_id: req.patient.id,
    });
    res.status(201).json({ success: true, data: appt });
  } catch (err) {
    next(err);
  }
}

export async function myRecords(req, res, next) {
  try {
    const [appointments, complaints] = await Promise.all([
      getPatientAppointments({
        business_id: req.patient.business_id,
        patient_id: req.patient.id,
      }),
      getPatientComplaintsPreview({
        business_id: req.patient.business_id,
        patient_id: req.patient.id,
      }),
    ]);
    res.json({
      success: true,
      data: {
        patient: req.patient,
        appointments,
        complaints,
        server_time: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function reschedule(req, res, next) {
  try {
    const parsed = rescheduleAppointmentSchema.parse(req.body);
    const updated = await reschedulePatientAppointment({
      business_id: req.patient.business_id,
      patient_id: req.patient.id,
      appointment_id: req.params.id,
      new_slot_id: parsed.new_slot_id,
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function cancel(req, res, next) {
  try {
    const updated = await cancelPatientAppointment({
      business_id: req.patient.business_id,
      patient_id: req.patient.id,
      appointment_id: req.params.id,
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function staffList(req, res, next) {
  try {
    const rows = await listStaffAppointments({
      business_id: req.user.business_id,
      status: req.query.status || undefined,
      search: req.query.search || undefined,
    });
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

export async function staffUpdateStatus(req, res, next) {
  try {
    const parsed = staffUpdateAppointmentStatusSchema.parse(req.body);
    const updated = await updateAppointmentStatusByStaff(
      { id: req.params.id, status: parsed.status },
      req.user
    );
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}
