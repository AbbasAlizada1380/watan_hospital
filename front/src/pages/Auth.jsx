import { useState } from "react";
import { Link, Navigate, useNavigate, useParams, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { FaEnvelope, FaLock, FaEye, FaEyeSlash } from "react-icons/fa6";
import { signIn } from "../store";
import api, { errorMessage } from "../api/client";

function AuthShell({ title, subtitle, children }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-cyan-900 via-cyan-800 to-teal-700 p-4">
      <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-cyan-400/20 blur-3xl" />
      <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-teal-300/20 blur-3xl" />
      <div className="relative w-full max-w-md rounded-3xl bg-white/95 p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <img src="/logo.svg" alt="" className="mx-auto h-16 w-16 rounded-2xl shadow-lg" />
          <h1 className="mt-4 text-2xl font-bold text-cyan-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}

function IconInput({ icon: Icon, ...props }) {
  return (
    <div className="relative">
      <Icon className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input className="input py-2.5 pr-10" {...props} />
    </div>
  );
}

export function Login() {
  const dispatch = useDispatch();
  const location = useLocation();
  const { currentUser, loading, error } = useSelector((s) => s.user);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);

  if (currentUser) return <Navigate to={location.state?.from || "/dashboard"} replace />;

  return (
    <AuthShell title="شفاخانه وطن" subtitle="برای ورود به سیستم، اطلاعات حساب خود را وارد کنید">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          dispatch(signIn({ email, password }));
        }}
      >
        <div>
          <label className="label">ایمیل</label>
          <IconInput icon={FaEnvelope} type="email" dir="ltr" style={{ textAlign: "right" }} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="example@watan.af" required autoFocus />
        </div>
        <div>
          <label className="label">رمز عبور</label>
          <div className="relative">
            <IconInput icon={FaLock} type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="button" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" onClick={() => setShow(!show)} aria-label="نمایش رمز">
              {show ? <FaEyeSlash /> : <FaEye />}
            </button>
          </div>
        </div>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
        <button className="btn-primary w-full py-2.5" disabled={loading}>
          {loading ? "در حال ورود..." : "ورود"}
        </button>
        <p className="text-center text-sm">
          <Link to="/forgot-password" className="text-cyan-700 hover:underline">
            رمز عبور را فراموش کرده‌اید؟
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setSent(data.message);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="بازیابی رمز عبور" subtitle="ایمیل حساب خود را وارد کنید تا لینک بازیابی ارسال شود">
      {sent ? (
        <p className="rounded-lg bg-emerald-50 p-4 text-center text-sm text-emerald-700">{sent}</p>
      ) : (
        <form className="space-y-4" onSubmit={submit}>
          <IconInput icon={FaEnvelope} type="email" dir="ltr" style={{ textAlign: "right" }} value={email} onChange={(e) => setEmail(e.target.value)} required />
          <button className="btn-primary w-full py-2.5" disabled={loading}>
            {loading ? "در حال ارسال..." : "ارسال لینک"}
          </button>
        </form>
      )}
      <p className="mt-4 text-center text-sm">
        <Link to="/login" className="text-cyan-700 hover:underline">
          بازگشت به صفحه ورود
        </Link>
      </p>
    </AuthShell>
  );
}

export function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password !== confirm) return toast.error("تکرار رمز عبور مطابقت ندارد.");
    setLoading(true);
    try {
      const { data } = await api.post(`/auth/reset-password/${token}`, { password });
      toast.success(data.message);
      navigate("/login");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="تعیین رمز عبور جدید">
      <form className="space-y-4" onSubmit={submit}>
        <div>
          <label className="label">رمز عبور جدید</label>
          <IconInput icon={FaLock} type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <div>
          <label className="label">تکرار رمز عبور</label>
          <IconInput icon={FaLock} type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </div>
        <button className="btn-primary w-full py-2.5" disabled={loading}>
          ذخیره رمز عبور
        </button>
      </form>
    </AuthShell>
  );
}

export function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="text-6xl font-bold text-cyan-800">۴۰۴</p>
      <p className="mt-3 text-slate-600">صفحه مورد نظر پیدا نشد.</p>
      <Link to="/dashboard" className="btn-primary mt-6">
        بازگشت به داشبورد
      </Link>
    </div>
  );
}
