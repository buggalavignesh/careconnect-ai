import { Activity, Ambulance, Building2, FlaskConical, HeartPulse, Pill, ShieldCheck, ScanLine } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';

const facilities = [
  {
    title: '24/7 Emergency & Trauma Care',
    desc: 'Round-the-clock emergency physicians, triage bay, resuscitation unit, and ambulance dispatch.',
    badge: 'Open 24×7 • Call 108 / 112',
    icon: Ambulance,
  },
  {
    title: 'Cardiac & Surgical ICUs',
    desc: 'Dedicated critical care monitoring with central telemetry and 24-hour intensivist coverage.',
    badge: '2nd & 3rd Floor',
    icon: HeartPulse,
  },
  {
    title: 'Diagnostic Imaging (CT, MRI & X-Ray)',
    desc: '24/7 emergency imaging and daily OPD radiology from 8:00 AM to 8:00 PM IST.',
    badge: 'Ground Floor Diagnostics',
    icon: ScanLine,
  },
  {
    title: 'Pathology & Blood Collection Lab',
    desc: 'Sample collection from 7:00 AM to 7:00 PM daily with routine reports ready in 4–6 hours.',
    badge: 'Ground Floor Lab',
    icon: FlaskConical,
  },
  {
    title: '24/7 In-House Pharmacy',
    desc: 'Verified inpatient and outpatient medications stocked continuously on the Ground Floor.',
    badge: 'Open 24×7',
    icon: Pill,
  },
  {
    title: 'Cashless Insurance & TPA Desk',
    desc: 'Dedicated insurance pre-authorization desk accepting major health insurance providers.',
    badge: 'Ground Floor Reception',
    icon: ShieldCheck,
  },
  {
    title: 'Wheelchair & Senior Assistance',
    desc: 'Complimentary wheelchair support and patient escorts available at main and emergency gates.',
    badge: 'Main Entrance',
    icon: Activity,
  },
  {
    title: 'Patient & Visitor Parking',
    desc: 'Free two-wheeler and four-wheeler parking across Basement 1 and Basement 2.',
    badge: 'B1 & B2 Levels',
    icon: Building2,
  },
];

export default function FacilitiesPage() {
  return (
    <PublicLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">Hospital Infrastructure</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0b2545]">
            Facilities &amp; Services
          </h1>
          <p className="text-slate-600 max-w-2xl">
            Every diagnostic, emergency, and support service at CarePlus Multispeciality Hospital.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {facilities.map(({ title, desc, badge, icon: Icon }) => (
            <div key={title} className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-xl bg-teal-50 text-[#0d9488] flex items-center justify-center shrink-0">
                  <Icon className="w-6 h-6" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">
                  {badge}
                </span>
              </div>
              <div className="space-y-1.5">
                <h2 className="font-display font-bold text-lg text-[#0b2545]">{title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
}
