import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Building2, Layers, Phone, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function StaffDepartmentsPage() {
  const { user } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', floor: '', extension: '' });
  const [saving, setSaving] = useState(false);

  async function loadDepartments() {
    setLoading(true);
    setError('');
    try {
      const [deptsRes, docsRes] = await Promise.all([api.get('/departments'), api.get('/doctors')]);
      setDepartments(deptsRes.data.data || []);
      setDoctors(docsRes.data.data || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load departments');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDepartments();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/departments', form);
      setForm({ name: '', description: '', floor: '', extension: '' });
      setShowForm(false);
      await loadDepartments();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create department');
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(id, name) {
    if (!window.confirm(`Archive "${name}" department?`)) return;
    try {
      await api.delete(`/departments/${id}`);
      await loadDepartments();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to archive department');
    }
  }

  const filtered = departments.filter(
    (d) =>
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.description.toLowerCase().includes(search.toLowerCase())
  );

  const uniqueFloors = new Set(departments.map((d) => d.floor).filter(Boolean)).size;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#1d4ed8]" />
            <span className="font-bold text-[#0b2545]">{departments.length}</span>
            <span className="text-slate-500">Departments</span>
          </div>
          <span className="text-slate-300">|</span>
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#0d9488]" />
            <span className="font-bold text-[#0b2545]">{uniqueFloors}</span>
            <span className="text-slate-500">Floors</span>
          </div>
          <span className="text-slate-300">|</span>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#0b2545]" />
            <span className="font-bold text-[#0b2545]">{doctors.length}</span>
            <span className="text-slate-500">Specialists</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter departments..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-sm"
            />
          </div>
          {user?.role === 'admin' && (
            <button
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-sm font-semibold transition cursor-pointer shrink-0"
            >
              {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {showForm ? 'Close' : 'Add Department'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {user?.role === 'admin' && showForm && (
        <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-blue-200 shadow-xs p-5 space-y-4">
          <h3 className="font-display text-sm font-bold text-[#0b2545]">Add Clinical Department</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              required
              placeholder="Department name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              required
              placeholder="Clinical description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm md:col-span-2"
            />
            <div className="flex gap-2">
              <input
                placeholder="Floor"
                value={form.floor}
                onChange={(e) => setForm({ ...form, floor: e.target.value })}
                className="w-1/2 px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <input
                placeholder="Ext."
                value={form.extension}
                onChange={(e) => setForm({ ...form, extension: e.target.value })}
                className="w-1/2 px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#0b2545] hover:bg-[#133868] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Department'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
          Loading departments...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No departments match your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((dept) => {
            const deptDocCount = doctors.filter((d) => d.department_id === dept.id).length;
            return (
              <div
                key={dept.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#0d9488]">
                        {dept.floor || 'Main Building'}
                      </span>
                      <h3 className="font-display font-bold text-[#0b2545] text-lg mt-0.5">{dept.name}</h3>
                    </div>
                    {user?.role === 'admin' && (
                      <button
                        onClick={() => handleArchive(dept.id, dept.name)}
                        title="Archive department"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{dept.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500 inline-flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5" />
                    {dept.extension ? `Ext. ${dept.extension}` : '—'} • {deptDocCount} doctors
                  </span>
                  <Link
                    to={`/staff/doctors?department=${dept.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#1d4ed8] hover:underline"
                  >
                    Doctors <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
