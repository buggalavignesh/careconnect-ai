import { useEffect, useState } from 'react';
import { CalendarCheck2, CheckCircle2, Search, XCircle } from 'lucide-react';
import { api } from '../services/api';

const STATUS_FILTERS = ['', 'Booked', 'Confirmed', 'Rescheduled', 'Completed', 'Cancelled'];

const statusStyle = {
  Booked: 'bg-blue-50 text-[#1d4ed8] border-blue-200',
  Confirmed: 'bg-teal-50 text-[#0d9488] border-teal-200',
  Rescheduled: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-red-50 text-red-700 border-red-200',
};

export default function StaffAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [error, setError] = useState('');

  async function loadAppointments() {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/appointments', {
        params: { status: status || undefined, search: search || undefined },
      });
      setAppointments(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load appointments');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAppointments();
  }, [status]);

  async function changeStatus(id, nextStatus) {
    setUpdatingId(id);
    setError('');
    try {
      await api.patch(`/appointments/${id}/status`, { status: nextStatus });
      await loadAppointments();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update status');
    } finally {
      setUpdatingId('');
    }
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s || 'all'}
              type="button"
              onClick={() => setStatus(s)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                status === s
                  ? 'bg-[#1d4ed8] border-[#1d4ed8] text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-[#0b2545]'
              }`}
            >
              {s || 'All Statuses'}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadAppointments()}
              placeholder="Ref, patient, phone, doctor..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={loadAppointments}
            className="px-4 py-2 rounded-xl bg-[#0b2545] hover:bg-[#133868] text-white text-xs font-semibold cursor-pointer"
          >
            Search
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading appointments...
        </div>
      ) : appointments.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
          No appointments found.
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto shadow-xs">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5">Ref &amp; Source</th>
                <th className="px-5 py-3.5">Patient</th>
                <th className="px-5 py-3.5">Doctor &amp; Dept</th>
                <th className="px-5 py-3.5">Date &amp; Time (IST)</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {appointments.map((appt) => {
                const isBusy = updatingId === appt.id;
                const isActive = ['Booked', 'Confirmed', 'Rescheduled'].includes(appt.status);

                return (
                  <tr key={appt.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#0b2545]">{appt.booking_ref}</p>
                      <p className="text-[11px] text-slate-500 capitalize">{appt.source}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#0b2545]">{appt.patient?.full_name}</p>
                      <p className="text-xs text-slate-500">{appt.patient?.phone}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#0b2545]">{appt.doctor?.full_name}</p>
                      <p className="text-xs text-slate-500">{appt.department?.name}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-700">
                      <p className="font-semibold">{appt.slot?.slot_date}</p>
                      <p>{appt.slot?.start_time?.slice(0, 5)} – {appt.slot?.end_time?.slice(0, 5)}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full border text-xs font-semibold ${
                          statusStyle[appt.status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {appt.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {appt.status !== 'Confirmed' && isActive && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => changeStatus(appt.id, 'Confirmed')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-[#0d9488] text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Confirm
                          </button>
                        )}
                        {isActive && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => changeStatus(appt.id, 'Completed')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#1d4ed8] text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            <CalendarCheck2 className="w-3.5 h-3.5" /> Complete
                          </button>
                        )}
                        {isActive && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => changeStatus(appt.id, 'Cancelled')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
