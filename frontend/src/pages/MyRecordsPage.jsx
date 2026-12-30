import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  Clock,
  LogOut,
  MessageSquareWarning,
  Phone,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import { api } from '../services/api';

function formatIstTimestamp(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

function AppointmentTimeline({ appointment }) {
  const { status, created_at, updated_at } = appointment;

  if (status === 'Cancelled') {
    return (
      <div className="mt-4 pt-4 border-t border-slate-100">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
          Live Status Timeline
        </p>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
            <span>Booked</span>
          </div>
          <div className="h-0.5 flex-1 bg-red-200" />
          <div className="flex items-center gap-2 text-xs font-semibold text-red-700">
            <span className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
              <XCircle className="w-3.5 h-3.5" />
            </span>
            <span>Cancelled ({formatIstTimestamp(updated_at)})</span>
          </div>
        </div>
      </div>
    );
  }

  const steps = [
    { key: 'Booked', label: status === 'Rescheduled' ? 'Rescheduled' : 'Booked', time: created_at },
    { key: 'Confirmed', label: 'Confirmed by Hospital', time: status === 'Confirmed' || status === 'Completed' ? updated_at : null },
    { key: 'Completed', label: 'Visit Completed', time: status === 'Completed' ? updated_at : null },
  ];

  const activeIndex =
    status === 'Completed' ? 2 : status === 'Confirmed' ? 1 : 0;

  return (
    <div className="mt-4 pt-4 border-t border-slate-100">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Live Status Timeline
        </p>
        <span className="text-[11px] text-slate-500">
          Updated {formatIstTimestamp(updated_at)} IST
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {steps.map((step, idx) => {
          const reached = idx <= activeIndex;
          const isCurrent = idx === activeIndex;
          return (
            <div key={step.key} className="relative flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors ${
                    reached
                      ? isCurrent
                        ? 'bg-[#1d4ed8] text-white ring-4 ring-blue-100'
                        : 'bg-[#0d9488] text-white'
                      : 'bg-slate-100 text-slate-400 border border-slate-200'
                  }`}
                >
                  {reached ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                </span>
                {idx < steps.length - 1 && (
                  <div
                    className={`h-0.5 flex-1 rounded ${
                      idx < activeIndex ? 'bg-[#0d9488]' : 'bg-slate-200'
                    }`}
                  />
                )}
              </div>
              <p className={`text-xs font-semibold ${reached ? 'text-[#0b2545]' : 'text-slate-400'}`}>
                {step.label}
              </p>
              {step.time && (
                <p className="text-[10px] text-slate-500">{formatIstTimestamp(step.time)}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function MyRecordsPage() {
  const [phone, setPhone] = useState(() => sessionStorage.getItem('careconnect_patient_phone') || '');
  const [otpSent, setOtpSent] = useState(false);
  const [demoOtp, setDemoOtp] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [token, setToken] = useState(() => sessionStorage.getItem('careconnect_patient_token') || '');

  const [patient, setPatient] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Reschedule modal/panel state
  const [rescheduleAppt, setRescheduleAppt] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState(() =>
    new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10)
  );
  const [availableSlots, setAvailableSlots] = useState([]);
  const [newSlotId, setNewSlotId] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const fetchMyRecords = useCallback(
    async ({ silent = false } = {}) => {
      if (!token) return;
      if (silent) setRefreshing(true);
      else setLoading(true);

      try {
        const res = await api.get('/appointments/my', {
          headers: { 'x-patient-token': token },
        });
        const data = res.data.data;
        setPatient(data.patient);
        setAppointments(data.appointments || []);
        setComplaints(data.complaints || []);
        setLastUpdated(new Date().toISOString());
        setError('');
      } catch (err) {
        if (err.response?.status === 401) {
          sessionStorage.removeItem('careconnect_patient_token');
          sessionStorage.removeItem('careconnect_patient_phone');
          setToken('');
        }
        setError(err.response?.data?.error || 'Failed to load your records');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token]
  );

  // Initial fetch + automatic 10-second live polling without page reload
  useEffect(() => {
    if (!token) return;
    fetchMyRecords();
    const intervalId = setInterval(() => {
      fetchMyRecords({ silent: true });
    }, 10000);
    return () => clearInterval(intervalId);
  }, [token, fetchMyRecords]);

  // Load slots when rescheduling
  useEffect(() => {
    if (!rescheduleAppt) return;
    api
      .get('/slots', { params: { doctor_id: rescheduleAppt.doctor_id, date: rescheduleDate } })
      .then((res) => {
        const list = (res.data.data || []).filter((s) => s.id !== rescheduleAppt.slot_id);
        setAvailableSlots(list);
        setNewSlotId(list[0]?.id || '');
      })
      .catch(() => setAvailableSlots([]));
  }, [rescheduleAppt, rescheduleDate]);

  async function handleSendOtp(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/otp/send', { phone });
      setDemoOtp(res.data.data.demo_otp);
      setOtpCode(res.data.data.demo_otp);
      setOtpSent(true);
    } catch (err) {
      setError(err.response?.data?.details?.[0]?.message || err.response?.data?.error || 'Unable to send OTP');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/otp/verify', { phone, code: otpCode });
      const { patient_token, patient: pat } = res.data.data;
      sessionStorage.setItem('careconnect_patient_token', patient_token);
      sessionStorage.setItem('careconnect_patient_phone', pat.phone);
      setToken(patient_token);
      setPatient(pat);
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  }

  async function handleRescheduleSubmit() {
    if (!rescheduleAppt || !newSlotId) return;
    setActionBusy(true);
    setError('');
    try {
      await api.patch(
        `/appointments/${rescheduleAppt.id}/reschedule`,
        { new_slot_id: newSlotId },
        { headers: { 'x-patient-token': token } }
      );
      setRescheduleAppt(null);
      await fetchMyRecords({ silent: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to reschedule appointment');
    } finally {
      setActionBusy(false);
    }
  }

  async function handleCancel(appointmentId, ref) {
    if (!window.confirm(`Cancel appointment ${ref}?`)) return;
    setActionBusy(true);
    setError('');
    try {
      await api.patch(
        `/appointments/${appointmentId}/cancel`,
        {},
        { headers: { 'x-patient-token': token } }
      );
      await fetchMyRecords({ silent: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to cancel appointment');
    } finally {
      setActionBusy(false);
    }
  }

  function handleSignOutPatient() {
    sessionStorage.removeItem('careconnect_patient_token');
    sessionStorage.removeItem('careconnect_patient_phone');
    setToken('');
    setPatient(null);
    setAppointments([]);
    setComplaints([]);
    setOtpSent(false);
    setDemoOtp('');
    setOtpCode('');
  }

  const statusBadge = {
    Booked: 'bg-blue-50 text-[#1d4ed8] border-blue-200',
    Confirmed: 'bg-teal-50 text-[#0d9488] border-teal-200',
    Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Rescheduled: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    Cancelled: 'bg-red-50 text-red-700 border-red-200',
  };

  return (
    <PublicLayout>
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">
              Patient Portal • Live Tracker
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0b2545]">
              My Appointments &amp; Complaints
            </h1>
            <p className="text-slate-600 text-sm sm:text-base">
              Verify your mobile number to view your personal records and live status updates.
            </p>
          </div>

          {token && (
            <button
              type="button"
              onClick={handleSignOutPatient}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer self-start sm:self-auto"
            >
              <LogOut className="w-3.5 h-3.5" />
              Switch Phone
            </button>
          )}
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {!token ? (
          <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-7 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#1d4ed8] flex items-center justify-center">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-lg text-[#0b2545]">Verify Your Phone</h2>
                <p className="text-xs text-slate-500">OTP expires in 5 minutes • Demo only</p>
              </div>
            </div>

            {!otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    10-Digit Mobile Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {loading ? 'Sending OTP...' : 'Send Demo OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="rounded-xl bg-teal-50 border border-teal-200 p-3.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-teal-900">Demo only OTP:</span>
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-teal-300 font-bold text-base tracking-widest text-[#0b2545]">
                    {demoOtp}
                  </span>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Enter 6-Digit Code
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-2.5 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    {loading ? 'Verifying...' : 'Verify & View Records'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOtpSent(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Back
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            {/* Live Auto-Refresh Bar */}
            <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3 text-sm">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold">
                  <Activity className="w-3.5 h-3.5 text-teal-600" />
                  Live Tracker (10s)
                </span>
                <span className="text-xs text-slate-600 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#1d4ed8]" />
                  Verified: <strong>{patient?.full_name}</strong> ({patient?.phone})
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span>
                  Last updated:{' '}
                  <strong className="text-[#0b2545]">
                    {lastUpdated ? formatIstTimestamp(lastUpdated) : '—'}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => fetchMyRecords({ silent: true })}
                  disabled={refreshing}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[#1d4ed8] font-semibold cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
            </div>

            {/* Appointments List + Live Status Timeline */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[#0b2545] flex items-center gap-2">
                  <CalendarClock className="w-5 h-5 text-[#1d4ed8]" />
                  My Appointments ({appointments.length})
                </h2>
                <Link
                  to="/book"
                  className="text-xs font-semibold text-[#1d4ed8] hover:underline"
                >
                  + Book New Appointment
                </Link>
              </div>

              {loading ? (
                <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
                  Loading your appointments...
                </div>
              ) : appointments.length === 0 ? (
                <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
                  <p className="text-sm text-slate-600">No appointments found for {patient?.phone}.</p>
                  <Link
                    to="/book"
                    className="inline-block px-5 py-2.5 rounded-xl bg-[#1d4ed8] text-white text-xs font-semibold"
                  >
                    Book Your First Appointment
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {appointments.map((appt) => {
                    const isActive = ['Booked', 'Confirmed', 'Rescheduled'].includes(appt.status);
                    return (
                      <div
                        key={appt.id}
                        className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-[#0b2545]">
                                {appt.booking_ref}
                              </span>
                              <span
                                className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                                  statusBadge[appt.status] || 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {appt.status}
                              </span>
                            </div>
                            <h3 className="font-display font-bold text-lg text-[#0b2545]">
                              {appt.doctor?.full_name} — {appt.department?.name}
                            </h3>
                            <p className="text-xs text-slate-600 flex items-center gap-2">
                              <Clock className="w-3.5 h-3.5 text-[#0d9488]" />
                              {appt.slot?.slot_date} at {appt.slot?.start_time?.slice(0, 5)} IST
                              {appt.reason ? ` • "${appt.reason}"` : ''}
                            </p>
                          </div>

                          {isActive && (
                            <div className="flex flex-wrap gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() => setRescheduleAppt(appt)}
                                className="px-3.5 py-2 rounded-xl border border-slate-300 hover:border-[#1d4ed8] text-xs font-semibold text-[#0b2545] cursor-pointer"
                              >
                                Reschedule
                              </button>
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() => handleCancel(appt.id, appt.booking_ref)}
                                className="px-3.5 py-2 rounded-xl border border-red-200 hover:bg-red-50 text-xs font-semibold text-red-700 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Reschedule Picker */}
                        {rescheduleAppt?.id === appt.id && (
                          <div className="mt-4 rounded-xl bg-blue-50/70 border border-blue-200 p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-bold text-[#0b2545]">
                                Select a New Slot for {appt.doctor?.full_name}
                              </p>
                              <input
                                type="date"
                                min={new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10)}
                                value={rescheduleDate}
                                onChange={(e) => setRescheduleDate(e.target.value)}
                                className="px-3 py-1.5 rounded-lg border border-blue-200 bg-white text-xs"
                              />
                            </div>
                            {availableSlots.length === 0 ? (
                              <p className="text-xs text-slate-600">No open slots on {rescheduleDate}.</p>
                            ) : (
                              <div className="flex flex-wrap gap-2">
                                {availableSlots.map((s) => (
                                  <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => setNewSlotId(s.id)}
                                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                                      newSlotId === s.id
                                        ? 'bg-[#1d4ed8] border-[#1d4ed8] text-white'
                                        : 'bg-white border-slate-300 text-[#0b2545]'
                                    }`}
                                  >
                                    {s.start_time.slice(0, 5)}
                                  </button>
                                ))}
                              </div>
                            )}
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={actionBusy || !newSlotId}
                                onClick={handleRescheduleSubmit}
                                className="px-4 py-2 rounded-lg bg-[#1d4ed8] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                              >
                                {actionBusy ? 'Updating...' : 'Confirm Reschedule'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setRescheduleAppt(null)}
                                className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}

                        <AppointmentTimeline appointment={appt} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Complaints Section (live data preview + Phase 4 tracker ready) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[#0b2545] flex items-center gap-2">
                  <MessageSquareWarning className="w-5 h-5 text-[#0d9488]" />
                  My Complaints ({complaints.length})
                </h2>
                <span className="text-xs text-slate-500">
                  Full complaint timeline &amp; filing in Phase 4
                </span>
              </div>

              {complaints.length === 0 ? (
                <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
                  No complaints registered under {patient?.phone}.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {complaints.map((c) => (
                    <div key={c.id} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#0b2545]">{c.complaint_ref}</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                          {c.status}
                        </span>
                      </div>
                      <h3 className="font-semibold text-sm text-[#0b2545]">{c.subject}</h3>
                      <p className="text-xs text-slate-600">{c.description}</p>
                      <p className="text-[11px] text-slate-400">
                        Updated {formatIstTimestamp(c.updated_at)} IST
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
