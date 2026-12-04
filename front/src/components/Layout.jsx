import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, Navigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { FaBars, FaChevronDown, FaRightFromBracket, FaUser, FaXmark } from "react-icons/fa6";
import { MENU } from "../config/menu";
import { can, LABELS } from "../config/constants";
import { signOut, setUser } from "../store";
import api, { errorMessage } from "../api/client";
import { formatDate } from "../utils/format";
import { Modal, confirmAction } from "./ui";

function Sidebar({ open, onClose }) {
  const user = useSelector((s) => s.user.currentUser);
  const sections = MENU.map((s) => ({ ...s, items: s.items.filter((i) => can(user, i.resource)) })).filter((s) => s.items.length);

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden" onClick={onClose} />}
      <aside
        className={`no-print fixed inset-y-0 right-0 z-50 flex w-64 flex-col bg-cyan-900 text-cyan-50 transition-transform lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-5">
          <div className="flex items-center gap-3">
            <img src="/logo.svg" alt="" className="h-10 w-10 rounded-xl bg-white/10 p-0.5" />
            <div>
              <p className="text-lg font-bold text-white">شفاخانه وطن</p>
              <p className="text-xs text-cyan-200">سیستم مدیریت شفاخانه</p>
            </div>
          </div>
          <button className="text-cyan-200 lg:hidden" onClick={onClose} aria-label="بستن منو">
            <FaXmark />
          </button>
        </div>
        <nav className="custom-scrollbar flex-1 overflow-y-auto px-3 pb-6">
          {sections.map((s) => (
            <div key={s.title} className="mt-4">
              <p className="mb-1 px-3 text-xs font-medium text-cyan-300/80">{s.title}</p>
              {s.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                      isActive ? "bg-white font-semibold text-cyan-900 shadow" : "text-cyan-50 hover:bg-white/10"
                    }`
                  }
                >
                  <Icon className="text-base" />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}

function ProfileModal({ open, onClose }) {
  const user = useSelector((s) => s.user.currentUser);
  const dispatch = useDispatch();
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  useEffect(() => setForm({ fullname: user?.fullname, email: user?.email }), [user, open]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.newPassword && form.newPassword !== form.confirm) return toast.error("تکرار رمز جدید مطابقت ندارد.");
    setSaving(true);
    try {
      const { data } = await api.patch("/auth/me", form);
      dispatch(setUser(data));
      toast.success("پروفایل به‌روزرسانی شد.");
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="پروفایل کاربری" size="sm">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">نام کامل</label>
          <input className="input" value={form.fullname || ""} onChange={set("fullname")} required />
        </div>
        <div>
          <label className="label">ایمیل</label>
          <input className="input" type="email" dir="ltr" value={form.email || ""} onChange={set("email")} required />
        </div>
        <div>
          <label className="label">رمز عبور جدید (اختیاری)</label>
          <input className="input" type="password" value={form.newPassword || ""} onChange={set("newPassword")} minLength={6} />
        </div>
        {form.newPassword && (
          <div>
            <label className="label">تکرار رمز جدید</label>
            <input className="input" type="password" value={form.confirm || ""} onChange={set("confirm")} required />
          </div>
        )}
        <div>
          <label className="label">
            رمز عبور فعلی <span className="text-red-500">*</span>
          </label>
          <input className="input" type="password" value={form.currentPassword || ""} onChange={set("currentPassword")} required />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-light" onClick={onClose}>
            لغو
          </button>
          <button className="btn-primary" disabled={saving}>
            ذخیره
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Navbar({ onMenu }) {
  const user = useSelector((s) => s.user.currentUser);
  const dispatch = useDispatch();
  const [menu, setMenu] = useState(false);
  const [profile, setProfile] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setMenu(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const logout = async () => {
    setMenu(false);
    if (await confirmAction("خروج از سیستم", "آیا می‌خواهید از سیستم خارج شوید؟", "بله، خارج شو")) dispatch(signOut());
  };

  return (
    <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:px-6">
      <div className="flex items-center gap-3">
        <button className="icon-btn lg:hidden" onClick={onMenu} aria-label="منو">
          <FaBars />
        </button>
        <div className="hidden text-sm text-slate-500 sm:block">
          امروز: <span className="font-semibold text-cyan-800">{formatDate(new Date())}</span>
        </div>
      </div>

      <div className="relative" ref={ref}>
        <button className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-slate-100" onClick={() => setMenu(!menu)}>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-700 font-bold text-white">{user?.fullname?.charAt(0)}</div>
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold text-slate-800">{user?.fullname}</p>
            <p className="text-xs text-slate-500">{LABELS.role[user?.role]}</p>
          </div>
          <FaChevronDown className={`text-xs text-slate-400 transition ${menu ? "rotate-180" : ""}`} />
        </button>
        {menu && (
          <div className="absolute left-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
            <p className="truncate px-3 py-2 text-xs text-slate-500" dir="ltr">
              {user?.email}
            </p>
            <button
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-slate-100"
              onClick={() => {
                setProfile(true);
                setMenu(false);
              }}
            >
              <FaUser className="text-slate-400" /> پروفایل و رمز عبور
            </button>
            <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50" onClick={logout}>
              <FaRightFromBracket /> خروج
            </button>
          </div>
        )}
      </div>
      <ProfileModal open={profile} onClose={() => setProfile(false)} />
    </header>
  );
}

export default function Layout() {
  const user = useSelector((s) => s.user.currentUser);
  const [open, setOpen] = useState(false);
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar onMenu={() => setOpen(true)} />
        <main className="custom-scrollbar flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/** Wraps a page so only roles with read permission can open it. */
export function Guard({ resource, children }) {
  const user = useSelector((s) => s.user.currentUser);
  if (!can(user, resource)) {
    return (
      <div className="card p-10 text-center">
        <p className="text-lg font-bold text-slate-700">دسترسی ندارید</p>
        <p className="mt-2 text-sm text-slate-500">این بخش برای نقش شما فعال نیست.</p>
      </div>
    );
  }
  return children;
}
