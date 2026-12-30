import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarCheck, Search } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import { api } from '../services/api';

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

export default function DoctorsPage() {
  const [searchParams] = useSearchParams();
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [slots, setSlots] = useState([]);
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState(searchParams.get('department') || '');
  const [language, setLanguage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [docRes, deptRes, slotRes] = await Promise.all([
        api.get('/doctors', {
          params: {
            search: search || undefined,
            department_id: departmentId || undefined,
            language: language || undefined,
          },
        }),
        api.get('/departments'),
        api.get('/slots'),
      ]);
      setDoctors(docRes.data.data || []);
      setDepartments(deptRes.data.data || []);
      setSlots(slotRes.data.data || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load doctors');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [departmentId, language]);

  const slotCountByDoctor = slots.reduce((acc, s) => {
    if (s.is_available) acc[s.doctor_id] = (acc[s.doctor_id] || 0) + 1;
    return acc;
  }, {});

  return (
    <PublicLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">Specialist Directory</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0b2545]">
            Find a Doctor
          </h1>
          <p className="text-slate-600 max-w-2xl">
            Search across all CarePlus specialists by department, specialization, or spoken language.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3 shadow-xs">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load()}
              placeholder="Search doctor name or specialization..."
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">All Languages</option>
            <option value="English">English</option>
            <option value="Telugu">Telugu</option>
            <option value="Hindi">Hindi</option>
          </select>
          <button
            type="button"
            onClick={load}
            className="px-5 py-2.5 rounded-xl bg-[#0b2545] hover:bg-[#133868] text-white text-sm font-semibold cursor-pointer"
          >
            Search
          </button>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-56 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : doctors.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
            <p className="text-sm text-slate-600">No doctors match your search filters.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDepartmentId('');
                setLanguage('');
              }}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-[#1d4ed8] cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {doctors.map((doc) => {
              const openCount = slotCountByDoctor[doc.id] || 0;
              return (
                <div
                  key={doc.id}
                  className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-start gap-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0b2545] to-[#1d4ed8] text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                        {getInitials(doc.full_name)}
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-display font-bold text-base text-[#0b2545] truncate">
                          {doc.full_name}
                        </h2>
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
                        <span
                          key={lang}
                          className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 text-xs"
                        >
                          {lang}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-slate-500">Fee • {openCount} open slots</p>
                      <p className="font-display font-bold text-base text-[#0b2545]">₹{doc.consultation_fee}</p>
                    </div>
                    <Link
                      to={`/book?doctor=${doc.id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-xs font-semibold transition-colors"
                    >
                      <CalendarCheck className="w-3.5 h-3.5" />
                      Book Slot
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
