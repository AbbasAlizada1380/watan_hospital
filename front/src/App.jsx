import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Layout, { Guard } from "./components/Layout";
import { Login, ForgotPassword, ResetPassword, NotFound } from "./pages/Auth";
import { Spinner } from "./components/ui";

// Pages are loaded on demand to keep the first download small.
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Patients = lazy(() => import("./pages/Patients"));
const Appointments = lazy(() => import("./pages/Appointments"));
const Visits = lazy(() => import("./pages/Visits"));
const Admissions = lazy(() => import("./pages/Admissions"));
const Wards = lazy(() => import("./pages/Wards"));
const LabOrders = lazy(() => import("./pages/LabOrders"));
const Medicines = lazy(() => import("./pages/Medicines"));
const Invoices = lazy(() => import("./pages/Invoices"));
const Reports = lazy(() => import("./pages/Reports"));
const management = (name) => lazy(() => import("./pages/Management").then((m) => ({ default: m[name] })));
const Doctors = management("Doctors");
const Departments = management("Departments");
const Staff = management("Staff");
const Expenses = management("Expenses");
const LabTests = management("LabTests");
const Users = management("Users");

const Loading = () => (
  <div className="flex justify-center py-20">
    <Spinner />
  </div>
);

const pages = [
  ["dashboard", "dashboard", Dashboard],
  ["patients", "patients", Patients],
  ["appointments", "appointments", Appointments],
  ["visits", "visits", Visits],
  ["admissions", "admissions", Admissions],
  ["wards", "wards", Wards],
  ["lab-orders", "labOrders", LabOrders],
  ["lab-tests", "labTests", LabTests],
  ["medicines", "medicines", Medicines],
  ["invoices", "invoices", Invoices],
  ["expenses", "expenses", Expenses],
  ["reports", "reports", Reports],
  ["doctors", "doctors", Doctors],
  ["departments", "departments", Departments],
  ["staff", "staff", Staff],
  ["users", "users", Users],
];

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          {pages.map(([path, resource, Page]) => (
            <Route
              key={path}
              path={path}
              element={
                <Guard resource={resource}>
                  <Suspense fallback={<Loading />}>
                    <Page />
                  </Suspense>
                </Guard>
              }
            />
          ))}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
