import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuthStore } from './store/auth';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import AppLayout from './components/AppLayout';

// HR
import EmployeesPage from './pages/hr/EmployeesPage';
import EmployeeDetailPage from './pages/hr/EmployeeDetailPage';
import PayrollPage from './pages/hr/PayrollPage';
import LeavePage from './pages/hr/LeavePage';
import AttendancePage from './pages/hr/AttendancePage';

// CRM
import CompaniesPage from './pages/crm/CompaniesPage';
import ContactsPage from './pages/crm/ContactsPage';
import DealsPage from './pages/crm/DealsPage';
import DealDetailPage from './pages/crm/DealDetailPage';
import RecurringDealsPage from './pages/crm/RecurringDealsPage';

// Finance
import InvoicesPage from './pages/finance/InvoicesPage';
import InvoiceDetailPage from './pages/finance/InvoiceDetailPage';
import PaymentsPage from './pages/finance/PaymentsPage';
import QuotationsPage from './pages/finance/QuotationsPage';
import CommissionsPage from './pages/finance/CommissionsPage';

// Operations
import TasksPage from './pages/tasks/TasksPage';
import ActivitiesPage from './pages/tasks/ActivitiesPage';
import RemindersPage from './pages/tasks/RemindersPage';

// Catalog & Admin
import CatalogPage from './pages/catalog/CatalogPage';
import UsersPage from './pages/admin/UsersPage';
import AuditLogPage from './pages/admin/AuditLogPage';
import EmailSettingsPage from './pages/admin/EmailSettingsPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuthStore();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-glaw-primary border-t-transparent" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  const fetchMe = useAuthStore((s) => s.fetchMe);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />

          <Route path="hr" element={<Navigate to="/hr/employees" replace />} />
          <Route path="hr/employees" element={<EmployeesPage />} />
          <Route path="hr/employees/:id" element={<EmployeeDetailPage />} />
          <Route path="hr/payroll" element={<PayrollPage />} />
          <Route path="hr/leave" element={<LeavePage />} />
          <Route path="hr/attendance" element={<AttendancePage />} />

          <Route path="crm" element={<Navigate to="/crm/deals" replace />} />
          <Route path="crm/companies" element={<CompaniesPage />} />
          <Route path="crm/contacts" element={<ContactsPage />} />
          <Route path="crm/deals" element={<DealsPage />} />
          <Route path="crm/deals/:id" element={<DealDetailPage />} />
          <Route path="crm/recurring" element={<RecurringDealsPage />} />

          <Route path="finance" element={<Navigate to="/finance/invoices" replace />} />
          <Route path="finance/invoices" element={<InvoicesPage />} />
          <Route path="finance/invoices/:id" element={<InvoiceDetailPage />} />
          <Route path="finance/payments" element={<PaymentsPage />} />
          <Route path="finance/quotations" element={<QuotationsPage />} />
          <Route path="finance/commissions" element={<CommissionsPage />} />

          <Route path="tasks" element={<Navigate to="/tasks/board" replace />} />
          <Route path="tasks/board" element={<TasksPage />} />
          <Route path="tasks/activities" element={<ActivitiesPage />} />
          <Route path="tasks/reminders" element={<RemindersPage />} />

          <Route path="catalog" element={<CatalogPage />} />

          <Route path="admin" element={<Navigate to="/admin/users" replace />} />
          <Route path="admin/users" element={<UsersPage />} />
          <Route path="admin/audit" element={<AuditLogPage />} />
          <Route path="admin/email" element={<EmailSettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
