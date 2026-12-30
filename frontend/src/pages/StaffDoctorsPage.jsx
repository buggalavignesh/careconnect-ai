import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarClock, Globe, IndianRupee, Plus, Search, Stethoscope, Trash2, X } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function StaffDoctorsPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialDept = searchParams.get('department') || '';

  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState(initialDept);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: '',
    department_id: '',
    specialization: '',
    qualification: '',
    experience_years: '5',
    consultation_fee: '600',
    languages: 'English, Telugu',
  });

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      const [docsRes, deptsRes] = await Promise.all([
        api.get('/doctors', { params: { search: search || undefined, department_id: departmentId || undefined } }),
        api.get('/departments'),
      ]);
      const deptList = deptsRes.data.data || [];
      setDoctors(docsRes.data.data || []);
      setDepartments(deptList);
      setForm((prev) => ({
        ...prev,
        department_id: prev.department_id || deptList[0]?.id || '',
      }));
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load doctors');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [departmentId]);

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/doctors', {
        ...form,
        experience_years: Number(form.experience_years),
        consultation_fee: Number(form.consultation_fee),
        languages: form.languages.split(',').map((l) => l.trim()).filter(Boolean),
      });
      setForm((prev) => ({
        ...prev,
        full_name: '',
        specialization: '',
        qualification: '',
        experience_years: '5',
        consultation_fee: '600',
        languages: 'English, Telugu',
      }));
      setShowForm(false);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add doctor');
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(id, name) {
    if (!window.confirm(`Remove ${name} from active directory?`)) return;
    try {
      await api.delete(`/doctors/${id}`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to archive doctor');
    }
  }

  const avgFee = doctors.length
    ? Math.round(doctors.reduce((sum, d) => sum + Number(d.consultation_fee || 0), 0) / doctors.length)
    : 0;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-[#1d4ed8]" />
            <span className="font-bold text-[#0b2545]">{doctors.length}</span>
            <span className="text-slate-500">Specialists</span>
          </div>
          <span className="text-slate-300">|</span>
          <div className="flex items-center gap-1.5">
            <IndianRupee className="w-4 h-4 text-[#0d9488]" />
            <span className="font-bold text-[#0b2545]">₹{avgFee}</span>
            <span className="text-slate-500">Avg. Fee</span>
          </div>
        </div>

        {user?.role === 'admin' && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-sm font-semibold transition cursor-pointer"
          >
            {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showForm ? 'Close' : 'Add Doctor'}
          </button>
        )}
      </div>

      {user?.role === 'admin' && showForm && (
        <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-blue-200 shadow-xs p-5 space-y-4">
          <h3 className="font-display text-sm font-bold text-[#0b2545]">Add New Specialist</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              required
              placeholder="Full name (e.g. Dr. Asha Patel)"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <select
              required
              value={form.department_id}
              onChange={(e) => setForm({ ...form, department_id: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <input
              required
              placeholder="Specialization"
              value={form.specialization}
              onChange={(e) => setForm({ ...form, specialization: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              required
              placeholder="Qualification (e.g. MD, DM)"
              value={form.qualification}
              onChange={(e) => setForm({ ...form, qualification: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <div className="flex gap-2">
              <input
                required
                type="number"
                min="0"
                placeholder="Exp (yrs)"
                value={form.experience_years}
                onChange={(e) => setForm({ ...form, experience_years: e.target.value })}
                className="w-1/2 px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <input
                required
                type="number"
                min="0"
                placeholder="Fee (INR)"
                value={form.consultation_fee}
                onChange={(e) => setForm({ ...form, consultation_fee: e.target.value })}
                className="w-1/2 px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <input
              required
              placeholder="Languages (comma separated)"
              value={form.languages}
              onChange={(e) => setForm({ ...form, languages: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#0b2545] hover:bg-[#133868] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Adding...' : 'Save Doctor'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadData()}
              placeholder="Search doctor name or specialization..."
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
            />
          </div>
          <button
            onClick={loadData}
            className="px-5 py-2.5 rounded-xl bg-[#0b2545] hover:bg-[#133868] text-white text-sm font-semibold cursor-pointer"
          >
            Search
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setDepartmentId('')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              departmentId === ''
                ? 'bg-[#1d4ed8] text-white border-[#1d4ed8]'
                : 'bg-white text-slate-600 border-slate-200 hover:text-[#0b2545]'
            }`}
          >
            All Departments
          </button>
          {departments.map((d) => (
            <button
              key={d.id}
              onClick={() => setDepartmentId(d.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                departmentId === d.id
                  ? 'bg-[#1d4ed8] text-white border-[#1d4ed8]'
                  : 'bg-white text-slate-600 border-slate-200 hover:text-[#0b2545]'
              }`}
            >
              {d.name}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading specialists...
        </div>
      ) : doctors.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No doctors match your filters.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5">Specialist</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Exp.</th>
                <th className="px-5 py-3.5">Languages</th>
                <th className="px-5 py-3.5">Fee</th>
                <th className="px-5 py-3.5 text-right">Schedule</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {doctors.map((doc) => {
                const initials = doc.full_name
                  .replace(/^Dr\.?\s*/i, '')
                  .split(' ')
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase();

                return (
                  <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0b2545] to-[#1d4ed8] text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {initials || 'DR'}
                        </div>
                        <div>
                          <p className="font-semibold text-[#0b2545]">{doc.full_name}</p>
                          <p className="text-xs text-slate-500">{doc.specialization} • {doc.qualification}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#1d4ed8] text-xs font-medium">
                        {doc.department?.name || '—'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 font-medium">{doc.experience_years} yrs</td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {(doc.languages || []).map((lang) => (
                          <span
                            key={lang}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px]"
                          >
                            <Globe className="w-2.5 h-2.5" />
                            {lang}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#0b2545]">₹{doc.consultation_fee}</td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/staff/slots?doctor=${doc.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:border-[#1d4ed8] text-xs font-semibold text-[#1d4ed8]"
                        >
                          <CalendarClock className="w-3.5 h-3.5" />
                          Slots
                        </Link>
                        {user?.role === 'admin' && (
                          <button
                            onClick={() => handleArchive(doc.id, doc.full_name)}
                            title="Remove doctor"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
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
