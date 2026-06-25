import React, { useState } from "react";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  GoogleAuthProvider,
  signInWithPopup
} from "firebase/auth";
import { auth } from "../firebase";
import { KeyRound, Mail, User, Lock, ArrowRight, Eye, EyeOff, Sparkles, Chrome } from "lucide-react";

// Convert standard username to pseudo-email to support username-based login seamlessly
const formatEmail = (input: string): string => {
  const trimmed = input.trim().toLowerCase();
  if (trimmed.includes("@")) {
    return trimmed;
  }
  return `${trimmed}@bexptracker.local`;
};

interface AuthProps {
  onSuccess: () => void;
}

export default function Auth({ onSuccess }: AuthProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    if (!username.trim()) {
      setError("অনুগ্রহ করে ইউজারনেম বা ইমেইল লিখুন।");
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError("পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।");
      setLoading(false);
      return;
    }

    if (!isLogin && password !== confirmPassword) {
      setError("পাসওয়ার্ড দুটি মেলেনি!");
      setLoading(false);
      return;
    }

    const email = formatEmail(username);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
        onSuccess();
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
        setMessage("আপনার অ্যাকাউন্ট তৈরি সফল হয়েছে!");
        setTimeout(() => {
          onSuccess();
        }, 1000);
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/user-not-found" || err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
        setError("ইউজারনেম অথবা পাসওয়ার্ড সঠিক নয়।");
      } else if (err.code === "auth/email-already-in-use") {
        setError("এই ইউজারনেম বা ইমেইলটি ইতিমধ্যে ব্যবহৃত হচ্ছে।");
      } else if (err.code === "auth/invalid-email") {
        setError("সঠিক ইউজারনেম বা ইমেইল ব্যবহার করুন।");
      } else if (err.code === "auth/operation-not-allowed") {
        setError("এই অ্যাপে ইমেইল/পাসওয়ার্ড পদ্ধতি সক্রিয় করা নেই। অনুগ্রহ করে নিচের গুগল (Google) বোতামে ক্লিক করে লগইন করুন।");
      } else {
        setError("একটি ত্রুটি ঘটেছে। অনুগ্রহ করে আবার চেষ্টা করুন। (" + err.message + ")");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setMessage("");
    setLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      setMessage("গুগল লগইন সফল হয়েছে!");
      setTimeout(() => {
        onSuccess();
      }, 500);
    } catch (err: any) {
      console.error(err);
      setError("গুগল লগইন ব্যর্থ হয়েছে: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="auth-screen" className="min-h-screen flex items-center justify-center bg-radial from-slate-50 to-slate-100 p-4 font-sans">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden relative">
        
        {/* Aesthetic accent banner */}
        <div className="bg-gradient-to-r from-teal-500 to-emerald-600 p-8 text-white relative overflow-hidden text-center">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full blur-xl -ml-10 -mb-10"></div>
          
          <div className="inline-flex p-3 bg-white/15 rounded-2xl mb-3 backdrop-blur-md">
            <Sparkles className="w-8 h-8 text-yellow-300 animate-pulse" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">আমার পকেট হিসাব</h1>
          <p className="text-teal-50 text-sm mt-1">সহজ এআই-চালিত আয়-ব্যয় ট্র্যাকার</p>
        </div>

        <div className="p-8">
          <div className="flex gap-4 mb-6 border-b border-slate-100 pb-2">
            <button
              onClick={() => { setIsLogin(true); setError(""); setMessage(""); }}
              className={`flex-1 pb-3 text-center font-medium text-sm transition-colors relative ${
                isLogin ? "text-teal-600" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              লগইন করুন
              {isLogin && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-600 rounded-full" />}
            </button>
            <button
              onClick={() => { setIsLogin(false); setError(""); setMessage(""); }}
              className={`flex-1 pb-3 text-center font-medium text-sm transition-colors relative ${
                !isLogin ? "text-teal-600" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              নতুন অ্যাকাউন্ট
              {!isLogin && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-600 rounded-full" />}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                ইউজারনেম বা ইমেইল
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <User className="w-5 h-5" />
                </span>
                <input
                  type="text"
                  placeholder={isLogin ? "যেমন: karim বা mail@domain.com" : "যেমন: karim"}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                পাসওয়ার্ড
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Lock className="w-5 h-5" />
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="কমপক্ষে ৬ সংখ্যার"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {!isLogin && (
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  পাসওয়ার্ড নিশ্চিত করুন
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Lock className="w-5 h-5" />
                  </span>
                  <input
                    type="password"
                    placeholder="আবার লিখুন"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm transition-all"
                    required
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600 font-medium leading-relaxed">
                ⚠️ {error}
              </div>
            )}

            {message && (
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-700 font-medium leading-relaxed animate-pulse">
                🎉 {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-teal-600 hover:bg-teal-700 text-white font-medium rounded-xl text-sm transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>{isLogin ? "লগইন করুন" : "অ্যাকাউন্ট তৈরি করুন"}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-slate-100"></div>
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3 bg-white text-slate-400 font-semibold">অথবা (Or)</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full py-3 px-4 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-sm transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Chrome className="w-4 h-4 text-rose-500 animate-spin-slow" />
            <span>গুগল (Google) দিয়ে লগইন করুন</span>
          </button>

          {isLogin && (
            <div className="mt-6 p-4 bg-indigo-50/60 border border-indigo-100 rounded-2xl text-center">
              <p className="text-xs font-bold text-indigo-700 mb-2">দ্রুত লগইন করুন (সহজ টেস্ট):</p>
              <button
                type="button"
                onClick={async () => {
                  setUsername("vaiya");
                  setPassword("Ashik@@9");
                  setLoading(true);
                  setError("");
                  try {
                    await signInWithEmailAndPassword(auth, "vaiya@bexptracker.local", "Ashik@@9");
                    onSuccess();
                  } catch (err: any) {
                    setError("ভাইয়া লগইন ব্যর্থ হয়েছে। অনুগ্রহ করে পাসওয়ার্ড চেক করুন।");
                    setLoading(false);
                  }
                }}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl transition-all shadow-xs cursor-pointer"
              >
                ভাইয়া (vaiya) ইউজার দিয়ে অটো-লগইন
              </button>
            </div>
          )}

          <div className="mt-6 text-center text-xs text-slate-400">
            {isLogin ? (
              <p>আপনার কি কোন অ্যাকাউন্ট নেই? তবে আজই তৈরি করুন!</p>
            ) : (
              <p>ইতিমধ্যে অ্যাকাউন্ট আছে? সরাসরি লগইন করুন!</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Password change modal component inside settings
interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ChangePasswordModal({ isOpen, onClose }: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    if (newPassword.length < 6) {
      setError("নতুন পাসওয়ার্ডটি অবশ্যই কমপক্ষে ৬ সংখ্যার হতে হবে।");
      setLoading(false);
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError("নতুন পাসওয়ার্ড দুটি মেলেনি!");
      setLoading(false);
      return;
    }

    const user = auth.currentUser;
    if (!user || !user.email) {
      setError("কোন ব্যবহারকারী লগইন করা নেই।");
      setLoading(false);
      return;
    }

    try {
      // Re-authenticate user
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      
      // Update password
      await updatePassword(user, newPassword);
      setMessage("আপনার পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে!");
      
      // Clear inputs
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
        setError("বর্তমান পাসওয়ার্ডটি সঠিক নয়।");
      } else {
        setError("পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে। অনুগ্রহ করে সঠিক পাসওয়ার্ড দিয়ে পুনরায় চেষ্টা করুন।");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-slate-50 border-b border-slate-100 px-6 py-4 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-teal-600" />
            <span>পাসওয়ার্ড পরিবর্তন করুন</span>
          </h3>
          <button 
            onClick={onClose} 
            className="text-slate-400 hover:text-slate-600 font-bold text-lg"
          >
            ×
          </button>
        </div>
        
        <form onSubmit={handleChangePassword} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
              বর্তমান পাসওয়ার্ড
            </label>
            <input
              type="password"
              placeholder="আপনার বর্তমান পাসওয়ার্ড দিন"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
              নতুন পাসওয়ার্ড
            </label>
            <input
              type="password"
              placeholder="কমপক্ষে ৬ সংখ্যার নতুন পাসওয়ার্ড"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
              নতুন পাসওয়ার্ড নিশ্চিত করুন
            </label>
            <input
              type="password"
              placeholder="নতুন পাসওয়ার্ডটি আবার দিন"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm"
              required
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600 font-medium">
              ⚠️ {error}
            </div>
          )}

          {message && (
            <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-700 font-medium">
              🎉 {message}
            </div>
          )}

          <div className="flex gap-3 justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-medium rounded-xl transition-all"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                "পরিবর্তন করুন"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
