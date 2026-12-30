import { useEffect, useState } from 'react';
import { Clock, Mail, MapPin, Phone, PhoneCall } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import { api } from '../services/api';

export default function ContactPage() {
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    api.get('/departments').then((res) => setDepartments(res.data.data || [])).catch(() => {});
  }, []);

  return (
    <PublicLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">Reach CarePlus</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0b2545]">
            Contact &amp; Location
          </h1>
          <p className="text-slate-600 max-w-2xl">
            Get in touch with our reception desk, check OPD hours, or locate department extensions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-3">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#1d4ed8] flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <h2 className="font-display font-bold text-lg text-[#0b2545]">Hospital Address</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              CarePlus Multispeciality Hospital<br />
              12-4-88 Health Avenue, Banjara Hills<br />
              Hyderabad, Telangana 500034
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-3">
            <div className="w-11 h-11 rounded-xl bg-teal-50 text-[#0d9488] flex items-center justify-center">
              <Phone className="w-5 h-5" />
            </div>
            <h2 className="font-display font-bold text-lg text-[#0b2545]">Reception &amp; Email</h2>
            <p className="text-sm text-slate-600">24/7 Reception: +91 40 2345 6789</p>
            <p className="text-sm text-slate-600 inline-flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-slate-400" />
              care@careplushospital.com
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-3">
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-[#0b2545] flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <h2 className="font-display font-bold text-lg text-[#0b2545]">Timings (IST)</h2>
            <p className="text-sm text-slate-600">OPD: Mon – Sat, 9:00 AM – 6:00 PM</p>
            <p className="text-sm text-slate-600">Visiting Hours: 11 AM–1 PM, 5 PM–7 PM</p>
            <p className="text-sm font-semibold text-red-700 inline-flex items-center gap-1.5">
              <PhoneCall className="w-4 h-4" />
              Emergency: 24×7 (Call 108 / 112)
            </p>
          </div>
        </div>

        {departments.length > 0 && (
          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="font-display font-bold text-base text-[#0b2545]">Department Desk Extensions</h2>
            </div>
            <div className="divide-y divide-slate-100 grid grid-cols-1 md:grid-cols-2">
              {departments.map((d) => (
                <div key={d.id} className="px-6 py-3.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-semibold text-[#0b2545]">{d.name}</p>
                    <p className="text-xs text-slate-500">{d.floor || 'Main Building'}</p>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-blue-50 text-[#1d4ed8] text-xs font-semibold">
                    {d.extension ? `Ext. ${d.extension}` : 'Reception'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
