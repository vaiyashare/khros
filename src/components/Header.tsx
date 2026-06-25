import { useState } from "react";
import { auth } from "../firebase";
import { signOut } from "firebase/auth";
import { LogOut, User, KeyRound, Sparkles } from "lucide-react";
import { ChangePasswordModal } from "./Auth";

export default function Header() {
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const user = auth.currentUser;

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  const getDisplayName = (email: string | null): string => {
    if (!email) return "ব্যবহারকারী";
    if (email.endsWith("@bexptracker.local")) {
      const name = email.split("@")[0];
      return name.charAt(0).toUpperCase() + name.slice(1);
    }
    return email;
  };

  return (
    <header className="bg-white border-b border-slate-100 sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* App Logo */}
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-tr from-teal-500 to-emerald-600 rounded-xl text-white shadow-md shadow-teal-500/10">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-800 tracking-tight flex items-center gap-1.5">
              <span>আমার পকেট হিসাব</span>
              <span className="text-xs px-2 py-0.5 bg-teal-50 text-teal-600 font-medium rounded-full border border-teal-100/50">
                এআই ট্র্যাকার
              </span>
            </h1>
          </div>
        </div>

        {/* User profile dropdown & logout */}
        {user && (
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-full">
              <div className="w-6 h-6 bg-teal-100 text-teal-700 font-semibold rounded-full flex items-center justify-center text-xs">
                {getDisplayName(user.email).charAt(0).toUpperCase()}
              </div>
              <span className="text-xs sm:text-sm font-medium text-slate-700 max-w-[120px] truncate">
                {getDisplayName(user.email)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setIsChangePasswordOpen(true)}
                title="পাসওয়ার্ড পরিবর্তন করুন"
                className="p-2 bg-slate-50 hover:bg-teal-50 hover:text-teal-600 border border-slate-100 rounded-full text-slate-500 transition-all"
              >
                <KeyRound className="w-4 h-4" />
              </button>
              
              <button
                onClick={handleLogout}
                title="লগআউট"
                className="p-2 bg-slate-50 hover:bg-red-50 hover:text-red-600 border border-slate-100 rounded-full text-slate-500 transition-all"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ChangePasswordModal 
        isOpen={isChangePasswordOpen} 
        onClose={() => setIsChangePasswordOpen(false)} 
      />
    </header>
  );
}
