import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarCheck, CheckCircle2, Clock, Lock, Phone, ShieldCheck, Stethoscope } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import { api } from '../services/api';

function getTodayIst() {
  return new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);
}

export default function BookAppointmentPage() {
  const [searchParams] = useSearchParams();
  const initialDoctorId = searchParams.get('doctor') || '';

  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [slots, setSlots] = useState([]);

  const [departmentId, setDepartmentId] = useState('');
  const [doctorId, setDoctorId] = useState(initialDoctorId);
  const [date, setDate] = useState(getTodayIst());
  const [slotId, setSlotId] = useState('');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');

  const [otpSent, setOtpSent] = useState(false);
  const [demoOtp, setDemoOtp] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [patientToken, setPatientToken] = useState(() => sessionStorage.getItem('careconnect_patient_token') || '');
  const [verifiedPhone, setVerifiedPhone] = useState(() => sessionStorage.getItem('careconnect_patient_phone') || '');

  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookingResult, setBookingResult] = useState(null);

  useEffect(() => {
    Promise.all([api.get('/departments'), api.get('/doctors')])
      .then(([dRes, docRes]) => {
        const depts = dRes.data.data || [];
        const docs = docRes.data.data || [];
        setDepartments(depts);
        setDoctors(docs);

        if (initialDoctorId) {
          const matchedDoc = docs.find((d) => d.id === initialDoctorId);
          if (matchedDoc) {
            setDepartmentId(matchedDoc.department_id);
            setDoctorId(matchedDoc.id);
            return;
          }
        }
        if (depts[0]) {
          setDepartmentId(depts[0].id);
          const firstDoc = docs.find((d) => d.department_id === depts[0].id);
          if (firstDoc) setDoctorId(firstDoc.id);
        }
      })
      .catch((err) => setError(err.response?.data?.error || 'Failed to load hospital data'));
  }, [initialDoctorId]);

  const deptDoctors = departmentId ? doctors.filter((d) => d.department_id === departmentId) : doctors;

  useEffect(() => {
    if (!doctorId) {
      setSlots([]);
      setSlotId('');
      return;
    }
    setLoadingSlots(true);
    setSlotId('');
    api
      .get('/slots', { params: { doctor_id: doctorId, date } })
      .then((res) => setSlots(res.data.data || []))
      .catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false));
  }, [doctorId, date]);

  function handleDepartmentChange(newDeptId) {
    setDepartmentId(newDeptId);
    const firstDoc = doctors.find((d) => d.department_id === newDeptId);
    setDoctorId(firstDoc ? firstDoc.id : '');
    setSlotId('');
  }

  async function handleSendOtp() {
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/otp/send', { phone });
      setDemoOtp(res.data.data.demo_otp);
      setOtpCode(res.data.data.demo_otp);
      setOtpSent(true);
    } catch (err) {
      setError(err.response?.data?.details?.[0]?.message || err.response?.data?.error || 'Unable to send OTP');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOtp() {
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/otp/verify', { phone, code: otpCode, full_name: fullName });
      const { patient_token, patient } = res.data.data;
      sessionStorage.setItem('careconnect_patient_token', patient_token);
      sessionStorage.setItem('careconnect_patient_phone', patient.phone);
      setPatientToken(patient_token);
      setVerifiedPhone(patient.phone);
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid OTP');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmBooking(e) {
    e.preventDefault();
    if (!slotId) {
      setError('Please select a date and time slot.');
      return;
    }
    if (!patientToken) {
      setError('Please verify your phone number with OTP first.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post(
        '/appointments',
        { doctor_id: doctorId, slot_id: slotId, reason },
        { headers: { 'x-patient-token': patientToken } }
      );
      setBookingResult(res.data.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to book appointment');
    } finally {
      setSubmitting(false);
    }
  }

  const selectedDoctor = doctors.find((d) => d.id === doctorId);

  if (bookingResult) {
    return (
      <PublicLayout>
        <section className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
          <div className="bg-white rounded-2xl border border-teal-200 shadow-sm p-8 text-center space-y-6">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-teal-50 text-[#0d9488] flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">Booking Confirmed</p>
              <h1 className="font-display text-3xl font-bold text-[#0b2545]">Appointment Booked!</h1>
              <p className="text-sm text-slate-600">
                Save your booking reference below. Please arrive 15 minutes early.
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 text-left space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Booking Reference</span>
                <span className="font-bold text-[#1d4ed8]">{bookingResult.booking_ref}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Doctor</span>
                <span className="font-semibold text-[#0b2545]">{bookingResult.doctor?.full_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Department</span>
                <span>{bookingResult.department?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date &amp; Time (IST)</span>
                <span className="font-semibold">
                  {bookingResult.slot?.slot_date} • {bookingResult.slot?.start_time?.slice(0, 5)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d4ed8] text-xs font-semibold">
                  {bookingResult.status}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to="/my-records"
                className="px-6 py-3 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-sm font-semibold transition-colors"
              >
                Track Live Status
              </Link>
              <button
                type="button"
                onClick={() => {
                  setBookingResult(null);
                  setSlotId('');
                }}
                className="px-6 py-3 rounded-xl bg-white border border-slate-300 text-[#0b2545] text-sm font-semibold cursor-pointer"
              >
                Book Another
              </button>
            </div>
          </div>
        </section>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">Online OPD Booking</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0b2545]">
            Book an Appointment
          </h1>
          <p className="text-slate-600 text-sm sm:text-base">
            Select a department, doctor, and open Asia/Kolkata slot, then verify your mobile number.
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleConfirmBooking} className="space-y-6">
          {/* Step 1: Department, Doctor & Date */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
            <h2 className="font-display font-bold text-lg text-[#0b2545] flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-[#1d4ed8]" />
              1. Choose Department, Doctor &amp; Date
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Department</label>
                <select
                  value={departmentId}
                  onChange={(e) => handleDepartmentChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Doctor</label>
                <select
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {deptDoctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.full_name} (₹{doc.consultation_fee})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Date (IST)</label>
                <input
                  type="date"
                  min={getTodayIst()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            {selectedDoctor && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-600 flex flex-wrap justify-between gap-2">
                <span>
                  <strong className="text-[#0b2545]">{selectedDoctor.full_name}</strong> •{' '}
                  {selectedDoctor.specialization} ({selectedDoctor.qualification})
                </span>
                <span className="font-semibold text-[#1d4ed8]">Fee: ₹{selectedDoctor.consultation_fee}</span>
              </div>
            )}

            {/* Slot Picker */}
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-slate-600">
                Available Time Slots (Asia/Kolkata)
              </label>
              {loadingSlots ? (
                <p className="text-xs text-slate-500">Checking available slots...</p>
              ) : slots.length === 0 ? (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-500">
                  No open slots on {date} (Sundays are closed for routine OPD, or all slots are booked). Try another date.
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {slots.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSlotId(s.id)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                        slotId === s.id
                          ? 'bg-[#1d4ed8] border-[#1d4ed8] text-white shadow-xs'
                          : 'bg-white border-slate-300 text-[#0b2545] hover:border-[#1d4ed8]'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 mx-auto mb-1 opacity-75" />
                      {s.start_time.slice(0, 5)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Step 2: Patient Details & Simulated OTP Verification */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
            <h2 className="font-display font-bold text-lg text-[#0b2545] flex items-center gap-2">
              <Phone className="w-5 h-5 text-[#0d9488]" />
              2. Patient Details &amp; Phone Verification
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter patient full name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  10-Digit Mobile Number
                </label>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  <button
                    type="button"
                    disabled={submitting || !phone.trim()}
                    onClick={handleSendOtp}
                    className="px-4 py-2.5 rounded-xl bg-[#0b2545] hover:bg-[#133868] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer shrink-0"
                  >
                    {otpSent ? 'Resend OTP' : 'Send OTP'}
                  </button>
                </div>
              </div>
            </div>

            {otpSent && !patientToken && (
              <div className="rounded-xl bg-teal-50 border border-teal-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-teal-900">
                    Simulated OTP (Demo only — expires in 5 minutes):
                  </span>
                  <span className="px-3 py-1 rounded-lg bg-white border border-teal-300 font-bold text-base tracking-widest text-[#0b2545]">
                    {demoOtp}
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    maxLength={6}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-teal-300 bg-white text-sm"
                  />
                  <button
                    type="button"
                    disabled={submitting || otpCode.length !== 6}
                    onClick={handleVerifyOtp}
                    className="px-4 py-2 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    Verify OTP
                  </button>
                </div>
              </div>
            )}

            {patientToken && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-800 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-semibold">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Phone verified ({verifiedPhone || phone})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    sessionStorage.removeItem('careconnect_patient_token');
                    sessionStorage.removeItem('careconnect_patient_phone');
                    setPatientToken('');
                    setVerifiedPhone('');
                  }}
                  className="text-emerald-700 underline cursor-pointer"
                >
                  Change number
                </button>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Reason for Visit (Optional)
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., Routine checkup, knee pain, fever"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                Only your verified mobile number can view or modify this booking.
              </p>
              <button
                type="submit"
                disabled={submitting || !slotId || !patientToken}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-sm font-semibold shadow-sm disabled:opacity-50 cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4" />
                {submitting ? 'Confirming...' : 'Confirm Appointment'}
              </button>
            </div>
          </div>
        </form>
      </section>
    </PublicLayout>
  );
}
