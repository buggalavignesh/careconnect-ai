import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { CalendarCheck, HeartPulse, Menu, PhoneCall, X } from 'lucide-react';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/departments', label: 'Departments' },
  { to: '/doctors', label: 'Doctors' },
  { to: '/facilities', label: 'Facilities' },
  { to: '/contact', label: 'Contact' },
  { to: '/my-records', label: 'My Appointments & Complaints' },
];

export default function PublicLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Emergency & Info Strip */}
      <div className="bg-[#0b2545] text-slate-100 text-xs py-2 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-teal-300">
              <PhoneCall className="w-3.5 h-3.5" />
              24/7 Emergency: 108 / 112
            </span>
            <span className="hidden sm:inline text-slate-300">
              OPD Hours: Mon – Sat, 9:00 AM – 6:00 PM IST
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/staff/login" className="text-blue-200 hover:text-white underline-offset-2 hover:underline">
              Staff Portal
            </Link>
            <span className="px-2 py-0.5 rounded-full bg-white/10 text-[11px] font-medium text-blue-100">
              CareConnect AI • Demo Only
            </span>
          </div>
        </div>
      </div>

      {/* Sticky Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0b2545] via-[#1d4ed8] to-[#0d9488] text-white flex items-center justify-center shadow-sm">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display font-bold text-[#0b2545] text-sm sm:text-base leading-tight">
                CarePlus Hospital
              </p>
              <p className="text-[11px] text-slate-500">Multispeciality Care • Hyderabad</p>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-600">
            {navLinks.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `transition-colors whitespace-nowrap ${
                    isActive ? 'text-[#1d4ed8] font-semibold' : 'hover:text-[#1d4ed8]'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              to="/book"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-sm font-semibold shadow-sm transition-all whitespace-nowrap"
            >
              <CalendarCheck className="w-4 h-4" />
              Book Appointment
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1.5 text-sm font-medium">
            {navLinks.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-lg ${
                    isActive ? 'bg-blue-50 text-[#1d4ed8] font-semibold' : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
            <Link
              to="/staff/login"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50"
            >
              Staff Portal
            </Link>
            <Link
              to="/book"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#1d4ed8] text-white font-semibold mt-2"
            >
              <CalendarCheck className="w-4 h-4" />
              Book Appointment
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Professional Footer */}
      <footer className="bg-[#0b2545] text-slate-200 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#1d4ed8] text-white flex items-center justify-center">
                <HeartPulse className="w-5 h-5" />
              </div>
              <span className="font-display font-bold text-white text-base">
                CarePlus Multispeciality Hospital
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              12-4-88 Health Avenue, Banjara Hills, Hyderabad, Telangana 500034
            </p>
            <p className="text-xs text-slate-400">
              Reception: +91 40 2345 6789 • care@careplushospital.com
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-300">
              Emergency Notice
            </p>
            <div className="rounded-xl bg-red-950/50 border border-red-400/30 p-3.5 text-xs text-red-100 leading-relaxed">
              For chest pain, severe breathing trouble, stroke symptoms, or trauma,{' '}
              <strong>call 108 or 112 immediately</strong> or visit our 24/7 Emergency Department.
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-300">
              Quick Links
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-300">
              <Link to="/departments" className="hover:text-white transition-colors">
                Departments
              </Link>
              <Link to="/doctors" className="hover:text-white transition-colors">
                Doctors
              </Link>
              <Link to="/book" className="hover:text-white transition-colors">
                Book Appointment
              </Link>
              <Link to="/my-records" className="hover:text-white transition-colors">
                My Records
              </Link>
              <Link to="/facilities" className="hover:text-white transition-colors">
                Facilities
              </Link>
              <Link to="/staff/login" className="hover:text-white transition-colors">
                Staff Portal
              </Link>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 py-4 px-4 sm:px-6 text-xs text-slate-400">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>CareConnect AI • CarePlus Multispeciality Hospital</span>
            <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-slate-200 text-[11px]">
              Demo Environment — Simulated OTP &amp; fictional hospital data
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
