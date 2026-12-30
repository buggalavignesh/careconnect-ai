import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Baby, Bone, Brain, Building2, HeartPulse, Phone, Sparkles, Stethoscope } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import { api } from '../services/api';

const iconMap = { HeartPulse, Bone, Baby, Brain, Sparkles, Stethoscope };

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.get('/departments'), api.get('/doctors')])
      .then(([dRes, docRes]) => {
        setDepartments(dRes.data.data || []);
        setDoctors(docRes.data.data || []);
      })
      .catch((err) => setError(err.response?.data?.error || 'Failed to load departments'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PublicLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">CarePlus Specialities</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0b2545]">
            Hospital Departments
          </h1>
          <p className="text-slate-600 max-w-2xl">
            Explore our six specialized medical wings, floor locations, and specialist teams.
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-48 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : departments.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
            No departments available right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {departments.map((dept) => {
              const Icon = iconMap[dept.icon] || Building2;
              const deptDoctors = doctors.filter((d) => d.department_id === dept.id);
              return (
                <div
                  key={dept.id}
                  className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#1d4ed8] flex items-center justify-center">
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
                        {dept.floor || 'Main Building'}
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-[#0b2545]">{dept.name}</h2>
                    <p className="text-sm text-slate-600 leading-relaxed">{dept.description}</p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 inline-flex items-center gap-2">
                      <span>{deptDoctors.length} Specialists</span>
                      {dept.extension && (
                        <span className="inline-flex items-center gap-1">
                          • <Phone className="w-3 h-3" /> Ext. {dept.extension}
                        </span>
                      )}
                    </span>
                    <Link
                      to={`/doctors?department=${dept.id}`}
                      className="font-semibold text-[#1d4ed8] inline-flex items-center gap-1 hover:underline"
                    >
                      Doctors <ArrowRight className="w-3.5 h-3.5" />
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
