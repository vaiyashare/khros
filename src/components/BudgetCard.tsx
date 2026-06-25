import { useState, useEffect } from "react";
import { PiggyBank, Edit3, Check, X, AlertTriangle, TrendingUp, Sparkles } from "lucide-react";

interface BudgetCardProps {
  currentMonthExpenses: number;
  budgetLimit: number;
  onUpdateBudget: (newLimit: number) => Promise<void>;
}

export default function BudgetCard({
  currentMonthExpenses,
  budgetLimit,
  onUpdateBudget,
}: BudgetCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [inputLimit, setInputLimit] = useState(budgetLimit > 0 ? String(budgetLimit) : "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Sync state if budgetLimit changes from outside (e.g. database load)
  useEffect(() => {
    setInputLimit(budgetLimit > 0 ? String(budgetLimit) : "");
  }, [budgetLimit]);

  const percentage = budgetLimit > 0 ? Math.min(100, Math.round((currentMonthExpenses / budgetLimit) * 100)) : 0;
  const isOverBudget = budgetLimit > 0 && currentMonthExpenses > budgetLimit;
  const isCloseToBudget = budgetLimit > 0 && !isOverBudget && currentMonthExpenses >= budgetLimit * 0.8;

  const handleSave = async () => {
    setError("");
    const numericLimit = parseFloat(inputLimit.trim());
    if (isNaN(numericLimit) || numericLimit <= 0) {
      setError("দয়া করে একটি সঠিক ইতিবাচক সংখ্যা লিখুন।");
      return;
    }

    setLoading(true);
    try {
      await onUpdateBudget(numericLimit);
      setIsEditing(false);
    } catch (err: any) {
      setError("বাজেট সেভ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  // Determine progress bar color based on usage
  const getProgressBarColor = () => {
    if (percentage >= 90) return "bg-rose-500 shadow-xs shadow-rose-500/20";
    if (percentage >= 75) return "bg-amber-500 shadow-xs shadow-amber-500/20";
    return "bg-indigo-500 shadow-xs shadow-indigo-500/20";
  };

  // English to Bengali digits converter for friendly UI
  const toBengaliNumber = (num: number) => {
    const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
    return num
      .toLocaleString("en-US", { useGrouping: false })
      .replace(/\d/g, (digit) => bengaliDigits[parseInt(digit)]);
  };

  const formatTaka = (amount: number) => {
    return `৳${amount.toLocaleString("bn-BD")}`;
  };

  const currentMonthName = new Date().toLocaleDateString("bn-BD", { month: "long" });

  return (
    <div id="monthly-budget-card" className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between h-full relative overflow-hidden group">
      <div className="space-y-4">
        {/* Card Header */}
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest block">
              {currentMonthName} মাসের বাজেট
            </span>
            <div className="flex items-center gap-1.5">
              <h3 className="text-2xl font-black text-slate-800 tracking-tight font-display">
                {budgetLimit > 0 ? formatTaka(budgetLimit) : "বাজেট সেট নেই"}
              </h3>
              {!isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
                  title="বাজেট সেট বা এডিট করুন"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          <div className={`p-3 rounded-2xl ${budgetLimit === 0 ? "bg-slate-100 text-slate-500" : isOverBudget ? "bg-rose-50 text-rose-600" : isCloseToBudget ? "bg-amber-50 text-amber-600" : "bg-indigo-50 text-indigo-600"}`}>
            <PiggyBank className="w-5 h-5" />
          </div>
        </div>

        {/* Budget Setting Input Block */}
        {isEditing ? (
          <div className="space-y-2.5 bg-slate-50 border border-slate-200/60 p-3 rounded-2xl transition-all">
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={inputLimit}
                onChange={(e) => {
                  setInputLimit(e.target.value);
                  setError("");
                }}
                placeholder="বাজেট সীমা (টাকা)"
                className="flex-1 min-w-0 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 font-semibold"
                autoFocus
              />
              <button
                onClick={handleSave}
                disabled={loading}
                className="p-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-xl transition-all shrink-0 cursor-pointer"
                title="সংরক্ষণ করুন"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setIsEditing(false);
                  setInputLimit(budgetLimit > 0 ? String(budgetLimit) : "");
                  setError("");
                }}
                disabled={loading}
                className="p-2 bg-slate-200 hover:bg-slate-300 text-slate-600 rounded-xl transition-all shrink-0 cursor-pointer"
                title="বাতিল করুন"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {error && <p className="text-[10px] text-rose-600 font-bold">{error}</p>}
          </div>
        ) : (
          /* Spending and Progress stats */
          <div className="space-y-3">
            {budgetLimit > 0 ? (
              <div className="space-y-2">
                {/* Spent & Remaining Text */}
                <div className="flex justify-between items-end text-xs font-semibold text-slate-500">
                  <span>ব্যয়: <strong className="text-slate-800 font-bold">{formatTaka(currentMonthExpenses)}</strong></span>
                  <span>{percentage}% ব্যবহৃত</span>
                </div>

                {/* Progress Bar Container */}
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${getProgressBarColor()} transition-all duration-700 ease-out`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                {/* Remaining Amount Info */}
                <div className="flex justify-between items-center text-[10px] font-bold">
                  {isOverBudget ? (
                    <span className="text-rose-600 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      বাজেট অতিক্রম করেছে: {formatTaka(currentMonthExpenses - budgetLimit)}
                    </span>
                  ) : (
                    <span className="text-emerald-600">
                      অবশিষ্ট: {formatTaka(budgetLimit - currentMonthExpenses)}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              /* No Budget set prompt */
              <div className="bg-slate-50 rounded-2xl p-4 text-center border border-dashed border-slate-200">
                <p className="text-[11px] font-bold text-slate-500 mb-2">
                  কোনো মাসিক বাজেট সেট করা নেই। আজই সেট করে খরচ নিয়ন্ত্রণ করুন!
                </p>
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[10px] font-black transition-all cursor-pointer shadow-xs shadow-indigo-500/10 hover:shadow-sm"
                >
                  মাসিক বাজেট সেট করুন
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Exceeded/Close to Budget Alerts */}
      {budgetLimit > 0 && !isEditing && (
        <div className="mt-2.5">
          {isOverBudget ? (
            <div className="bg-rose-50 border border-rose-100 rounded-xl p-2.5 text-[10px] font-bold text-rose-700 flex items-start gap-1.5 animate-pulse">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-500" />
              <span>সাবধান! আপনি এই মাসের বাজেট অতিক্রম করেছেন। অতিরিক্ত ব্যয় নিয়ন্ত্রণ করুন।</span>
            </div>
          ) : isCloseToBudget ? (
            <div className="bg-amber-50 border border-amber-100 rounded-xl p-2.5 text-[10px] font-bold text-amber-700 flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-500" />
              <span>সতর্কতা! আপনি বাজেটের ৮০% ব্যয় করেছেন। হিসেব করে খরচ করুন।</span>
            </div>
          ) : (
            percentage > 0 && (
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-2.5 text-[10px] font-bold text-emerald-700 flex items-start gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                <span>চমৎকার! আপনার খরচ নিয়ন্ত্রণে রয়েছে। এভাবেই চালিয়ে যান।</span>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
