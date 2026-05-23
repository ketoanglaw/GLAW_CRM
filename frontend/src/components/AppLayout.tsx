import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Building2,
  Wallet,
  CheckSquare,
  FolderOpen,
  Settings,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../store/auth';
import { ROLE_LABELS } from '../constants/labels';
import toast from 'react-hot-toast';

const modules = [
  {
    label: 'Tổng quan',
    to: '/',
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: 'Nhân sự',
    icon: Users,
    base: '/hr',
    children: [
      { to: '/hr/employees', label: 'Nhân viên' },
      { to: '/hr/payroll', label: 'Bảng lương' },
      { to: '/hr/leave', label: 'Nghỉ phép' },
      { to: '/hr/attendance', label: 'Chấm công' },
    ],
  },
  {
    label: 'CRM',
    icon: Building2,
    base: '/crm',
    children: [
      { to: '/crm/deals', label: 'Deals' },
      { to: '/crm/companies', label: 'Công ty' },
      { to: '/crm/contacts', label: 'Liên hệ' },
      { to: '/crm/recurring', label: 'Lặp lại' },
    ],
  },
  {
    label: 'Tài chính',
    icon: Wallet,
    base: '/finance',
    children: [
      { to: '/finance/invoices', label: 'Công nợ' },
      { to: '/finance/payments', label: 'Thanh toán' },
      { to: '/finance/quotations', label: 'Báo giá' },
      { to: '/finance/commissions', label: 'Hoa hồng' },
    ],
  },
  {
    label: 'Vận hành',
    icon: CheckSquare,
    base: '/tasks',
    children: [
      { to: '/tasks/board', label: 'Task board' },
      { to: '/tasks/activities', label: 'Hoạt động' },
      { to: '/tasks/reminders', label: 'Nhắc nhở' },
    ],
  },
  {
    label: 'Danh mục',
    to: '/catalog',
    icon: FolderOpen,
    adminOnly: true,
  },
  {
    label: 'Quản trị',
    icon: Settings,
    base: '/admin',
    adminOnly: true,
    children: [
      { to: '/admin/users', label: 'Người dùng' },
      { to: '/admin/audit', label: 'Audit log' },
      { to: '/admin/email', label: 'Cấu hình email' },
    ],
  },
];

export default function AppLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    '/hr': location.pathname.startsWith('/hr'),
    '/crm': location.pathname.startsWith('/crm'),
    '/finance': location.pathname.startsWith('/finance'),
    '/tasks': location.pathname.startsWith('/tasks'),
    '/admin': location.pathname.startsWith('/admin'),
  });

  const handleLogout = async () => {
    await logout();
    toast.success('Đã đăng xuất');
    navigate('/login');
  };

  const toggle = (base: string) => setExpanded((e) => ({ ...e, [base]: !e[base] }));

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-64 flex-col bg-glaw-primary text-white">
        <div className="border-b border-white/10 px-6 py-5">
          <h1 className="text-xl font-bold tracking-wide">GLAW</h1>
          <p className="text-xs text-white/70">Hệ thống quản trị nội bộ</p>
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          {modules
            .filter((m) => !m.adminOnly || user?.role === 'admin')
            .map((mod) => {
              if (mod.children) {
                const open = expanded[mod.base!];
                return (
                  <div key={mod.label} className="mb-1">
                    <button
                      type="button"
                      onClick={() => toggle(mod.base!)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm text-white/80 hover:bg-white/10"
                    >
                      <span className="flex items-center gap-3">
                        <mod.icon size={18} />
                        {mod.label}
                      </span>
                      <ChevronDown size={14} className={open ? 'rotate-180' : ''} />
                    </button>
                    {open && (
                      <div className="ml-4 mt-1 space-y-0.5 border-l border-white/10 pl-2">
                        {mod.children.map((c) => (
                          <NavLink
                            key={c.to}
                            to={c.to}
                            className={({ isActive }) =>
                              `block rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-white/15 font-medium' : 'text-white/70 hover:text-white'}`
                            }
                          >
                            {c.label}
                          </NavLink>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }
              return (
                <NavLink
                  key={mod.to}
                  to={mod.to!}
                  end={mod.end}
                  className={({ isActive }) =>
                    `mb-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${isActive ? 'bg-white/15 font-medium' : 'text-white/80 hover:bg-white/10'}`
                  }
                >
                  <mod.icon size={18} />
                  {mod.label}
                </NavLink>
              );
            })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <p className="truncate text-sm font-medium">{user?.fullName}</p>
          <p className="text-xs text-white/60">{user?.role ? ROLE_LABELS[user.role] : ''}</p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/10"
          >
            <LogOut size={16} />
            Đăng xuất
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto bg-slate-50">
        <Outlet />
      </main>
    </div>
  );
}
