import { useState } from "react";
import { db } from "../firebase";
import { doc, deleteDoc } from "firebase/firestore";
import { 
  Trash2, 
  Search, 
  TrendingUp, 
  TrendingDown, 
  Calendar, 
  User, 
  MapPin, 
  Tag, 
  Utensils, 
  Car, 
  Briefcase, 
  Gift, 
  Zap, 
  Activity, 
  HelpCircle,
  GraduationCap,
  Sparkles,
  ShoppingBag
} from "lucide-react";
import { Transaction } from "../types";

interface TransactionListProps {
  transactions: Transaction[];
  onTransactionDeleted: () => void;
}

// Category to Icon and Color map helper
export const getCategoryConfig = (category: string) => {
  switch (category) {
    case "খাবার ও বাজার":
      return { icon: Utensils, color: "text-amber-600 bg-amber-50 border-amber-100" };
    case "যাতায়াত ও ভ্রমণ":
      return { icon: Car, color: "text-blue-600 bg-blue-50 border-blue-100" };
    case "বেতন ও আয়":
      return { icon: Briefcase, color: "text-emerald-600 bg-emerald-50 border-emerald-100" };
    case "উপহার ও সাহায্য":
      return { icon: Gift, color: "text-purple-600 bg-purple-50 border-purple-100" };
    case "ইউটিলিটি ও বিল":
      return { icon: Zap, color: "text-orange-600 bg-orange-50 border-orange-100" };
    case "চিকিৎসা ও ঔষধ":
      return { icon: Activity, color: "text-red-600 bg-red-50 border-red-100" };
    case "ব্যবসা":
      return { icon: ShoppingBag, color: "text-teal-600 bg-teal-50 border-teal-100" };
    case "পড়াশোনা":
      return { icon: GraduationCap, color: "text-indigo-600 bg-indigo-50 border-indigo-100" };
    default:
      return { icon: HelpCircle, color: "text-slate-600 bg-slate-50 border-slate-100" };
  }
};

export default function TransactionList({ transactions, onTransactionDeleted }: TransactionListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "income" | "expense">("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "yesterday" | "week" | "month">("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "highest" | "lowest">("newest");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Extract all categories currently in list for filters
  const uniqueCategories = Array.from(new Set(transactions.map((t) => t.category)));

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, "transactions", id));
      onTransactionDeleted();
      setDeleteConfirmId(null);
    } catch (err) {
      console.error("Error deleting transaction:", err);
    }
  };

  // Format date nicely in Bengali
  const formatDateBengali = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString("bn-BD", {
        year: "numeric",
        month: "long",
        day: "numeric"
      });
    } catch {
      return dateStr;
    }
  };

  // Filtered transactions
  const filteredTransactions = transactions.filter((t) => {
    const matchesSearch = 
      t.purpose.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.sourceOrPerson.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.originalText && t.originalText.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesType = typeFilter === "all" || t.type === typeFilter;
    const matchesCategory = categoryFilter === "all" || t.category === categoryFilter;

    // Date range filtering
    let matchesDate = true;
    if (dateFilter !== "all") {
      const todayStr = new Date().toISOString().split("T")[0];
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split("T")[0];

      if (dateFilter === "today") {
        matchesDate = t.date === todayStr;
      } else if (dateFilter === "yesterday") {
        matchesDate = t.date === yesterdayStr;
      } else if (dateFilter === "week") {
        const transDate = new Date(t.date);
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        matchesDate = transDate >= oneWeekAgo;
      } else if (dateFilter === "month") {
        const transDate = new Date(t.date);
        const oneMonthAgo = new Date();
        oneMonthAgo.setDate(oneMonthAgo.getDate() - 30);
        matchesDate = transDate >= oneMonthAgo;
      }
    }

    return matchesSearch && matchesType && matchesCategory && matchesDate;
  });

  // Sorted transactions
  const sortedTransactions = [...filteredTransactions].sort((a, b) => {
    if (sortBy === "newest") {
      // Prioritize createdAt timestamp if available
      if (a.createdAt && b.createdAt) {
        return b.createdAt - a.createdAt;
      }
      return b.date.localeCompare(a.date);
    }
    if (sortBy === "oldest") {
      if (a.createdAt && b.createdAt) {
        return a.createdAt - b.createdAt;
      }
      return a.date.localeCompare(b.date);
    }
    if (sortBy === "highest") {
      return b.amount - a.amount;
    }
    if (sortBy === "lowest") {
      return a.amount - b.amount;
    }
    return 0;
  });

  return (
    <div id="transactions-list-container" className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800 tracking-tight">লেনদেনের ইতিহাস</h2>
          <p className="text-xs text-slate-400 mt-0.5">আপনার বিগত দিনের আয় ও ব্যয়ের তালিকা</p>
        </div>

        {/* Quick filters / totals indicators */}
        <div className="text-xs font-semibold text-slate-500 bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-full flex gap-1.5">
          <span>মোট এন্ট্রি:</span>
          <span className="text-indigo-600">{sortedTransactions.length} টি</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="space-y-2.5">
        {/* Search */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="বিবরণ, ক্যাটাগরি বা ব্যক্তি খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 text-xs text-slate-700 transition-all placeholder:text-slate-400 font-medium"
          />
        </div>

        {/* Type & Category Filters stacked for sidebar space optimization */}
        <div className="grid grid-cols-2 gap-2">
          {/* Type Filter */}
          <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-200/80">
            <button
              onClick={() => setTypeFilter("all")}
              className={`flex-1 py-1.5 text-center text-[10px] sm:text-xs font-bold rounded-lg transition-all ${
                typeFilter === "all" ? "bg-white text-indigo-600 shadow-xs" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              সব
            </button>
            <button
              onClick={() => setTypeFilter("income")}
              className={`flex-1 py-1.5 text-center text-[10px] sm:text-xs font-bold rounded-lg transition-all ${
                typeFilter === "income" ? "bg-white text-emerald-600 shadow-xs" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              আয়
            </button>
            <button
              onClick={() => setTypeFilter("expense")}
              className={`flex-1 py-1.5 text-center text-[10px] sm:text-xs font-bold rounded-lg transition-all ${
                typeFilter === "expense" ? "bg-white text-rose-600 shadow-xs" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              ব্যয়
            </button>
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-2.5 py-2.5 bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 text-xs text-slate-600 transition-all font-semibold"
            >
              <option value="all">সকল ক্যাটাগরি</option>
              {uniqueCategories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Date Filter */}
          <div>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as any)}
              className="w-full px-2.5 py-2.5 bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 text-xs text-slate-600 transition-all font-semibold"
            >
              <option value="all">সকল সময় (All Time)</option>
              <option value="today">আজকে (Today)</option>
              <option value="yesterday">গতকাল (Yesterday)</option>
              <option value="week">গত ৭ দিন (7 Days)</option>
              <option value="month">গত ৩০ দিন (30 Days)</option>
            </select>
          </div>

          {/* Sort By Filter */}
          <div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full px-2.5 py-2.5 bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 text-xs text-slate-600 transition-all font-semibold"
            >
              <option value="newest">নতুন লেনদেন আগে</option>
              <option value="oldest">পুরাতন লেনদেন আগে</option>
              <option value="highest">টাকার পরিমাণ বেশি</option>
              <option value="lowest">টাকার পরিমাণ কম</option>
            </select>
          </div>
        </div>
      </div>

      {/* Transaction List */}
      <div className="space-y-3 overflow-y-auto max-h-[500px] pr-1.5">
        {sortedTransactions.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-slate-200 rounded-3xl bg-slate-50/50">
            <p className="text-slate-400 text-sm">কোনো লেনদেন খুঁজে পাওয়া যায়নি।</p>
            <p className="text-slate-300 text-xs mt-1">প্রথমে এআই ভয়েস বা ম্যানুয়াল দিয়ে হিসাব যুক্ত করুন।</p>
          </div>
        ) : (
          sortedTransactions.map((t) => {
            const config = getCategoryConfig(t.category);
            const IconComponent = config.icon;
            const isExpense = t.type === "expense";

            return (
              <div
                key={t.id}
                className="group flex items-center justify-between p-4 bg-white hover:bg-slate-50 border border-slate-100 rounded-2xl transition-all shadow-xs hover:shadow-md duration-200"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {/* Category icon */}
                  <div className={`p-3 rounded-xl border shrink-0 ${config.color}`}>
                    <IconComponent className="w-5 h-5" />
                  </div>

                  {/* Text details */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h4 className="font-bold text-slate-700 text-sm truncate">{t.purpose}</h4>
                      {t.originalText && (
                        <span className="flex items-center gap-0.5 text-[9px] font-bold text-teal-600 bg-teal-50/75 border border-teal-100/50 px-1.5 py-0.2 rounded-full cursor-help" title={`এআই বিশ্লেষণকৃত আসল টেক্সট: ${t.originalText}`}>
                          <Sparkles className="w-2.5 h-2.5" />
                          <span>এআই</span>
                        </span>
                      )}
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-y-1 gap-x-3 mt-1 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1 font-medium bg-slate-100 px-1.5 py-0.5 rounded-md">
                        <Tag className="w-3.5 h-3.5" />
                        <span>{t.category}</span>
                      </span>
                      {t.sourceOrPerson && (
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-slate-300" />
                          <span>{isExpense ? "কাকে:" : "কাছ থেকে:"} <strong className="text-slate-500 font-semibold">{t.sourceOrPerson}</strong></span>
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-300" />
                        <span>{formatDateBengali(t.date)}{t.time ? ` (${t.time})` : ""}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Amount & Actions */}
                <div className="flex items-center gap-3">
                  <div className="text-right shrink-0">
                    <span className={`text-sm sm:text-base font-extrabold flex items-center gap-0.5 justify-end ${
                      isExpense ? "text-rose-600" : "text-emerald-600"
                    }`}>
                      {isExpense ? "-" : "+"}
                      <span>৳{t.amount.toLocaleString("bn-BD")}</span>
                    </span>
                  </div>

                  {/* Delete button or confirmation */}
                  <div className="shrink-0">
                    {deleteConfirmId === t.id ? (
                      <div className="flex items-center gap-1 bg-rose-50 border border-rose-100 p-1 rounded-xl">
                        <button
                          onClick={() => handleDelete(t.id)}
                          className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold rounded-lg transition-all"
                        >
                          হ্যাঁ
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(null)}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-bold rounded-lg transition-all"
                        >
                          না
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeleteConfirmId(t.id)}
                        className="p-2 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                        title="মুছে ফেলুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
