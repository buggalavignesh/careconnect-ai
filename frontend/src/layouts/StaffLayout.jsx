import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Building2,
  CalendarCheck2,
  CalendarClock,
  Clock,
  ExternalLink,
  HeartPulse,
  LayoutGrid,
  LogOut,
  Menu,
  ShieldCheck,
  Stethoscope,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/staff/overview', label: 'Shift Overview', icon: LayoutGrid },
  { to: '/staff/appointments', label: 'Appointments', icon: CalendarCheck2 },
  { to: '/staff/departments', label: 'Departments', icon: Building2 },
  { to: '/staff/doctors', label: 'Doctors', icon: Stethoscope },
  { to: '/staff/slots', label: 'Slots', icon: CalendarClock },
];

const pageMeta = {
  '/staff/overview': {
    title: 'Shift Overview',
    subtitle: 'Live CarePlus ward coverage, appointments & OPD capacity',
  },
  '/staff/appointments': {
    title: 'Appointments',
    subtitle: 'Confirm, complete, or manage patient OPD bookings',
  },
  '/staff/departments': {
    title: 'Departments',
    subtitle: 'Clinical wings, floors & desk extensions',
  },
  '/staff/doctors': {
    title: 'Doctors Directory',
    subtitle: 'Specialists, spoken languages & consultation fees',
  },
  '/staff/slots': {
    title: 'Slot Schedule',
    subtitle: 'OPD consultation windows in Asia/Kolkata (IST)',
  },
};

function useKolkataClock() {
  const [clock, setClock] = useState('');
  useEffect(() => {
    const update = () => {
      setClock(
        new Date().toLocaleTimeString('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })
      );
    };
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, []);
  return clock;
}

export default function StaffLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const istTime = useKolkataClock();

  function handleLogout() {
    logout();
    navigate('/staff/login');
  }

  const meta = pageMeta[location.pathname] || {
    title: 'Staff Portal',
    subtitle: 'CarePlus Multispeciality Hospital',
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0b2545] text-slate-100">
      <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
        <Link to="/staff/overview" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1d4ed8] to-[#0d9488] flex items-center justify-center shadow-sm">
            <HeartPulse className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-display font-bold text-sm text-white">CareConnect AI</p>
            <p className="text-[11px] text-blue-200">Staff Operations</p>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden text-slate-300 hover:text-white p-1"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-5 pt-5 pb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Hospital Desk
        </span>
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-teal-300">
          <Activity className="w-3 h-3" /> Live
        </span>
      </div>

      <nav aria-label="Staff navigation" className="flex-1 px-3 space-y-1">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-[#1d4ed8] text-white shadow-sm'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <Link
          to="/"
          className="flex items-center justify-between px-3 py-2 rounded-xl text-xs text-blue-200 hover:bg-white/10 hover:text-white transition-colors"
        >
          <span>Public Website</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>

        <div className="rounded-xl bg-white/10 p-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#0d9488]/30 text-teal-200 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-xs text-white truncate">{user?.full_name || 'Staff'}</p>
            <p className="text-[10px] uppercase tracking-wider text-teal-300 font-semibold">
              {user?.role || 'staff'}
            </p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium bg-white/10 hover:bg-red-500/20 hover:text-red-200 text-slate-200 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <aside className="hidden lg:block w-64 shrink-0">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#0b2545]/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 z-10 h-full">
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-4 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#0b2545] truncate">
                {meta.title}
              </h1>
              <p className="text-xs text-slate-500 truncate hidden sm:block">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {istTime && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-slate-100 text-slate-700 font-medium">
                <Clock className="w-3.5 h-3.5 text-[#1d4ed8]" />
                {istTime} IST
              </span>
            )}
            <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase bg-teal-50 text-[#0d9488] border border-teal-200">
              {user?.role}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
