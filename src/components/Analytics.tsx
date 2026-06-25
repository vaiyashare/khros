import { useMemo } from "react";
import { Transaction } from "../types";
import { TrendingUp, TrendingDown, Landmark, Sparkles, AlertTriangle } from "lucide-react";

interface AnalyticsProps {
  transactions: Transaction[];
}

export default function Analytics({ transactions }: AnalyticsProps) {
  // Calculations
  const stats = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;
    const expenseByCategory: { [key: string]: number } = {};

    transactions.forEach((t) => {
      if (t.type === "income") {
        totalIncome += t.amount;
      } else {
        totalExpense += t.amount;
        expenseByCategory[t.category] = (expenseByCategory[t.category] || 0) + t.amount;
      }
    });

    const balance = totalIncome - totalExpense;
    
    // Sort expenses by category descending
    const expenseBreakdown = Object.keys(expenseByCategory).map((cat) => ({
      category: cat,
      amount: expenseByCategory[cat],
      percentage: totalExpense > 0 ? Math.round((expenseByCategory[cat] / totalExpense) * 100) : 0
    })).sort((a, b) => b.amount - a.amount);

    // Expense-to-income ratio
    const expenseRatio = totalIncome > 0 ? Math.min(100, Math.round((totalExpense / totalIncome) * 100)) : 0;

    return {
      totalIncome,
      totalExpense,
      balance,
      expenseBreakdown,
      expenseRatio
    };
  }, [transactions]);

  // Format numbers to beautiful Bengali numbers optionally or keeping standard readable numbers
  const formatTaka = (amount: number) => {
    return `৳${amount.toLocaleString("bn-BD")}`;
  };

  // Generate recommendation notes based on the budget state
  const getAIRecommendation = () => {
    const { totalIncome, totalExpense, expenseRatio, balance } = stats;
    
    if (transactions.length === 0) {
      return "আপনার কোনো ডাটা নেই। দয়া করে আপনার আয়-ব্যয়ের হিসাব যুক্ত করুন। আমি আপনাকে চমৎকার আর্থিক পরামর্শ প্রদান করব!";
    }

    if (totalIncome === 0 && totalExpense > 0) {
      return "⚠️ আপনি শুধু ব্যয় নথিভুক্ত করেছেন কিন্তু কোনো আয়ের হিসাব এখনো দেননি। আয়ের হিসাবও দিলে আপনি একটি সঠিক বাজেট ওভারভিউ পাবেন।";
    }

    if (expenseRatio > 90) {
      return "🚨 বিপদসংকেত! আপনি আপনার আয়ের ৯০% এর বেশি খরচ করে ফেলেছেন। অতি প্রয়োজন ছাড়া খরচ কমানোর পরামর্শ রইলো।";
    } else if (expenseRatio > 70) {
      return "⚠️ আপনার মোট ব্যয়ের হার কিছুটা বেশি (৭০% এর উপরে)। মাসের বাকি দিনগুলোতে একটু হিসেবি চলুন যাতে সঞ্চয় ভালো হয়।";
    } else if (expenseRatio > 40) {
      return "👍 চমৎকার! আপনার আয়ের সাথে ব্যয়ের বেশ ভালো ভারসাম্য বজায় রয়েছে। নিয়মিত এভাবে সঞ্চয় অব্যহত রাখুন।";
    } else {
      return "🎉 অসাধারণ! আপনার আয়ের বেশির ভাগ অংশই আপনি সঞ্চয় করতে পারছেন। এভাবে চললে আপনার চমৎকার সঞ্চয় তহবিল গড়ে উঠবে!";
    }
  };

  return (
    <div className="space-y-6">
      
      {/* 1. Visual Graphs and Categories Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* comparative meter / expense ratio progress indicator */}
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-3xl p-6 space-y-4">
          <div>
            <h4 className="text-sm font-bold text-white">আয় বনাম ব্যয় অনুপাত (Ratio)</h4>
            <p className="text-xs text-slate-400">আপনার মোট উপার্জনের কত অংশ ব্যয় হচ্ছে</p>
          </div>

          <div className="flex flex-col items-center justify-center py-6 relative">
            {/* Custom Responsive SVG Progress Gauge Ring */}
            <svg className="w-40 h-40 transform -rotate-90">
              <circle
                cx="80"
                cy="80"
                r="64"
                stroke="#1e293b"
                strokeWidth="12"
                fill="transparent"
              />
              <circle
                cx="80"
                cy="80"
                r="64"
                stroke={stats.expenseRatio > 80 ? "#f43f5e" : stats.expenseRatio > 50 ? "#fbbf24" : "#34d399"}
                strokeWidth="12"
                fill="transparent"
                strokeDasharray={402}
                strokeDashoffset={402 - (402 * stats.expenseRatio) / 100}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-out"
              />
            </svg>
            
            {/* Center percentage label */}
            <div className="absolute flex flex-col items-center">
              <span className="text-3xl font-extrabold text-white">{stats.expenseRatio}%</span>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">ব্যয়ের হার</span>
            </div>
          </div>

          {/* Quick status labels */}
          <div className="flex justify-between items-center bg-slate-800/80 border border-slate-700/40 p-3 rounded-2xl text-xs">
            <div className="flex items-center gap-1.5 font-medium text-slate-300">
              <div className="w-2.5 h-2.5 bg-emerald-400 rounded-full"></div>
              <span>সঞ্চয়: {100 - stats.expenseRatio}%</span>
            </div>
            <div className="flex items-center gap-1.5 font-medium text-slate-300">
              <div className="w-2.5 h-2.5 bg-rose-400 rounded-full"></div>
              <span>ব্যয়: {stats.expenseRatio}%</span>
            </div>
          </div>
        </div>

        {/* Expenses Category Breakdown bar chart */}
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-3xl p-6 space-y-4">
          <div>
            <h4 className="text-sm font-bold text-white">ব্যয়ের খাত ভিত্তিক বিশ্লেষণ</h4>
            <p className="text-xs text-slate-400">কোন খাতে কত টাকা খরচ হচ্ছে</p>
          </div>

          <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
            {stats.expenseBreakdown.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-xs font-medium">
                কোনো খরচের রেকর্ড নেই।
              </div>
            ) : (
              stats.expenseBreakdown.map((item, idx) => {
                // Alternating color palettes for visual appeal inside dark background
                const barColors = [
                  "bg-rose-400", "bg-amber-400", "bg-sky-400", "bg-violet-400", "bg-emerald-400", "bg-pink-400"
                ];
                const colorClass = barColors[idx % barColors.length];

                return (
                  <div key={item.category} className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-300">{item.category}</span>
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <span className="font-semibold">{formatTaka(item.amount)}</span>
                        <span className="font-bold text-slate-500">({item.percentage}%)</span>
                      </div>
                    </div>
                    {/* Custom progress bar */}
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${colorClass} transition-all duration-700`}
                        style={{ width: `${item.percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

      {/* 2. AI recommendation Card */}
      <div className="bg-gradient-to-r from-blue-950/40 to-indigo-950/40 border border-indigo-500/20 rounded-3xl p-5 flex items-start gap-4">
        <div className="p-3 bg-indigo-600 rounded-2xl text-white shrink-0 shadow-md shadow-indigo-500/10">
          <Sparkles className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <h4 className="text-xs font-bold text-indigo-400 tracking-wider uppercase">পকেট এআই পরামর্শ (AI Advisor)</h4>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-semibold">
            {getAIRecommendation()}
          </p>
        </div>
      </div>

    </div>
  );
}
