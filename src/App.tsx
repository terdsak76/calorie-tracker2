import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Trash2, 
  ChevronLeft, 
  ChevronRight,
  X,
  Flame,
  Calendar as CalendarIcon,
  Apple,
  Coffee,
  Utensils,
  Pizza,
  LayoutDashboard,
  BarChart3,
  Settings,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  User as UserIcon,
  Sparkles
} from 'lucide-react';
import { 
  format, parseISO, addDays, subDays, isSameDay, 
  startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, 
  endOfWeek, eachWeekOfInterval, subMonths, addMonths,
  getWeekOfMonth, startOfDay, isValid
} from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine
} from 'recharts';
import { FoodItem, MealType, MEAL_TYPES, UserGoal } from './types';

// --- Default Values ---
const DEFAULT_GOAL: UserGoal = {
  calories: 2000,
  protein: 150,
  carbs: 200,
  fat: 70
};

const MEAL_ICONS: Record<MealType, React.ReactNode> = {
  Breakfast: <Coffee size={20} />,
  Lunch: <Utensils size={20} />,
  Dinner: <Pizza size={20} />,
  Snacks: <Apple size={20} />
};

const safeFormat = (date: any, formatStr: string) => {
  try {
    if (!date) return 'N/A';
    let d: Date;
    if (date instanceof Date) {
      d = date;
    } else if (typeof date === 'string') {
      d = parseISO(date);
    } else if (typeof date === 'number') {
      d = new Date(date);
    } else {
      return 'Invalid';
    }
    
    if (!isValid(d)) return 'Invalid';
    return format(d, formatStr);
  } catch (e) {
    console.error("Date formatting error", e);
    return 'Error';
  }
};

const robustSort = (a: FoodItem, b: FoodItem) => {
  try {
    const dateA = a?.date || '';
    const dateB = b?.date || '';
    return dateB.localeCompare(dateA);
  } catch (e) {
    return 0;
  }
};

const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

export default function App() {
  return (
    <CalorieTrackerApp />
  );
}

function CalorieTrackerApp() {
  // Initialize States synchronously from localStorage to ensure instant render (prevents stuck initialization screens)
  const [profileName, setProfileName] = useState(() => {
    try {
      return localStorage.getItem('calorie_tracker_username') || 'Guest';
    } catch (e) {
      return 'Guest';
    }
  });

  const [goal, setGoal] = useState<UserGoal>(() => {
    try {
      const persistedGoal = localStorage.getItem('calorie_tracker_goal');
      if (persistedGoal) {
        const parsed = JSON.parse(persistedGoal);
        return {
          calories: Number(parsed.calories) || DEFAULT_GOAL.calories,
          protein: Number(parsed.protein) || DEFAULT_GOAL.protein,
          carbs: Number(parsed.carbs) || DEFAULT_GOAL.carbs,
          fat: Number(parsed.fat) || DEFAULT_GOAL.fat,
          sugar: Number(parsed.sugar) || 0
        };
      }
    } catch (e) {
      console.warn("Failed to load custom goals from localStorage", e);
    }
    return DEFAULT_GOAL;
  });

  const [foods, setFoods] = useState<FoodItem[]>(() => {
    try {
      const storageSource = localStorage.getItem('calorie_tracker_foods');
      if (storageSource) {
        const parsed = JSON.parse(storageSource);
        if (Array.isArray(parsed)) {
          return parsed.map(f => {
            if (!f) return null;
            return {
              id: f.id || Math.random().toString(36).substr(2, 9),
              name: String(f.name || 'Recovered item'),
              calories: Math.max(0, parseFloat(f.calories as any) || 0),
              sugar: Math.max(0, parseFloat(f.sugar as any) || 0),
              protein: Math.max(0, parseFloat(f.protein as any) || 0),
              carbs: Math.max(0, parseFloat(f.carbs as any) || 0),
              fat: Math.max(0, parseFloat(f.fat as any) || 0),
              date: String(f.date || format(new Date(), 'yyyy-MM-dd')),
              mealType: (f.mealType as MealType) || 'Breakfast'
            } as FoodItem;
          }).filter((f): f is FoodItem => !!f).sort(robustSort);
        }
      }
    } catch (e) {
      console.error("Failed to load foods from storage", e);
    }
    return [];
  });

  const [currentDateStr, setCurrentDateStr] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [summaryMonthStr, setSummaryMonthStr] = useState(format(new Date(), 'yyyy-MM'));
  const [view, setView] = useState<'daily' | 'summary'>('daily');

  // Modal Control States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [notification, setNotification] = useState<{ msg: string, type: 'success' | 'error' } | null>(null);

  // Form states for log entries
  const [foodName, setFoodName] = useState('');
  const [calories, setCalories] = useState('');
  const [sugar, setSugar] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [mealType, setMealType] = useState<MealType>('Breakfast');

  // Input states for settings/profile Edit
  const [editName, setEditName] = useState(profileName);
  const [editCalories, setEditCalories] = useState(String(goal.calories));
  const [editProtein, setEditProtein] = useState(String(goal.protein));
  const [editCarbs, setEditCarbs] = useState(String(goal.carbs));
  const [editFat, setEditFat] = useState(String(goal.fat));

  // Sync profile edits back to inputs when settings modal opens
  useEffect(() => {
    setEditName(profileName);
    setEditCalories(String(goal.calories));
    setEditProtein(String(goal.protein));
    setEditCarbs(String(goal.carbs));
    setEditFat(String(goal.fat));
  }, [isSettingsOpen, profileName, goal]);

  // Tell watchdog main.tsx setup is fully initialized
  useEffect(() => {
    (window as any).__APP_READY__ = true;
    (window as any).__APP_HEARTBEAT__ = Date.now();
    const interval = setInterval(() => {
      (window as any).__APP_HEARTBEAT__ = Date.now();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  // Sync foods state to localStorage when changed
  useEffect(() => {
    try {
      localStorage.setItem('calorie_tracker_foods', JSON.stringify(foods));
    } catch (e) {
      console.error("Failed to save foods to storage", e);
    }
  }, [foods]);

  // Day rollover checker (updates date string if midnight passes while app is open)
  useEffect(() => {
    const interval = setInterval(() => {
      const today = format(new Date(), 'yyyy-MM-dd');
      if (today !== currentDateStr) {
        setCurrentDateStr(today);
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [currentDateStr]);

  // Auto Dismiss Notifications
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Save changes to profile & goals locally
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const newGoal: UserGoal = {
      calories: Math.max(100, Number(editCalories) || DEFAULT_GOAL.calories),
      protein: Math.max(0, Number(editProtein) || DEFAULT_GOAL.protein),
      carbs: Math.max(0, Number(editCarbs) || DEFAULT_GOAL.carbs),
      fat: Math.max(0, Number(editFat) || DEFAULT_GOAL.fat),
      sugar: goal.sugar || 0
    };
    const newName = editName.trim() || 'Guest';

    try {
      localStorage.setItem('calorie_tracker_username', newName);
      localStorage.setItem('calorie_tracker_goal', JSON.stringify(newGoal));
      setProfileName(newName);
      setGoal(newGoal);
      setIsSettingsOpen(false);
      setNotification({ msg: "Profile & Goals saved!", type: 'success' });
    } catch (err) {
      console.error(err);
      setNotification({ msg: "Could not save modifications.", type: 'error' });
    }
  };

  // Log food submission
  const handleAddFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodName || !calories) return;

    const newFood: FoodItem = {
      id: Math.random().toString(36).substr(2, 9),
      name: foodName.trim(),
      calories: Math.max(0, parseFloat(calories) || 0),
      sugar: Math.max(0, parseFloat(sugar) || 0),
      protein: Math.max(0, parseFloat(protein) || 0),
      carbs: Math.max(0, parseFloat(carbs) || 0),
      fat: Math.max(0, parseFloat(fat) || 0),
      mealType,
      date: currentDateStr
    };

    setFoods(prev => [newFood, ...prev]);
    
    // Reset forms
    setFoodName('');
    setCalories('');
    setSugar('');
    setProtein('');
    setCarbs('');
    setFat('');
    setIsAddModalOpen(false);
    setNotification({ msg: 'Food logged successfully!', type: 'success' });
  };

  // Delete log entry
  const handleDeleteFood = (id: string) => {
    setFoods(prev => prev.filter(f => f.id !== id));
    setNotification({ msg: 'Log entry removed', type: 'success' });
  };

  const handleClearAllData = () => {
    if (confirm("Are you sure you want to clear your entire calorie history? This cannot be undone.")) {
      setFoods([]);
      localStorage.removeItem('calorie_tracker_foods');
      setNotification({ msg: 'All trackings cleared.', type: 'success' });
    }
  };

  // Food Library system (re-suggest past log items for easy logging)
  const foodLibrary = useMemo(() => {
    const library: Record<string, FoodItem> = {};
    [...foods]
      .sort(robustSort)
      .forEach(f => {
        if (!f.name) return;
        const lowerName = f.name.toLowerCase().trim();
        if (!library[lowerName]) {
          library[lowerName] = f;
        }
      });
    return library;
  }, [foods]);

  const foodSuggestions = useMemo(() => {
    const term = foodName.toLowerCase().trim();
    if (!term || term.length < 1) return [];
    
    return Object.values(foodLibrary)
      .filter(f => f.name.toLowerCase().includes(term))
      .slice(0, 5);
  }, [foodName, foodLibrary]);

  const selectSuggestion = (f: FoodItem) => {
    setFoodName(f.name);
    setCalories(String(f.calories));
    setSugar(String(f.sugar || 0));
    setProtein(String(f.protein));
    setCarbs(String(f.carbs));
    setFat(String(f.fat));
    setMealType(f.mealType);
  };

  // Macro Totals and Filtering calculations
  const summaryMonth = useMemo(() => parseISO(summaryMonthStr + '-01'), [summaryMonthStr]);
  
  const filteredFoods = useMemo(() => {
    if (view === 'daily') {
      return foods.filter(f => f && f.date === currentDateStr);
    } else {
      const monthPrefix = format(summaryMonth, 'yyyy-MM');
      return foods.filter(f => f && f.date.startsWith(monthPrefix));
    }
  }, [foods, currentDateStr, summaryMonth, view]);

  const totals = useMemo(() => {
    return filteredFoods.reduce((acc, f) => {
      acc.calories += (Number(f.calories) || 0);
      acc.sugar += (Number(f.sugar) || 0);
      acc.protein += (Number(f.protein) || 0);
      acc.carbs += (Number(f.carbs) || 0);
      acc.fat += (Number(f.fat) || 0);
      return acc;
    }, { calories: 0, sugar: 0, protein: 0, carbs: 0, fat: 0 });
  }, [filteredFoods]);

  const progressPercent = useMemo(() => {
    const target = goal.calories || DEFAULT_GOAL.calories;
    return Math.min((totals.calories / target) * 100, 100);
  }, [totals.calories, goal.calories]);

  // Aggregate monthly calories for trend Rechart
  const dailyTrendData = useMemo(() => {
    try {
      if (!isValid(summaryMonth)) return [];
      const days = eachDayOfInterval({
        start: startOfMonth(summaryMonth),
        end: endOfMonth(summaryMonth)
      });
      
      return days.map(day => {
        const dateStr = format(day, 'yyyy-MM-dd');
        const dayFoods = foods.filter(f => f.date === dateStr);
        const dailyCalories = dayFoods.reduce((sum, f) => sum + f.calories, 0);
        
        return {
          date: format(day, 'dd'),
          calories: dailyCalories
        };
      });
    } catch (e) {
      console.error("Trend calculation error", e);
      return [];
    }
  }, [foods, summaryMonth]);

  // Create Initials for elegant Avatar badge
  const userInitials = useMemo(() => {
    const parts = profileName.trim().split(/\s+/);
    if (!parts.length || !parts[0]) return 'G';
    if (parts.length > 1) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0][0].toUpperCase();
  }, [profileName]);

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans pb-24">
      {/* Aesthetic Top Navigation Header */}
      <header className="bg-white border-b border-slate-100 sticky top-0 z-10 px-4 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-orange-500 p-2 rounded-xl text-white shadow-md shadow-orange-100">
              <Flame size={20} />
            </div>
            <h1 className="text-xl font-bold tracking-tight">Calorie Tracker</h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-50 text-orange-600 rounded-full border border-orange-100/50">
              <Sparkles size={12} className="animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Static Offline Active</span>
            </div>
            
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center justify-center w-9 h-9 bg-slate-900 text-white rounded-full hover:bg-orange-600 transition-colors shadow-sm font-bold text-sm tracking-tight"
              title="Edit Profile & Goals"
            >
              {userInitials}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-4 space-y-6">
        {/* Date Selector Banner */}
        <div className="flex items-center justify-between bg-white p-4 rounded-3xl border border-slate-200 shadow-sm">
          <button 
            onClick={() => {
              const d = parseISO(currentDateStr);
              if (isValid(d)) setCurrentDateStr(format(subDays(d, 1), 'yyyy-MM-dd'));
            }}
            className="p-2 hover:bg-slate-50 rounded-full transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <div className="text-center">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              {currentDateStr === format(new Date(), 'yyyy-MM-dd') ? 'Today' : safeFormat(currentDateStr, 'EEEE')}
            </p>
            <p className="text-lg font-bold text-slate-900">{safeFormat(currentDateStr, 'MMMM dd, yyyy')}</p>
          </div>
          <button 
            onClick={() => {
              const d = parseISO(currentDateStr);
              if (isValid(d)) setCurrentDateStr(format(addDays(d, 1), 'yyyy-MM-dd'));
            }}
            className="p-2 hover:bg-slate-50 rounded-full transition-colors"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        {view === 'daily' ? (
          <>
            {/* Calorie Progress Display Widget */}
            <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/10 rounded-full -mr-32 -mt-32 blur-3xl" />
              <div className="relative z-10">
                <div className="flex justify-between items-start mb-8">
                  <div>
                    <p className="text-slate-400 text-sm font-medium mb-1">Calories Remaining</p>
                    <h2 className="text-4xl font-bold">
                      {Math.max((goal.calories || DEFAULT_GOAL.calories) - totals.calories, 0).toLocaleString()}
                    </h2>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/10">
                    <Flame className="text-orange-400" size={24} />
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${progressPercent}%` }}
                      className="h-full bg-orange-500 rounded-full"
                    />
                  </div>
                  <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-slate-400">
                    <span>{totals.calories.toLocaleString()} Eaten</span>
                    <span>{(goal.calories || DEFAULT_GOAL.calories).toLocaleString()} Goal</span>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 mt-8 border-t border-white/5 pt-6">
                  <div className="text-center">
                    <p className="text-[10px] text-slate-400 uppercase tracking-widest mb-1">Protein</p>
                    <p className="font-bold text-xs">{totals.protein}g / {goal.protein}g</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] text-slate-400 uppercase tracking-widest mb-1">Sugar</p>
                    <p className="font-bold text-xs">{totals.sugar}g</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] text-slate-400 uppercase tracking-widest mb-1">Carbs</p>
                    <p className="font-bold text-xs">{totals.carbs}g / {goal.carbs}g</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] text-slate-400 uppercase tracking-widest mb-1">Fat</p>
                    <p className="font-bold text-xs">{totals.fat}g / {goal.fat}g</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Food entries and logging panel */}
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Logged Foods</h3>
                <button 
                  onClick={() => setIsAddModalOpen(true)}
                  className="text-xs font-semibold text-orange-600 hover:text-orange-700 bg-orange-50 px-3 py-1.5 rounded-full transition-colors"
                >
                  + Add Food
                </button>
              </div>
              
              <div className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {filteredFoods.length > 0 ? (
                    filteredFoods.map(f => (
                      <motion.div 
                        key={f.id}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="bg-white p-4 rounded-3xl border border-slate-200 flex items-center gap-4 group hover:border-orange-200 transition-all shadow-sm"
                      >
                        <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-600 border border-slate-100">
                          {MEAL_ICONS[f.mealType as MealType] || <Utensils size={20} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-slate-900 truncate">{f.name}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{f.mealType} • {f.protein}P {f.carbs}C {f.fat}F {f.sugar ? `• ${f.sugar}S` : ''}</p>
                        </div>
                        <div className="text-right flex items-center gap-3">
                          <p className="font-bold text-lg text-slate-900">{f.calories} kcal</p>
                          <button 
                            onClick={() => handleDeleteFood(f.id)}
                            className="p-2 text-slate-300 hover:text-rose-500 transition-all rounded-full hover:bg-rose-50"
                            title="Remove log"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </motion.div>
                    ))
                  ) : (
                    <div className="text-center py-16 bg-white rounded-[2rem] border border-dashed border-slate-200 shadow-sm text-slate-400">
                      <Apple size={36} className="mx-auto mb-3 text-slate-300 animate-bounce" />
                      <p className="text-sm italic font-medium">No foods logged for this date.</p>
                      <button 
                        onClick={() => setIsAddModalOpen(true)}
                        className="mt-3 text-xs font-bold text-orange-500 hover:underline"
                      >
                        Log your first meal
                      </button>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-6">
            {/* Stats Month Picker */}
            <div className="flex items-center justify-between bg-white p-4 rounded-3xl border border-slate-200 shadow-sm">
              <button 
                onClick={() => {
                  if (isValid(summaryMonth)) setSummaryMonthStr(format(subMonths(summaryMonth, 1), 'yyyy-MM'));
                }}
                className="p-2 hover:bg-slate-50 rounded-full transition-colors"
              >
                <ChevronLeft size={20} />
              </button>
              <div className="text-center">
                <p className="text-lg font-bold text-slate-900">{isValid(summaryMonth) ? format(summaryMonth, 'MMMM yyyy') : 'Invalid Date'}</p>
              </div>
              <button 
                onClick={() => {
                  if (isValid(summaryMonth)) setSummaryMonthStr(format(addMonths(summaryMonth, 1), 'yyyy-MM'));
                }}
                className="p-2 hover:bg-slate-50 rounded-full transition-colors"
              >
                <ChevronRight size={20} />
              </button>
            </div>

            {/* Daily Trend Recharts Chart */}
            <section className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">Monthly Calorie Input</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyTrendData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <Tooltip 
                      cursor={{ fill: '#f8fafc' }}
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.05)' }}
                    />
                    <ReferenceLine y={goal.calories || DEFAULT_GOAL.calories} stroke="#f97316" strokeDasharray="3 3" />
                    <Bar dataKey="calories" fill="#f97316" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Modern Bottom Navigation Rail */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-slate-100 px-8 py-4 z-20 shadow-lg">
        <div className="max-w-2xl mx-auto flex items-center justify-around relative">
          <button 
            onClick={() => setView('daily')}
            className={cn(
              "flex flex-col items-center gap-1 transition-all",
              view === 'daily' ? "text-orange-500 scale-105 font-bold" : "text-slate-400 hover:text-slate-600"
            )}
          >
            <LayoutDashboard size={22} />
            <span className="text-[10px] font-bold uppercase tracking-wider">Dashboard</span>
          </button>

          {/* Floating action button */}
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="absolute -top-12 bg-orange-500 text-white w-14 h-14 rounded-full flex items-center justify-center shadow-lg shadow-orange-200 hover:scale-105 hover:bg-orange-600 transition-all border-4 border-white active:scale-95"
            title="Log New Item"
          >
            <Plus size={28} />
          </button>

          <button 
            onClick={() => setView('summary')}
            className={cn(
              "flex flex-col items-center gap-1 transition-all",
              view === 'summary' ? "text-orange-500 scale-105 font-bold" : "text-slate-400 hover:text-slate-600"
            )}
          >
            <BarChart3 size={22} />
            <span className="text-[10px] font-bold uppercase tracking-wider">Statistics</span>
          </button>
        </div>
      </nav>

      {/* Log Food Dialog */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddModalOpen(false)}
              className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 50, opacity: 0 }}
              className="relative bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl border border-slate-100"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-slate-900">Add Log Entry</h2>
                <button onClick={() => setIsAddModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleAddFood} className="space-y-4">
                <div className="space-y-3">
                  <div className="relative">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-1.5 block">Food / Meal Name</label>
                    <input 
                      type="text" 
                      value={foodName}
                      onChange={(e) => setFoodName(e.target.value)}
                      placeholder="e.g. Avocado Toast"
                      className="w-full bg-slate-50 border border-slate-200/60 rounded-2xl py-3.5 px-4 font-semibold text-slate-850 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                      required
                    />
                    
                    {/* Auto-suggestions compiled from past log items */}
                    {foodSuggestions.length > 0 && (
                      <motion.div 
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="absolute z-30 left-0 right-0 mt-1.5 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden"
                      >
                        <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest p-2 bg-slate-50 border-b border-slate-100">Quick re-log suggests</p>
                        {foodSuggestions.map((f, i) => (
                          <button
                            key={f.id || i}
                            type="button"
                            onClick={() => selectSuggestion(f)}
                            className="w-full text-left p-3 hover:bg-orange-50 flex items-center justify-between transition-colors border-b border-slate-50 last:border-none"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="font-bold text-xs text-slate-800 truncate">{f.name}</p>
                              <p className="text-[9px] text-slate-400">{f.mealType} • {f.protein}P {f.carbs}C {f.fat}F</p>
                            </div>
                            <div className="text-right ml-4">
                              <p className="font-bold text-xs text-orange-600">{f.calories} kcal</p>
                            </div>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-1.5 block">Calories (kcal)</label>
                      <input 
                        type="number" 
                        value={calories}
                        onChange={(e) => setCalories(e.target.value)}
                        placeholder="0"
                        className="w-full bg-slate-50 border border-slate-200/60 rounded-2xl py-3.5 px-4 font-semibold text-slate-850 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-1.5 block">Meal Time</label>
                      <select 
                        value={mealType}
                        onChange={(e) => setMealType(e.target.value as MealType)}
                        className="w-full bg-slate-50 border border-slate-200/60 rounded-2xl py-3.5 px-4 font-semibold text-slate-850 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all appearance-none"
                      >
                        {MEAL_TYPES.map(m => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-1.5 block">Protein (g)</label>
                      <input 
                        type="number" 
                        value={protein}
                        onChange={(e) => setProtein(e.target.value)}
                        placeholder="0"
                        className="w-full bg-slate-50 border border-slate-200/60 rounded-2xl py-3.5 px-4 font-semibold text-slate-850 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-1.5 block">Sugar (g)</label>
                      <input 
                        type="number" 
                        value={sugar}
                        onChange={(e) => setSugar(e.target.value)}
                        placeholder="0"
                        className="w-full bg-slate-50 border border-slate-200/60 rounded-2xl py-3.5 px-4 font-semibold text-slate-850 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-1.5 block">Carbs (g)</label>
                      <input 
                        type="number" 
                        value={carbs}
                        onChange={(e) => setCarbs(e.target.value)}
                        placeholder="0"
                        className="w-full bg-slate-50 border border-slate-200/60 rounded-2xl py-3.5 px-4 font-semibold text-slate-850 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-1.5 block">Fat (g)</label>
                      <input 
                        type="number" 
                        value={fat}
                        onChange={(e) => setFat(e.target.value)}
                        placeholder="0"
                        className="w-full bg-slate-50 border border-slate-200/60 rounded-2xl py-3.5 px-4 font-semibold text-slate-850 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                      />
                    </div>
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full bg-orange-500 text-white font-bold py-4 rounded-2xl shadow-md hover:bg-orange-600 transition-all active:scale-[0.98] mt-2 text-sm"
                >
                  Log Meal
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Settings / Local Profile Dialog */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettingsOpen(false)}
              className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl border border-slate-100"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold">Edit Profile & Goals</h2>
                <button onClick={() => setIsSettingsOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-4">
                <div className="space-y-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-1.5 block">Profile Username</label>
                    <input 
                      type="text" 
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="e.g. Guest User"
                      className="w-full bg-slate-50 border border-slate-200/60 rounded-2xl py-3 px-4 font-semibold text-slate-850 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-1.5 block">Daily Calorie Goal (kcal)</label>
                    <input 
                      type="number" 
                      value={editCalories}
                      onChange={(e) => setEditCalories(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200/60 rounded-2xl py-3 px-4 font-semibold text-slate-850 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-1.5 block">Protein (g)</label>
                      <input 
                        type="number" 
                        value={editProtein}
                        onChange={(e) => setEditProtein(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200/60 rounded-2xl py-3 px-4 font-semibold text-slate-850 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-1.5 block">Carbs (g)</label>
                      <input 
                        type="number" 
                        value={editCarbs}
                        onChange={(e) => setEditCarbs(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200/60 rounded-2xl py-3 px-4 font-semibold text-slate-850 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-1.5 block">Fat (g)</label>
                      <input 
                        type="number" 
                        value={editFat}
                        onChange={(e) => setEditFat(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200/60 rounded-2xl py-3 px-4 font-semibold text-slate-850 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
                  <button 
                    type="submit"
                    className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3.5 rounded-2xl transition-all shadow-md text-xs uppercase tracking-wider"
                  >
                    Save Changes
                  </button>

                  <button 
                    type="button" 
                    onClick={handleClearAllData}
                    className="w-full py-3 bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold rounded-2xl transition-all text-xs"
                  >
                    Clear All History & Data
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Notifications Toast */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            className={cn(
              "fixed bottom-24 left-4 right-4 p-4 rounded-2xl shadow-lg flex items-center gap-3 z-50 max-w-sm mx-auto border",
              notification.type === 'success' ? "bg-white border-emerald-100 text-slate-900" : "bg-white border-rose-100 text-slate-900"
            )}
          >
            {notification.type === 'success' ? (
              <div className="text-emerald-500 bg-emerald-50 p-1.5 rounded-lg"><CheckCircle2 size={16} /></div>
            ) : (
              <div className="text-rose-500 bg-rose-50 p-1.5 rounded-lg"><AlertCircle size={16} /></div>
            )}
            <span className="font-bold text-xs">{notification.msg}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
