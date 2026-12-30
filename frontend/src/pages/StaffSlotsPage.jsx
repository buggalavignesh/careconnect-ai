import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarClock, CheckCircle2, Clock, Plus, Sun, Sunrise, X, XCircle } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

function getUpcomingDays(count = 7) {
  const days = [];
  const baseMs = Date.now() + 5.5 * 3600000;
  for (let i = 0; i < count; i++) {
    const d = new Date(baseMs + i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const label =
      i === 0
        ? 'Today'
        : i === 1
          ? 'Tomorrow'
          : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
    days.push({ iso, label });
  }
  return days;
}

export default function StaffSlotsPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialDoctor = searchParams.get('doctor') || '';

  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState(initialDoctor);
  const upcomingDays = getUpcomingDays(7);
  const [date, setDate] = useState(upcomingDays[0].iso);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showGen, setShowGen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genForm, setGenForm] = useState({
    start_time: '09:00',
    end_time: '13:00',
    duration_minutes: '30',
  });

  useEffect(() => {
    api
      .get('/doctors')
      .then((res) => {
        const list = res.data.data || [];
        setDoctors(list);
        setDoctorId((prev) => prev || list[0]?.id || '');
      })
      .catch((err) => setError(err.response?.data?.error || 'Failed to load doctors'));
  }, []);

  async function loadSlots() {
    if (!doctorId || !date) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/slots', {
        params: { doctor_id: doctorId, date, include_unavailable: 'true' },
      });
      setSlots(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load slots');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSlots();
  }, [doctorId, date]);

  async function handleGenerate(e) {
    e.preventDefault();
    if (!doctorId) return;
    setGenerating(true);
    setError('');
    try {
      await api.post('/slots/generate', {
        doctor_id: doctorId,
        slot_date: date,
        start_time: genForm.start_time,
        end_time: genForm.end_time,
        duration_minutes: Number(genForm.duration_minutes),
      });
      setShowGen(false);
      await loadSlots();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate slots');
    } finally {
      setGenerating(false);
    }
  }

  const availableCount = slots.filter((s) => s.is_available).length;
  const bookedCount = slots.length - availableCount;
  const morningSlots = slots.filter((s) => s.start_time < '13:00:00');
  const afternoonSlots = slots.filter((s) => s.start_time >= '13:00:00');

  const renderSlotGrid = (items) => (
    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
      {items.map((slot) => (
        <div
          key={slot.id}
          className={`rounded-xl border p-3.5 text-center transition-colors ${
            slot.is_available
              ? 'bg-white border-slate-200 hover:border-[#1d4ed8] text-[#0b2545]'
              : 'bg-slate-100 border-slate-200 text-slate-400'
          }`}
        >
          <p className={`font-semibold text-sm ${!slot.is_available ? 'line-through' : ''}`}>
            {slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)}
          </p>
          <span
            className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
              slot.is_available
                ? 'bg-teal-50 text-[#0d9488] border border-teal-200'
                : 'bg-slate-200 text-slate-500'
            }`}
          >
            {slot.is_available ? 'Available' : 'Booked'}
          </span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#1d4ed8]" />
            <span className="font-bold text-[#0b2545]">{slots.length}</span>
            <span className="text-slate-500">Total</span>
          </div>
          <span className="text-slate-300">|</span>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#0d9488]" />
            <span className="font-bold text-[#0d9488]">{availableCount}</span>
            <span className="text-slate-500">Available</span>
          </div>
          <span className="text-slate-300">|</span>
          <div className="flex items-center gap-2">
            <XCircle className="w-4 h-4 text-slate-400" />
            <span className="font-bold text-slate-600">{bookedCount}</span>
            <span className="text-slate-500">Booked</span>
          </div>
        </div>

        {user?.role === 'admin' && (
          <button
            onClick={() => setShowGen((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-sm font-semibold transition cursor-pointer"
          >
            {showGen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showGen ? 'Close' : 'Generate Slots'}
          </button>
        )}
      </div>

      {user?.role === 'admin' && showGen && (
        <form onSubmit={handleGenerate} className="bg-white rounded-2xl border border-blue-200 shadow-xs p-5 space-y-4">
          <h3 className="font-display text-sm font-bold text-[#0b2545]">Generate Slots for {date}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Start Time</label>
              <input
                type="time"
                required
                value={genForm.start_time}
                onChange={(e) => setGenForm({ ...genForm, start_time: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">End Time</label>
              <input
                type="time"
                required
                value={genForm.end_time}
                onChange={(e) => setGenForm({ ...genForm, end_time: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Duration</label>
              <select
                value={genForm.duration_minutes}
                onChange={(e) => setGenForm({ ...genForm, duration_minutes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="15">15 mins</option>
                <option value="20">20 mins</option>
                <option value="30">30 mins</option>
                <option value="45">45 mins</option>
                <option value="60">60 mins</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={generating}
              className="px-5 py-2.5 rounded-xl bg-[#0b2545] hover:bg-[#133868] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {generating ? 'Generating...' : 'Create Slots'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <select
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm flex-1 font-medium"
          >
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>{d.full_name} — {d.department?.name}</option>
            ))}
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {upcomingDays.map((d) => (
            <button
              key={d.iso}
              type="button"
              onClick={() => setDate(d.iso)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                date === d.iso
                  ? 'bg-[#1d4ed8] text-white border-[#1d4ed8]'
                  : 'bg-white text-slate-600 border-slate-200 hover:text-[#0b2545]'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading slots...
        </div>
      ) : slots.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500 space-y-1">
          <CalendarClock className="w-6 h-6 mx-auto text-slate-400" />
          <p className="font-semibold text-[#0b2545]">No upcoming OPD slots on {date}</p>
          <p className="text-xs">Sundays are closed for routine OPD, or slots have not been generated yet.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {morningSlots.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                <Sunrise className="w-4 h-4 text-[#1d4ed8]" /> Morning OPD Session
              </h3>
              {renderSlotGrid(morningSlots)}
            </div>
          )}
          {afternoonSlots.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                <Sun className="w-4 h-4 text-[#0d9488]" /> Afternoon OPD Session
              </h3>
              {renderSlotGrid(afternoonSlots)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
