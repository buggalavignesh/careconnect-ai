import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Baby,
  Bone,
  Brain,
  Building2,
  CalendarCheck,
  Clock,
  Globe,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  HeartPulse,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import { api } from '../services/api';

const deptIcons = {
  HeartPulse,
  Bone,
  Baby,
  Brain,
  Sparkles,
  Stethoscope,
};

function getInitials(name = '') {
  return name
    .replace(/^Dr\.?\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function HomePage() {
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');

  async function loadHospitalData() {
    setLoading(true);
    setError('');
    try {
      const [deptRes, docRes, slotRes] = await Promise.all([
        api.get('/departments'),
        api.get('/doctors'),
        api.get('/slots'),
      ]);
      setDepartments(deptRes.data.data || []);
      setDoctors(docRes.data.data || []);
      setSlots(slotRes.data.data || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to load hospital directory. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHospitalData();
  }, []);

  const slotCountByDoctor = slots.reduce((acc, slot) => {
    if (slot.is_available) acc[slot.doctor_id] = (acc[slot.doctor_id] || 0) + 1;
    return acc;
  }, {});

  const nextSlotByDoctor = slots.reduce((acc, slot) => {
    if (slot.is_available && !acc[slot.doctor_id]) acc[slot.doctor_id] = slot;
    return acc;
  }, {});

  const filteredDoctors = doctors.filter((doc) => {
    const matchesDept = !selectedDept || doc.department_id === selectedDept;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      doc.full_name.toLowerCase().includes(q) ||
      doc.specialization.toLowerCase().includes(q) ||
      (doc.department?.name || '').toLowerCase().includes(q);
    return matchesDept && matchesSearch;
  });

  const featuredDoctors = filteredDoctors.slice(0, 6);

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-white border-b border-slate-200">
        <div className="absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-blue-50/70 via-teal-50/30 to-transparent pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6 animate-fade-up">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              CareConnect AI • Patient Experience Platform
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[#0b2545] leading-[1.12]">
              Trusted specialist care, without the wait.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
              Explore CarePlus Multispeciality Hospital departments, find experienced doctors in
              English, Telugu, and Hindi, and book live OPD slots in seconds.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to="/book"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-semibold text-sm shadow-sm hover:shadow transition-all"
              >
                Book Appointment
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/doctors"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-[#0b2545] border border-slate-300 font-semibold text-sm transition-all"
              >
                Find a Doctor
              </Link>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-6 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                Verified Specialists
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-blue-600" />
                English, Telugu &amp; Hindi
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#0b2545]" />
                Real-time IST Slots
              </span>
            </div>
          </div>

          {/* Pure CSS Healthcare Visual Card */}
          <div className="lg:col-span-5 animate-fade-up">
            <div className="relative rounded-3xl bg-gradient-to-br from-[#0b2545] via-[#133868] to-[#0f4c75] p-6 sm:p-7 text-white shadow-xl border border-slate-800/40">
              <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-teal-400/15 blur-2xl pointer-events-none" />
              <div className="relative space-y-5">
                <div className="flex items-center justify-between border-b border-white/15 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center">
                      <Stethoscope className="w-5 h-5 text-teal-300" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">Live OPD Directory</p>
                      <p className="text-xs text-blue-200">CarePlus • Banjara Hills</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-[11px] font-medium text-teal-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
                    Open Now
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/10 border border-white/10 p-4">
                    <p className="text-xs text-blue-200">Departments</p>
                    <p className="text-2xl font-bold mt-1">{loading ? '—' : departments.length}</p>
                    <p className="text-[11px] text-teal-200 mt-1">Speciality units</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 border border-white/10 p-4">
                    <p className="text-xs text-blue-200">Doctors</p>
                    <p className="text-2xl font-bold mt-1">{loading ? '—' : doctors.length}</p>
                    <p className="text-[11px] text-teal-200 mt-1">Active specialists</p>
                  </div>
                </div>

                <div className="rounded-2xl bg-white/10 border border-white/10 p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-blue-200">Upcoming Bookable Slots</p>
                    <p className="text-lg font-bold mt-0.5">
                      {loading ? 'Checking schedule...' : `${slots.length} open slots`}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-blue-500/25 flex items-center justify-center">
                    <CalendarCheck className="w-5 h-5 text-blue-200" />
                  </div>
                </div>

                <div className="pt-1 flex items-center justify-between text-xs text-blue-200">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-teal-300" />
                    12-4-88 Health Ave, Hyderabad
                  </span>
                  <Link to="/my-records" className="text-teal-300 hover:underline font-medium">
                    Track Status →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
          <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-red-800">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={loadHospitalData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-red-200 hover:bg-red-100 text-xs font-semibold text-red-700 cursor-pointer self-start sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Departments Section */}
      <section id="departments" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">Medical Specialities</p>
            <h2 className="font-display text-3xl font-bold text-[#0b2545]">Clinical Departments</h2>
            <p className="text-slate-600 text-sm sm:text-base max-w-2xl">
              Select any department to filter our specialists or book an appointment directly.
            </p>
          </div>
          <Link to="/departments" className="text-sm font-semibold text-[#1d4ed8] hover:underline">
            View all departments →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-48 rounded-2xl bg-white border border-slate-200 p-6 animate-pulse space-y-4">
                <div className="w-12 h-12 rounded-xl bg-slate-200" />
                <div className="h-5 w-1/2 rounded bg-slate-200" />
                <div className="h-3 w-full rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {departments.map((dept) => {
              const Icon = deptIcons[dept.icon] || Building2;
              const isSelected = selectedDept === dept.id;
              const docCount = doctors.filter((d) => d.department_id === dept.id).length;

              return (
                <a
                  key={dept.id}
                  href="#doctors"
                  onClick={() => setSelectedDept(isSelected ? '' : dept.id)}
                  className={`group rounded-2xl bg-white border p-6 transition-all duration-200 flex flex-col justify-between gap-4 shadow-xs hover:shadow-md hover:-translate-y-0.5 ${
                    isSelected ? 'border-[#1d4ed8] ring-2 ring-blue-100' : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#1d4ed8] group-hover:bg-[#1d4ed8] group-hover:text-white transition-colors flex items-center justify-center">
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
                        {dept.floor || 'Main Block'}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-lg text-[#0b2545]">{dept.name}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{dept.description}</p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-500">
                      {docCount} {docCount === 1 ? 'Doctor' : 'Doctors'}
                      {dept.extension ? ` • Ext. ${dept.extension}` : ''}
                    </span>
                    <span className="text-[#1d4ed8] inline-flex items-center gap-1">
                      View doctors <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </a>
              );
            })}
          </div>
        )}
      </section>

      {/* Featured Doctors Section */}
      <section id="doctors" className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">Medical Team</p>
              <h2 className="font-display text-3xl font-bold text-[#0b2545]">Featured Specialists</h2>
              <p className="text-slate-600 text-sm sm:text-base max-w-2xl">
                Search by name, speciality, or department and book directly into available IST slots.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search doctor or speciality..."
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900"
                />
              </div>
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-56 rounded-2xl bg-slate-50 border border-slate-200 p-6 animate-pulse" />
              ))}
            </div>
          ) : featuredDoctors.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-10 text-center space-y-3">
              <p className="text-sm font-medium text-slate-700">No specialists matched your search criteria.</p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSelectedDept('');
                }}
                className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-[#1d4ed8] cursor-pointer"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredDoctors.map((doc) => {
                const openCount = slotCountByDoctor[doc.id] || 0;
                const nextSlot = nextSlotByDoctor[doc.id];

                return (
                  <div
                    key={doc.id}
                    className="rounded-2xl bg-slate-50/60 border border-slate-200 p-6 hover:bg-white hover:shadow-md transition-all flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-4">
                      <div className="flex items-start gap-3.5">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0b2545] to-[#1d4ed8] text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                          {getInitials(doc.full_name)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display font-bold text-base text-[#0b2545] truncate">
                            {doc.full_name}
                          </h3>
                          <p className="text-xs font-medium text-[#1d4ed8]">{doc.specialization}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {doc.qualification} • {doc.experience_years} yrs exp.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {doc.department?.name && (
                          <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#1d4ed8] text-xs font-medium">
                            {doc.department.name}
                          </span>
                        )}
                        {(doc.languages || []).map((lang) => (
                          <span key={lang} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 text-xs">
                            {lang}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] text-slate-500">Fee • {openCount} slots</p>
                        <p className="font-display font-bold text-base text-[#0b2545]">
                          ₹{doc.consultation_fee}
                        </p>
                        {nextSlot && (
                          <p className="text-[11px] text-teal-700 font-medium">
                            Next: {nextSlot.slot_date} {nextSlot.start_time.slice(0, 5)}
                          </p>
                        )}
                      </div>
                      <Link
                        to={`/book?doctor=${doc.id}`}
                        className="px-4 py-2 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-xs font-semibold transition-colors"
                      >
                        Book Slot
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-12">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">Simple Patient Journey</p>
          <h2 className="font-display text-3xl font-bold text-[#0b2545]">How CareConnect Works</h2>
          <p className="text-slate-600 text-sm sm:text-base">
            Designed to eliminate long call queues and give patients live visibility into every booking.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-7 shadow-xs space-y-4">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#1d4ed8] font-display font-bold text-lg flex items-center justify-center">
              1
            </div>
            <h3 className="font-display font-bold text-lg text-[#0b2545]">Choose Department &amp; Slot</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Browse CarePlus departments, compare specialists and fees, and select an open Asia/Kolkata slot.
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-7 shadow-xs space-y-4">
            <div className="w-11 h-11 rounded-xl bg-teal-50 text-[#0d9488] font-display font-bold text-lg flex items-center justify-center">
              2
            </div>
            <h3 className="font-display font-bold text-lg text-[#0b2545]">Verify Phone with OTP</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Confirm your booking with a simulated OTP (Demo only) and receive an instant booking reference.
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-7 shadow-xs space-y-4">
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-[#0b2545] font-display font-bold text-lg flex items-center justify-center">
              3
            </div>
            <h3 className="font-display font-bold text-lg text-[#0b2545]">Live Status &amp; Reschedule</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Track live status updates every 10 seconds, reschedule, or cancel anytime under My Appointments.
            </p>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
