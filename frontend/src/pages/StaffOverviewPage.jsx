import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CalendarCheck2, CalendarClock, Stethoscope } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function StaffOverviewPage() {
  const { user } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [todaySlots, setTodaySlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const todayIst = new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);

  useEffect(() => {
    Promise.all([
      api.get('/departments'),
      api.get('/doctors'),
      api.get('/appointments'),
      api.get('/slots', { params: { date: todayIst, include_unavailable: 'true' } }),
    ])
      .then(([dRes, docRes, apptRes, slotRes]) => {
        setDepartments(dRes.data.data || []);
        setDoctors(docRes.data.data || []);
        setAppointments(apptRes.data.data || []);
        setTodaySlots(slotRes.data.data || []);
      })
      .catch((err) => setError(err.response?.data?.error || 'Failed to load shift overview'))
      .finally(() => setLoading(false));
  }, [todayIst]);

  const openSlotsToday = todaySlots.filter((s) => s.is_available).length;
  const activeAppointments = appointments.filter((a) =>
    ['Booked', 'Confirmed', 'Rescheduled'].includes(a.status)
  ).length;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">
            CarePlus Hospital • {todayIst} IST
          </p>
          <h2 className="font-display text-2xl font-bold text-[#0b2545]">
            Welcome back, {user?.full_name || 'Team'}
          </h2>
          <p className="text-sm text-slate-600">
            Real-time overview of appointments, departments, specialists, and today&apos;s OPD slots.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/staff/appointments"
            className="px-4 py-2.5 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-sm font-semibold transition-colors"
          >
            Manage Appointments
          </Link>
          <Link
            to="/staff/slots"
            className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0b2545] text-sm font-semibold transition-colors"
          >
            Slot Schedule
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Summary Cards from real DB data */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Active Appointments</span>
            <CalendarCheck2 className="w-4 h-4 text-[#1d4ed8]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#0b2545]">
            {loading ? '—' : activeAppointments}
          </p>
          <p className="text-xs text-slate-500">Total records: {appointments.length}</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Open Slots Today</span>
            <CalendarClock className="w-4 h-4 text-[#0d9488]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#0d9488]">
            {loading ? '—' : openSlotsToday}
          </p>
          <p className="text-xs text-slate-500">Remaining IST windows</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Departments</span>
            <Building2 className="w-4 h-4 text-[#1d4ed8]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#0b2545]">
            {loading ? '—' : departments.length}
          </p>
          <p className="text-xs text-slate-500">Active clinical wings</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Specialists</span>
            <Stethoscope className="w-4 h-4 text-[#0b2545]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#0b2545]">
            {loading ? '—' : doctors.length}
          </p>
          <p className="text-xs text-slate-500">On active OPD roster</p>
        </div>
      </div>

      {/* Recent Appointments Table */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display font-bold text-base text-[#0b2545]">Recent Appointments</h3>
          <Link to="/staff/appointments" className="text-xs font-semibold text-[#1d4ed8] hover:underline">
            View all →
          </Link>
        </div>
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading...</div>
        ) : appointments.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No appointments yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3">Ref</th>
                  <th className="px-6 py-3">Patient</th>
                  <th className="px-6 py-3">Doctor</th>
                  <th className="px-6 py-3">Slot (IST)</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.slice(0, 6).map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3.5 font-bold text-[#0b2545]">{a.booking_ref}</td>
                    <td className="px-6 py-3.5">{a.patient?.full_name}</td>
                    <td className="px-6 py-3.5 text-slate-600">{a.doctor?.full_name}</td>
                    <td className="px-6 py-3.5 text-xs text-slate-600">
                      {a.slot?.slot_date} • {a.slot?.start_time?.slice(0, 5)}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d4ed8] text-xs font-semibold">
                        {a.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
