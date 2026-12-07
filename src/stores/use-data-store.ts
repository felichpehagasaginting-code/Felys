"use client";

import { create } from "zustand";
import { Course, Task, SubTask, PriorityLevel, TaskStatus, DDayEvent } from "@/types/academic";
import {
  Category,
  Transaction,
  MonthlyBudgetSummary,
  Budget,
  RecurringBill,
  FriendDebt,
  DailyAllowanceSummary,
  SavingsGoal,
  FinancialAccount,
  AccountProvider,
} from "@/types/finance";
import { AIInsight } from "@/types/ai";
import { UserProfile } from "@/types/user";
import { UrgencyService } from "@/server/services/urgency.service";
import { BudgetService } from "@/server/services/budget.service";
import { InsightService } from "@/server/services/insight.service";
import { FirestoreService, ALL_DEFAULT_CATEGORIES } from "@/lib/firebase/firestore-service";
import { GoogleCalendarClient } from "@/lib/google-calendar-client";
import { auth } from "@/lib/firebase/client";
import { useAuthStore } from "./use-auth-store";
import {
  enqueueOfflineMutation,
  flushOfflineQueue,
  isLikelyNetworkError,
} from "@/lib/offline-sync-queue";

import {
  getCurrentUserId,
  getAuthToken,
  loadLocal,
  saveLocal,
} from "@/stores/slices/store-helpers";

export interface SyncErrorState {
  context: string;
  message: string;
  at: number;
}

/**
 * Sinkronisasi Firestore yang gagal tidak boleh hilang diam-diam di console.
 * Semua catch block write memanggil ini supaya UI bisa menampilkan banner
 * "perubahan belum tersimpan".
 */
function failSync(context: string, err: unknown): void {
  const message = err instanceof Error ? err.message : String(err ?? "Unknown error");
  console.warn(`[Felys sync] ${context}:`, err);
  // useDataStore sudah terinisialisasi saat action manapun dipanggil.
  useDataStore.setState({ syncError: { context, message, at: Date.now() } });
}

interface DataState {
  // Real Firestore Data
  courses: Course[];
  tasks: Task[];
  ddayEvent: DDayEvent;
  accounts: FinancialAccount[];
  categories: Category[];
  transactions: Transaction[];
  budgetLimits: { categoryId: string; monthlyLimit: number }[];
  recurringBills: RecurringBill[];
  debts: FriendDebt[];
  savingsGoals: SavingsGoal[];
  emergencyFund: number;
  scratchpadText: string;
  insights: AIInsight[];
  isLoaded: boolean;
  isFirestoreReady: boolean;
  isFirestoreSyncing: boolean;
  /** Error sinkronisasi terakhir yang perlu ditampilkan ke user (null = bersih). */
  syncError: SyncErrorState | null;
  clearSyncError: () => void;
  /** P3: wizard onboarding selesai (device-level + Firestore). */
  hasOnboarded: boolean;
  completeOnboarding: (name?: string) => Promise<void>;
  updateScratchpadText: (text: string) => Promise<void>;

  // Real-time Firestore sync & cleanup
  initFirestoreSync: (userId: string) => () => void;
  resetDataStore: () => void;

  // Academic Actions
  addCourse: (course: Omit<Course, "id">) => Promise<void>;
  updateCourse: (id: string, updates: Partial<Course>) => Promise<void>;
  deleteCourse: (id: string) => Promise<void>;

  addTask: (task: Omit<Task, "id" | "urgencyScore" | "createdAt" | "updatedAt">) => Promise<void>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleTaskStatus: (id: string) => Promise<void>;
  toggleSubtask: (taskId: string, subtaskId: string) => Promise<void>;
  addSubtask: (taskId: string, title: string) => Promise<void>;
  deleteSubtask: (taskId: string, subtaskId: string) => Promise<void>;

  updateDDayEvent: (dday: { title: string; targetDate: string }) => Promise<void>;

  // Multi-Account & Wallet Actions
  addAccount: (account: Omit<FinancialAccount, "id" | "createdAt" | "updatedAt">) => Promise<void>;
  updateAccount: (id: string, updates: Partial<FinancialAccount>) => Promise<void>;
  adjustAccountBalance: (id: string, newBalance: number) => Promise<void>;
  transferBetweenAccounts: (fromId: string, toId: string, amount: number, note?: string) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  getTotalNetWorth: () => number;

  // Finance Actions
  addCategory: (category: Omit<Category, "id">) => Promise<void>;
  addTransaction: (transaction: Omit<Transaction, "id" | "createdAt">) => Promise<void>;
  updateTransaction: (id: string, updates: Partial<Pick<Transaction, "amount" | "categoryId" | "categoryName" | "categoryIcon" | "categoryColor" | "note" | "date">>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  setBudgetLimit: (categoryId: string, monthlyLimit: number) => Promise<void>;
  deleteBudgetLimit: (categoryId: string) => Promise<void>;
  getMonthlyBudgetSummary: (month?: number, year?: number) => MonthlyBudgetSummary;
  getDailyAllowanceSummary: () => DailyAllowanceSummary;
  addRecurringBill: (bill: Omit<RecurringBill, "id" | "createdAt">) => Promise<void>;
  deleteRecurringBill: (id: string) => Promise<void>;
  payRecurringBill: (id: string) => Promise<void>;

  // Split Bill & Debts Actions
  addDebt: (debt: Omit<FriendDebt, "id" | "createdAt" | "isSettled">) => Promise<void>;
  settleDebt: (id: string) => Promise<void>;
  deleteDebt: (id: string) => Promise<void>;

  // Savings Goals & Emergency Fund Actions
  addSavingsGoal: (goal: Omit<SavingsGoal, "id" | "currentAmount" | "isCompleted" | "createdAt">) => Promise<void>;
  depositToSavingsGoal: (id: string, amount: number) => Promise<void>;
  deleteSavingsGoal: (id: string) => Promise<void>;
  depositEmergencyFund: (amount: number, note?: string) => Promise<void>;
  withdrawEmergencyFund: (amount: number, note?: string) => Promise<void>;
  rolloverSurplus: (amount: number) => Promise<void>;

  // AI Actions
  dismissInsight: (id: string) => void;
  refreshInsights: () => void;
}

export const useDataStore = create<DataState>((set, get) => ({
  courses: loadLocal<Course[]>("felys_courses", []),
  tasks: loadLocal<Task[]>("felys_tasks", []),
  ddayEvent: (() => {
    const fromJson = loadLocal<DDayEvent | null>("felys_dday", null);
    if (fromJson && (fromJson.targetDate || fromJson.title)) {
      return fromJson;
    }
    if (typeof window !== "undefined") {
      const fallbackTitle = localStorage.getItem("felys_dday_title");
      const fallbackDate = localStorage.getItem("felys_dday_date");
      if (fallbackDate || fallbackTitle) {
        return {
          title: fallbackTitle || "Target Ujian / Sidang",
          targetDate: fallbackDate || "",
        };
      }
    }
    return {
      title: "Target Ujian / Sidang",
      targetDate: "",
    };
  })(),
  accounts: loadLocal<FinancialAccount[]>("felys_accounts", []),
  categories: loadLocal<Category[]>("felys_categories", []),
  transactions: loadLocal<Transaction[]>("felys_transactions", []),
  budgetLimits: loadLocal<{ categoryId: string; monthlyLimit: number }[]>("felys_budgets", []),
  recurringBills: loadLocal<RecurringBill[]>("felys_bills", []),
  debts: loadLocal<FriendDebt[]>("felys_debts", []),
  savingsGoals: loadLocal<SavingsGoal[]>("felys_savings", []),
  emergencyFund: loadLocal<number>("felys_emergency_fund", 0),
  scratchpadText: loadLocal<string>("felys_scratchpad_content", ""),
  insights: [],
  isLoaded: false,
  isFirestoreReady: false,
  isFirestoreSyncing: false,
  syncError: null,
  hasOnboarded: loadLocal<boolean>("felys_onboarded", false),

  clearSyncError: () => set({ syncError: null }),

  completeOnboarding: async (name) => {
    set({ hasOnboarded: true });
    saveLocal("felys_onboarded", true);
    const userId = getCurrentUserId();
    if (userId) {
      try {
        await FirestoreService.syncUserProfile(userId, {
          ...(name?.trim() ? { name: name.trim() } : {}),
          hasOnboarded: true,
        } as Partial<UserProfile>);
      } catch (err) {
        console.warn("completeOnboarding sync warning:", err);
      }
    }
  },

  updateScratchpadText: async (text: string) => {
    set({ scratchpadText: text });
    if (typeof window !== "undefined") {
      localStorage.setItem("felys_scratchpad_content", text);
    }
    const userId = getCurrentUserId();
    if (userId) {
      try {
        await FirestoreService.saveScratchpadText(userId, text);
      } catch (err) {
        failSync("saveScratchpadText", err);
      }
    }
  },

  resetDataStore: () => {
    // 1. Bersihkan seluruh state memori
    set({
      courses: [],
      tasks: [],
      accounts: [],
      categories: [],
      transactions: [],
      budgetLimits: [],
      recurringBills: [],
      debts: [],
      savingsGoals: [],
      emergencyFund: 0,
      scratchpadText: "",
      insights: [],
      isLoaded: true,
      isFirestoreReady: true,
      isFirestoreSyncing: false,
      hasOnboarded: false,
      ddayEvent: { title: "Target Ujian / Sidang", targetDate: "" },
    });

    // 2. Bersihkan seluruh data personal pengguna dari localStorage browser
    if (typeof window !== "undefined") {
      try {
        const keysToRemove = [
          "felys_accounts",
          "felys_courses",
          "felys_tasks",
          "felys_categories",
          "felys_transactions",
          "felys_budgets",
          "felys_bills",
          "felys_debts",
          "felys_savings",
          "felys_emergency_fund",
          "felys_dday",
          "felys_dday_title",
          "felys_dday_date",
          "felys_onboarded",
          "felys_display_name",
          "felys_scratchpad_content",
        ];
        keysToRemove.forEach((key) => localStorage.removeItem(key));
      } catch (err) {
        console.warn("Storage cleanup warning:", err);
      }
    }
  },

  // Real-time Firestore synchronizer
  initFirestoreSync: (userId: string) => {
    // 0. Tandai sinkronisasi awal sedang berlangsung & barrier aktif
    set({ isFirestoreSyncing: true, isFirestoreReady: false, isLoaded: false });

    const REQUIRED_CHANNELS = 10;
    const syncedChannels = new Set<string>();

    const markChannelReady = (channel: string) => {
      syncedChannels.add(channel);
      if (syncedChannels.size >= REQUIRED_CHANNELS && !get().isFirestoreReady) {
        set({ isFirestoreReady: true, isFirestoreSyncing: false, isLoaded: true });
      }
    };

    // Safety timeout: jika dalam 3.5 detik belum semua snapshot tiba (misal offline/koneksi lambat),
    // lepaskan barrier agar user tetap bisa berinteraksi dengan data lokal/cache tanpa stuck.
    const safetyTimer = setTimeout(() => {
      if (!get().isFirestoreReady) {
        set({ isFirestoreReady: true, isFirestoreSyncing: false, isLoaded: true });
      }
    }, 3500);

    // 1. Ensure categories are seeded in Firestore if brand new user
    FirestoreService.seedDefaultCategoriesIfEmpty(userId);

    // 1b. Flush antrean mutasi offline (jika ada) & dengarkan event online
    void flushOfflineQueue(getAuthToken);
    const onOnlineFlush = () => {
      void flushOfflineQueue(getAuthToken);
    };
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("online", onOnlineFlush);
    }

    // 2. Read directly from localStorage to ensure any offline/cached accounts (e.g. Superbank) are immediately synced
    const localAccounts = loadLocal<FinancialAccount[]>("felys_accounts", []);
    const localCourses = loadLocal<Course[]>("felys_courses", []);
    const localTasks = loadLocal<Task[]>("felys_tasks", []);
    const localTransactions = loadLocal<Transaction[]>("felys_transactions", []);
    const localDDay = (() => {
      const fromJson = loadLocal<DDayEvent | null>("felys_dday", null);
      if (fromJson && fromJson.targetDate?.trim()) return fromJson;
      if (typeof window !== "undefined") {
        const fallbackDate = localStorage.getItem("felys_dday_date");
        const fallbackTitle = localStorage.getItem("felys_dday_title");
        if (fallbackDate?.trim()) {
          return {
            title: fallbackTitle || "Target Ujian / Sidang",
            targetDate: fallbackDate.trim(),
          };
        }
      }
      return undefined;
    })();
    const localEmergency = loadLocal<number>("felys_emergency_fund", 0);

    FirestoreService.syncLocalDataToFirestore(userId, {
      accounts: localAccounts,
      courses: localCourses,
      tasks: loadLocal<Task[]>("felys_tasks", []),
      transactions: localTransactions,
      savingsGoals: loadLocal<SavingsGoal[]>("felys_savings", []),
      recurringBills: loadLocal<RecurringBill[]>("felys_bills", []),
      debts: loadLocal<FriendDebt[]>("felys_debts", []),
      ddayEvent: localDDay,
      emergencyFund: localEmergency,
    });

    // 3. Subscribe to user profile (D-Day event, emergency fund)
    const unsubProfile = FirestoreService.subscribeUserProfile(userId, (data) => {
      if (data.ddayEvent) {
        set({ ddayEvent: data.ddayEvent });
        saveLocal("felys_dday", data.ddayEvent);
        if (typeof window !== "undefined") {
          localStorage.setItem("felys_dday_title", data.ddayEvent.title);
          localStorage.setItem("felys_dday_date", data.ddayEvent.targetDate);
        }
      }
      if (typeof data.emergencyFund === "number") {
        set({ emergencyFund: data.emergencyFund });
        saveLocal("felys_emergency_fund", data.emergencyFund);
      }
      if (typeof data.scratchpadText === "string") {
        set({ scratchpadText: data.scratchpadText });
        if (typeof window !== "undefined") {
          localStorage.setItem("felys_scratchpad_content", data.scratchpadText);
        }
      }
      if (typeof data.hasOnboarded === "boolean") {
        set({ hasOnboarded: data.hasOnboarded });
        saveLocal("felys_onboarded", data.hasOnboarded);
      }
      markChannelReady("profile");
    });

    // 4. Subscribe to real-time collections
    const unsubCourses = FirestoreService.subscribeCourses(userId, (courses) => {
      if (courses && courses.length > 0) {
        const cachedCourses = loadLocal<Course[]>("felys_courses", []);
        const mergedCourses = courses.map((remoteCourse) => {
          // Jika di remote belum ada jadwal tapi di cache lokal sudah ada jadwal, pertahankan dan sync ke Firestore
          if (!remoteCourse.schedules || remoteCourse.schedules.length === 0) {
            const localMatch = cachedCourses.find((lc) => lc.id === remoteCourse.id);
            if (localMatch?.schedules && localMatch.schedules.length > 0) {
              FirestoreService.updateCourse(userId, remoteCourse.id, {
                ...remoteCourse,
                schedules: localMatch.schedules,
              }).catch(() => {});
              return { ...remoteCourse, schedules: localMatch.schedules };
            }
          }
          return remoteCourse;
        });
        set({ courses: mergedCourses });
        saveLocal("felys_courses", mergedCourses);
      } else {
        const cached = loadLocal<Course[]>("felys_courses", []);
        if (cached && cached.length > 0) {
          FirestoreService.syncLocalDataToFirestore(userId, { courses: cached });
          set({ courses: cached });
        } else {
          set({ courses: [] });
          saveLocal("felys_courses", []);
        }
      }
      get().refreshInsights();
      markChannelReady("courses");
    });

    const unsubTasks = FirestoreService.subscribeTasks(userId, (tasks) => {
      set({ tasks });
      saveLocal("felys_tasks", tasks);
      get().refreshInsights();
      markChannelReady("tasks");
    });

    const unsubAccounts = FirestoreService.subscribeAccounts(userId, (accounts) => {
      if (accounts && accounts.length > 0) {
        set({ accounts });
        saveLocal("felys_accounts", accounts);
      } else {
        const cached = loadLocal<FinancialAccount[]>("felys_accounts", []);
        if (cached && cached.length > 0) {
          FirestoreService.syncLocalDataToFirestore(userId, { accounts: cached });
          set({ accounts: cached });
        } else {
          set({ accounts: [] });
          saveLocal("felys_accounts", []);
        }
      }
      markChannelReady("accounts");
    });

    const unsubCategories = FirestoreService.subscribeCategories(userId, (categories) => {
      set({ categories });
      saveLocal("felys_categories", categories);
      get().refreshInsights();
      markChannelReady("categories");
    });

    const unsubTransactions = FirestoreService.subscribeTransactions(userId, (transactions) => {
      set({ transactions });
      saveLocal("felys_transactions", transactions);
      get().refreshInsights();
      markChannelReady("transactions");
    });

    const unsubBudgets = FirestoreService.subscribeBudgets(userId, (budgetLimits) => {
      set({ budgetLimits });
      saveLocal("felys_budgets", budgetLimits);
      get().refreshInsights();
      markChannelReady("budgets");
    });

    const unsubSavings = FirestoreService.subscribeSavingsGoals(userId, (savingsGoals) => {
      set({ savingsGoals });
      saveLocal("felys_savings", savingsGoals);
      markChannelReady("savings");
    });

    const unsubBills = FirestoreService.subscribeRecurringBills(userId, (recurringBills) => {
      set({ recurringBills });
      saveLocal("felys_bills", recurringBills);
      markChannelReady("bills");
    });

    const unsubDebts = FirestoreService.subscribeDebts(userId, (debts) => {
      set({ debts });
      saveLocal("felys_debts", debts);
      markChannelReady("debts");
    });

    return () => {
      clearTimeout(safetyTimer);
      unsubProfile();
      unsubCourses();
      unsubTasks();
      unsubAccounts();
      if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
        window.removeEventListener("online", onOnlineFlush);
      }
      unsubCategories();
      unsubTransactions();
      unsubBudgets();
      unsubSavings();
      unsubBills();
      unsubDebts();
    };
  },

  // Academic Actions
  addCourse: async (courseData) => {
    const userId = getCurrentUserId();
    const courseId = `course_${Date.now()}`;
    const newCourse: Course = {
      ...courseData,
      id: courseId,
      createdAt: new Date().toISOString(),
    };

    const nextCourses = [...get().courses, newCourse];
    set({ courses: nextCourses });
    saveLocal("felys_courses", nextCourses);

    if (userId) {
      try {
        await FirestoreService.addCourse(userId, courseData, courseId);
      } catch (err: any) {
        failSync("addCourse", err);
      }
    }
  },

  updateCourse: async (id, updates) => {
    const userId = getCurrentUserId();
    const targetCourse = get().courses.find((c) => c.id === id);
    const updatedCourse = targetCourse ? { ...targetCourse, ...updates } : updates;
    const nextCourses = get().courses.map((c) => (c.id === id ? { ...c, ...updates } : c));
    set({ courses: nextCourses });
    saveLocal("felys_courses", nextCourses);

    // If name or color changed, also update all associated tasks in state & storage
    if (updates.name || updates.color) {
      const nextTasks = get().tasks.map((t) =>
        t.courseId === id
          ? {
              ...t,
              ...(updates.name ? { courseName: updates.name } : {}),
              ...(updates.color ? { courseColor: updates.color } : {}),
            }
          : t
      );
      set({ tasks: nextTasks });
      saveLocal("felys_tasks", nextTasks);
    }

    if (userId) {
      try {
        await FirestoreService.updateCourse(userId, id, updatedCourse);
        if (updates.name || updates.color) {
          const tasksToUpdate = get().tasks.filter((t) => t.courseId === id);
          for (const task of tasksToUpdate) {
            await FirestoreService.updateTask(userId, task.id, {
              ...(updates.name ? { courseName: updates.name } : {}),
              ...(updates.color ? { courseColor: updates.color } : {}),
            });
          }
        }
      } catch (err: any) {
        failSync("updateCourse", err);
      }
    }
  },

  deleteCourse: async (id) => {
    const userId = getCurrentUserId();
    const prevCourses = get().courses;
    const prevTasks = get().tasks;

    const nextCourses = prevCourses.filter((c) => c.id !== id);
    const nextTasks = prevTasks.filter((t) => t.courseId !== id);

    // Optimistic local update
    set({
      courses: nextCourses,
      tasks: nextTasks,
    });
    saveLocal("felys_courses", nextCourses);
    saveLocal("felys_tasks", nextTasks);

    if (userId) {
      try {
        await FirestoreService.deleteCourse(userId, id);
      } catch (err: any) {
        // Rollback state if server deletion fails
        set({
          courses: prevCourses,
          tasks: prevTasks,
        });
        saveLocal("felys_courses", prevCourses);
        saveLocal("felys_tasks", prevTasks);
        console.error("Firestore deleteCourse sync error:", err?.message || err);
        throw err;
      }
    }
  },

  addTask: async (taskData) => {
    const userId = getCurrentUserId();
    const course = get().courses.find((c) => c.id === taskData.courseId);
    const urgencyScore = UrgencyService.calculateScore({
      deadline: taskData.deadline,
      priority: taskData.priority,
      estimatedHours: taskData.estimatedHours,
    });

    const taskId = `task_${Date.now()}`;
    const newTask: Task = {
      ...taskData,
      id: taskId,
      courseName: course?.name,
      courseColor: course?.color,
      urgencyScore,
      completedSubtasksCount: 0,
      totalSubtasksCount: taskData.subtasks?.length || 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const nextTasks = [...get().tasks, newTask].sort((a, b) => b.urgencyScore - a.urgencyScore);
    set({ tasks: nextTasks });
    saveLocal("felys_tasks", nextTasks);

    get().refreshInsights();

    if (userId) {
      try {
        await FirestoreService.addTask(userId, newTask, taskId);
        GoogleCalendarClient.syncSingleTaskInBackground(userId, "push", newTask).catch(() => {});
      } catch (err: any) {
        failSync("addTask", err);
      }
    }
  },

  updateTask: async (id, updates) => {
    const userId = getCurrentUserId();
    let updatedTaskObj: Task | undefined;
    const updatedTasks = get().tasks.map((t) => {
      if (t.id === id) {
        const merged = { ...t, ...updates, updatedAt: new Date().toISOString() };
        if (updates.deadline || updates.priority || updates.estimatedHours) {
          merged.urgencyScore = UrgencyService.calculateScore({
            deadline: merged.deadline,
            priority: merged.priority,
            estimatedHours: merged.estimatedHours,
          });
        }
        updatedTaskObj = merged;
        return merged;
      }
      return t;
    });

    updatedTasks.sort((a, b) => b.urgencyScore - a.urgencyScore);
    set({ tasks: updatedTasks });
    saveLocal("felys_tasks", updatedTasks);
    get().refreshInsights();

    if (userId) {
      try {
        await FirestoreService.updateTask(userId, id, {
          ...updates,
          ...(updatedTaskObj?.urgencyScore !== undefined ? { urgencyScore: updatedTaskObj.urgencyScore } : {}),
          ...(updatedTaskObj?.updatedAt ? { updatedAt: updatedTaskObj.updatedAt } : {}),
        });
        if (updatedTaskObj) {
          GoogleCalendarClient.syncSingleTaskInBackground(userId, "push", updatedTaskObj).catch(() => {});
        }
      } catch (err: any) {
        failSync("updateTask", err);
      }
    }
  },

  deleteTask: async (id) => {
    const userId = getCurrentUserId();
    const taskToDelete = get().tasks.find((t) => t.id === id);
    const nextTasks = get().tasks.filter((t) => t.id !== id);
    set({ tasks: nextTasks });
    saveLocal("felys_tasks", nextTasks);
    get().refreshInsights();

    if (userId) {
      try {
        await FirestoreService.deleteTask(userId, id);
        if (taskToDelete) {
          GoogleCalendarClient.syncSingleTaskInBackground(userId, "delete", taskToDelete).catch(() => {});
        }
      } catch (err: any) {
        failSync("deleteTask", err);
      }
    }
  },

  toggleTaskStatus: async (id) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;

    const nextStatus: TaskStatus = task.status === "done" ? "todo" : "done";
    await get().updateTask(id, { status: nextStatus });
  },

  toggleSubtask: async (taskId, subtaskId) => {
    const task = get().tasks.find((t) => t.id === taskId);
    if (!task || !task.subtasks) return;

    const updatedSubtasks = task.subtasks.map((st) =>
      st.id === subtaskId ? { ...st, isDone: !st.isDone } : st
    );
    const completedCount = updatedSubtasks.filter((st) => st.isDone).length;
    const allDone = completedCount === updatedSubtasks.length && updatedSubtasks.length > 0;

    await get().updateTask(taskId, {
      subtasks: updatedSubtasks,
      completedSubtasksCount: completedCount,
      status: allDone ? "done" : task.status === "done" ? "in_progress" : task.status,
    });
  },

  addSubtask: async (taskId, title) => {
    const task = get().tasks.find((t) => t.id === taskId);
    if (!task) return;

    const currentSubtasks = task.subtasks || [];
    const newSubtask: SubTask = {
      id: `st_${Date.now()}`,
      taskId,
      title,
      isDone: false,
      order: currentSubtasks.length,
      createdAt: new Date().toISOString(),
    };

    const updatedSubtasks = [...currentSubtasks, newSubtask];
    await get().updateTask(taskId, {
      subtasks: updatedSubtasks,
      totalSubtasksCount: updatedSubtasks.length,
    });
  },

  deleteSubtask: async (taskId, subtaskId) => {
    const task = get().tasks.find((t) => t.id === taskId);
    if (!task || !task.subtasks) return;

    const updatedSubtasks = task.subtasks.filter((st) => st.id !== subtaskId);
    const completedCount = updatedSubtasks.filter((st) => st.isDone).length;
    await get().updateTask(taskId, {
      subtasks: updatedSubtasks,
      completedSubtasksCount: completedCount,
      totalSubtasksCount: updatedSubtasks.length,
    });
  },

  updateDDayEvent: async (dday) => {
    const userId = getCurrentUserId();
    const prevDDay = get().ddayEvent;
    const updated: DDayEvent = {
      ...dday,
      updatedAt: new Date().toISOString(),
    };

    // Optimistically update store & local storage
    set({ ddayEvent: updated });
    saveLocal("felys_dday", updated);

    if (typeof window !== "undefined") {
      localStorage.setItem("felys_dday_title", dday.title);
      localStorage.setItem("felys_dday_date", dday.targetDate);
    }

    if (userId) {
      try {
        await FirestoreService.updateDDayEvent(userId, updated);
      } catch (err: any) {
        // Rollback state if server update fails
        set({ ddayEvent: prevDDay });
        saveLocal("felys_dday", prevDDay);
        if (typeof window !== "undefined") {
          localStorage.setItem("felys_dday_title", prevDDay.title);
          localStorage.setItem("felys_dday_date", prevDDay.targetDate);
        }
        console.error("Firestore updateDDayEvent error:", err?.message || err);
        throw err;
      }
    }
  },

  // Multi-Account & Wallet Actions
  addAccount: async (accountData) => {
    const userId = getCurrentUserId();
    const accId = `acc_${Date.now()}`;
    const newAccount: FinancialAccount = {
      ...accountData,
      id: accId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const nextAccounts = [...get().accounts, newAccount];
    set({ accounts: nextAccounts });
    saveLocal("felys_accounts", nextAccounts);

    if (userId) {
      try {
        await FirestoreService.addAccount(userId, newAccount, accId);
      } catch (err) {
        failSync("addAccount", err);
      }
    }
  },

  updateAccount: async (id, updates) => {
    const userId = getCurrentUserId();
    const prevAccounts = get().accounts;
    const targetAcc = prevAccounts.find((a) => a.id === id);
    const nextAccounts = prevAccounts.map((a) =>
      a.id === id ? { ...a, ...updates, updatedAt: new Date().toISOString() } : a
    );
    set({ accounts: nextAccounts });
    saveLocal("felys_accounts", nextAccounts);

    if (userId) {
      try {
        await FirestoreService.updateAccount(userId, id, updates);
        // Jika saldo ikut diubah lewat Edit Rekening, commit juga lewat server API atomik
        // agar kebal terhadap WebChannel stall di iOS Safari/PWA.
        if (
          typeof updates.currentBalance === "number" &&
          targetAcc &&
          updates.currentBalance !== targetAcc.currentBalance
        ) {
          const token = await getAuthToken();
          const idempotencyKey = `upd_${id}_${Date.now()}`;
          const payload = {
            accountId: id,
            newBalance: updates.currentBalance,
            reason: "Pembaruan saldo dari edit rekening",
            idempotencyKey,
            accountSnapshot: {
              name: updates.name || targetAcc.name,
              provider: updates.provider || targetAcc.provider,
              color: updates.color || targetAcc.color,
              accountNumber: updates.accountNumber ?? targetAcc.accountNumber,
            },
          };
          const res = await fetch("/api/finance/accounts/adjust", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify(payload),
          });
          if (!res.ok) {
            const errBody = await res.json().catch(() => null);
            throw new Error(errBody?.error?.message || "Gagal menyinkronkan saldo ke server.");
          }
        }
      } catch (err) {
        if (isLikelyNetworkError(err) && typeof updates.currentBalance === "number" && targetAcc) {
          enqueueOfflineMutation({
            idempotencyKey: `upd_${id}_${Date.now()}`,
            endpoint: "/api/finance/accounts/adjust",
            method: "POST",
            payload: {
              accountId: id,
              newBalance: updates.currentBalance,
              reason: "Pembaruan saldo dari edit rekening (offline)",
              accountSnapshot: {
                name: updates.name || targetAcc.name,
                provider: updates.provider || targetAcc.provider,
                color: updates.color || targetAcc.color,
                accountNumber: updates.accountNumber ?? targetAcc.accountNumber,
              },
            },
            context: "updateAccount",
          });
          failSync("updateAccount", err);
          return;
        }
        set({ accounts: prevAccounts });
        saveLocal("felys_accounts", prevAccounts);
        failSync("updateAccount", err);
        throw err;
      }
    }
  },

  adjustAccountBalance: async (id, newBalance) => {
    const userId = getCurrentUserId();
    const prevAccounts = get().accounts;
    const targetAcc = prevAccounts.find((a) => a.id === id);
    const nextAccounts = prevAccounts.map((a) =>
      a.id === id ? { ...a, currentBalance: newBalance, updatedAt: new Date().toISOString() } : a
    );
    set({ accounts: nextAccounts });
    saveLocal("felys_accounts", nextAccounts);

    if (userId) {
      const idempotencyKey = `adj_${id}_${Date.now()}`;
      const payload = {
        accountId: id,
        newBalance,
        reason: "Rekonsiliasi saldo langsung",
        idempotencyKey,
        ...(targetAcc
          ? {
              accountSnapshot: {
                name: targetAcc.name,
                provider: targetAcc.provider,
                color: targetAcc.color,
                accountNumber: targetAcc.accountNumber,
              },
            }
          : {}),
      };

      try {
        const token = await getAuthToken();
        const res = await fetch("/api/finance/accounts/adjust", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const errBody = await res.json().catch(() => null);
          throw new Error(errBody?.error?.message || "Gagal menyinkronkan saldo ke server.");
        }
      } catch (err) {
        if (isLikelyNetworkError(err)) {
          enqueueOfflineMutation({
            idempotencyKey,
            endpoint: "/api/finance/accounts/adjust",
            method: "POST",
            payload,
            context: "adjustAccountBalance",
          });
          failSync("adjustAccountBalance", err);
          return;
        }
        set({ accounts: prevAccounts });
        saveLocal("felys_accounts", prevAccounts);
        failSync("adjustAccountBalance", err);
        throw err;
      }
    }
  },

  transferBetweenAccounts: async (fromId, toId, amount, note) => {
    const userId = getCurrentUserId();
    const prevAccounts = get().accounts;
    const fromAcc = prevAccounts.find((a) => a.id === fromId);
    const toAcc = prevAccounts.find((a) => a.id === toId);
    if (!fromAcc || !toAcc || amount <= 0) return;

    const newFromBal = Math.max(0, fromAcc.currentBalance - amount);
    const newToBal = toAcc.currentBalance + amount;

    const nextAccounts = prevAccounts.map((a) => {
      if (a.id === fromId) return { ...a, currentBalance: newFromBal, updatedAt: new Date().toISOString() };
      if (a.id === toId) return { ...a, currentBalance: newToBal, updatedAt: new Date().toISOString() };
      return a;
    });

    set({ accounts: nextAccounts });
    saveLocal("felys_accounts", nextAccounts);

    if (userId) {
      const idempotencyKey = `trf_${fromId}_${toId}_${Date.now()}`;
      const payload = { fromId, toId, amount, note: note || undefined };
      try {
        const token = await getAuthToken();
        const res = await fetch("/api/finance/accounts/transfer", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const errBody = await res.json().catch(() => null);
          throw new Error(errBody?.error?.message || "Gagal memindahkan saldo di server.");
        }
      } catch (err) {
        if (isLikelyNetworkError(err)) {
          enqueueOfflineMutation({
            idempotencyKey,
            endpoint: "/api/finance/accounts/transfer",
            method: "POST",
            payload,
            context: "transferBetweenAccounts",
          });
          failSync("transferBetweenAccounts", err);
          return;
        }
        set({ accounts: prevAccounts });
        saveLocal("felys_accounts", prevAccounts);
        failSync("transferBetweenAccounts", err);
        throw err;
      }
    }
  },

  deleteAccount: async (id) => {
    const userId = getCurrentUserId();
    const nextAccounts = get().accounts.filter((a) => a.id !== id);
    set({ accounts: nextAccounts });
    saveLocal("felys_accounts", nextAccounts);

    if (userId) {
      try {
        await FirestoreService.deleteAccount(userId, id);
      } catch (err) {
        failSync("deleteAccount", err);
      }
    }
  },

  getTotalNetWorth: () => {
    const accountsTotal = get().accounts.reduce((sum, a) => sum + (Number(a.currentBalance) || 0), 0);
    return accountsTotal + (Number(get().emergencyFund) || 0);
  },

  // Finance Actions
  addCategory: async (categoryData) => {
    const userId = getCurrentUserId();
    const catId = `cat_${Date.now()}`;
    const newCat: Category = {
      ...categoryData,
      id: catId,
    };

    const nextCategories = [...get().categories, newCat];
    set({ categories: nextCategories });
    saveLocal("felys_categories", nextCategories);

    if (userId) {
      try {
        await FirestoreService.addCategory(userId, categoryData, catId);
      } catch (err: any) {
        failSync("addCategory", err);
      }
    }
  },

  addTransaction: async (trxData) => {
    const userId = getCurrentUserId();
    const optimisticId = `trx_${Date.now()}`;
    const newTrx: Transaction = {
      ...trxData,
      id: optimisticId,
      createdAt: new Date().toISOString(),
    };

    // Optimistic local update (cache). Server tetap sumber kebenaran.
    if (trxData.accountId) {
      const targetAcc = get().accounts.find((a) => a.id === trxData.accountId);
      if (targetAcc) {
        const delta = trxData.type === "income" ? trxData.amount : -trxData.amount;
        const newBal = Math.max(0, targetAcc.currentBalance + delta);
        const nextAccounts = get().accounts.map((a) => (a.id === trxData.accountId ? { ...a, currentBalance: newBal } : a));
        set({ accounts: nextAccounts });
        saveLocal("felys_accounts", nextAccounts);
      }
    }

    const nextTransactions = [newTrx, ...get().transactions];
    set({ transactions: nextTransactions });
    saveLocal("felys_transactions", nextTransactions);

    get().refreshInsights();

    if (!userId) return;

    // WAJIB lewat API atomik: transaksi + budget + saldo akun + ledger_entries
    // harus berubah bersama. Menulis langsung ke koleksi transactions membuat
    // saldo & ledger tidak sinkron.
    try {
      const token = await getAuthToken();
      const res = await fetch("/api/finance/transactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(trxData),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.error?.message || "Gagal menyimpan transaksi ke server.");
      }

      const saved = json.data as Transaction;
      const reconciled = get().transactions.map((t) =>
        t.id === optimisticId ? { ...newTrx, ...saved, id: saved.id } : t
      );
      set({ transactions: reconciled });
      saveLocal("felys_transactions", reconciled);
    } catch (err) {
      // Data tetap tampil lokal (offline-first), tapi user diberi tahu bahwa
      // perubahan belum tersimpan ke cloud.
      failSync("addTransaction", err);
    }
  },

  deleteTransaction: async (id) => {
    const userId = getCurrentUserId();
    const previousTransactions = get().transactions;
    const previousAccounts = get().accounts;
    const targetTrx = previousTransactions.find((t) => t.id === id);

    // Optimistic local revert account balance
    if (targetTrx && targetTrx.accountId) {
      const targetAcc = previousAccounts.find((a) => a.id === targetTrx.accountId);
      if (targetAcc) {
        // Reverse: if it was expense, add money back; if it was income, deduct money
        const delta = targetTrx.type === "income" ? -targetTrx.amount : targetTrx.amount;
        const newBal = Math.max(0, targetAcc.currentBalance + delta);
        const nextAccounts = previousAccounts.map((a) =>
          a.id === targetTrx.accountId ? { ...a, currentBalance: newBal, updatedAt: new Date().toISOString() } : a
        );
        set({ accounts: nextAccounts });
        saveLocal("felys_accounts", nextAccounts);
      }
    }

    const nextTransactions = previousTransactions.filter((t) => t.id !== id);
    set({ transactions: nextTransactions });
    saveLocal("felys_transactions", nextTransactions);
    get().refreshInsights();

    if (!userId) return;

    // API atomik membalik budget, saldo akun, dan menulis ledger reversal.
    try {
      const token = await getAuthToken();
      const res = await fetch(`/api/finance/transactions/${id}`, {
        method: "DELETE",
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.error?.message || "Gagal menghapus transaksi di server.");
      }
    } catch (err) {
      // Kembalikan state lokal supaya tidak berbeda dari server.
      set({ transactions: previousTransactions, accounts: previousAccounts });
      saveLocal("felys_transactions", previousTransactions);
      saveLocal("felys_accounts", previousAccounts);
      get().refreshInsights();
      failSync("deleteTransaction", err);
      throw err instanceof Error ? err : new Error("Gagal menghapus transaksi.");
    }
  },

  // P4: edit via API atomik (server sumber kebenaran) + merge respons ke state lokal
  updateTransaction: async (id, updates) => {
    const prev = get().transactions.find((t) => t.id === id);
    if (!prev) throw new Error("Transaksi tidak ditemukan.");
    const userId = getCurrentUserId();

    if (!userId) {
      // Mode pratinjau: update lokal saja
      const nextTransactions = get().transactions.map((t) =>
        t.id === id ? { ...t, ...updates } : t
      );
      set({ transactions: nextTransactions });
      saveLocal("felys_transactions", nextTransactions);
      get().refreshInsights();
      return;
    }

    let token = "";
    try {
      const { auth } = await import("@/lib/firebase/client");
      token = (await auth.currentUser?.getIdToken()) || "";
    } catch {}

    let res: Response;
    try {
      res = await fetch(`/api/finance/transactions/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(updates),
      });
    } catch {
      throw new Error(
        "Tidak dapat menghubungi server. Perubahan tidak disimpan agar saldo dan budget tetap konsisten."
      );
    }

    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success) {
      const message =
        json?.error?.message ||
        "Gagal memperbarui transaksi. Perubahan tidak disimpan agar saldo dan budget tetap konsisten.";
      throw new Error(message);
    }

    // Server adalah sumber kebenaran: merge respons atomik (saldo & budget sudah dikoreksi).
    const merged: Transaction = { ...prev, ...(json.data as Partial<Transaction>), id };
    const nextTransactions = get().transactions.map((t) => (t.id === id ? merged : t));
    set({ transactions: nextTransactions });
    saveLocal("felys_transactions", nextTransactions);
    get().refreshInsights();
  },

  setBudgetLimit: async (categoryId, monthlyLimit) => {
    const userId = getCurrentUserId();
    const existing = get().budgetLimits.filter((b) => b.categoryId !== categoryId);
    const nextBudgets = [...existing, { categoryId, monthlyLimit }];
    set({ budgetLimits: nextBudgets });
    saveLocal("felys_budgets", nextBudgets);

    get().refreshInsights();

    if (userId) {
      try {
        await FirestoreService.setBudgetLimit(userId, categoryId, monthlyLimit);
      } catch (err: any) {
        failSync("setBudgetLimit", err);
      }
    }
  },

  deleteBudgetLimit: async (categoryId) => {
    const userId = getCurrentUserId();
    const nextBudgets = get().budgetLimits.filter((b) => b.categoryId !== categoryId);
    set({ budgetLimits: nextBudgets });
    saveLocal("felys_budgets", nextBudgets);
    get().refreshInsights();

    if (userId) {
      try {
        await FirestoreService.deleteBudgetLimit(userId, categoryId);
      } catch (err: any) {
        failSync("deleteBudgetLimit", err);
      }
    }
  },

  addRecurringBill: async (billData) => {
    const userId = getCurrentUserId();
    const billId = `bill_${Date.now()}`;
    const newBill: RecurringBill = {
      ...billData,
      id: billId,
      createdAt: new Date().toISOString(),
    };

    const nextBills = [...get().recurringBills, newBill];
    set({ recurringBills: nextBills });
    saveLocal("felys_bills", nextBills);

    if (userId) {
      try {
        await FirestoreService.addRecurringBill(userId, newBill, billId);
      } catch (err) {
        failSync("addRecurringBill", err);
      }
    }
  },

  deleteRecurringBill: async (id) => {
    const userId = getCurrentUserId();
    const nextBills = get().recurringBills.filter((b) => b.id !== id);
    set({ recurringBills: nextBills });
    saveLocal("felys_bills", nextBills);

    if (userId) {
      try {
        await FirestoreService.deleteRecurringBill(userId, id);
      } catch (err) {
        failSync("deleteRecurringBill", err);
      }
    }
  },

  payRecurringBill: async (id) => {
    const bill = get().recurringBills.find((b) => b.id === id);
    if (!bill) return;

    const paidAt = new Date().toISOString();

    // 1. Catat transaksi lebih dulu. Kalau gagal, jangan tandai lunas.
    await get().addTransaction({
      type: "expense",
      amount: bill.amount,
      categoryId: bill.categoryId,
      categoryName: bill.categoryName,
      note: `Bayar Tagihan: ${bill.name}`,
      date: paidAt,
    });

    // 2. Tandai tagihan sudah dibayar bulan ini (idempoten di UI).
    const nextBills = get().recurringBills.map((b) =>
      b.id === id ? { ...b, lastPaidDate: paidAt } : b
    );
    set({ recurringBills: nextBills });
    saveLocal("felys_bills", nextBills);

    const userId = getCurrentUserId();
    if (userId) {
      try {
        await FirestoreService.updateRecurringBill(userId, id, { lastPaidDate: paidAt });
      } catch (err) {
        failSync("payRecurringBill", err);
      }
    }
  },

  addDebt: async (debtData) => {
    const userId = getCurrentUserId();
    const debtId = `debt_${Date.now()}`;
    const newDebt: FriendDebt = {
      ...debtData,
      id: debtId,
      isSettled: false,
      createdAt: new Date().toISOString(),
    };

    const nextDebts = [...get().debts, newDebt];
    set({ debts: nextDebts });
    saveLocal("felys_debts", nextDebts);

    if (userId) {
      try {
        await FirestoreService.addDebt(userId, newDebt, debtId);
      } catch (err) {
        failSync("addDebt", err);
      }
    }
  },

  settleDebt: async (id) => {
    const userId = getCurrentUserId();
    const debt = get().debts.find((d) => d.id === id);
    if (!debt) return;

    if (debt.type === "they_owe_me") {
      await get().addTransaction({
        type: "income",
        amount: debt.amount,
        categoryId: "cat_talangan",
        categoryName: "Pelunasan Talangan",
        note: `Pelunasan talangan dari ${debt.friendName} (${debt.description})`,
        date: new Date().toISOString(),
      });
    }

    const nextDebts = get().debts.map((d) =>
      d.id === id ? { ...d, isSettled: true, settledDate: new Date().toISOString() } : d
    );
    set({ debts: nextDebts });
    saveLocal("felys_debts", nextDebts);

    if (userId) {
      try {
        await FirestoreService.updateDebt(userId, id, { isSettled: true, settledDate: new Date().toISOString() });
      } catch (err) {
        failSync("settleDebt", err);
      }
    }
  },

  deleteDebt: async (id) => {
    const userId = getCurrentUserId();
    const nextDebts = get().debts.filter((d) => d.id !== id);
    set({ debts: nextDebts });
    saveLocal("felys_debts", nextDebts);

    if (userId) {
      try {
        await FirestoreService.deleteDebt(userId, id);
      } catch (err) {
        failSync("deleteDebt", err);
      }
    }
  },

  addSavingsGoal: async (goalData) => {
    const userId = getCurrentUserId();
    const goalId = `goal_${Date.now()}`;
    const newGoal: SavingsGoal = {
      ...goalData,
      id: goalId,
      currentAmount: 0,
      isCompleted: false,
      createdAt: new Date().toISOString(),
    };

    const nextGoals = [...get().savingsGoals, newGoal];
    set({ savingsGoals: nextGoals });
    saveLocal("felys_savings", nextGoals);

    if (userId) {
      try {
        await FirestoreService.addSavingsGoal(userId, newGoal, goalId);
      } catch (err) {
        failSync("addSavingsGoal", err);
      }
    }
  },

  depositToSavingsGoal: async (id, amount) => {
    const userId = getCurrentUserId();
    const goal = get().savingsGoals.find((g) => g.id === id);
    if (!goal) return;

    // Record expense transaction (Alokasi Tabungan)
    await get().addTransaction({
      type: "expense",
      amount,
      categoryId: "cat_tabungan",
      categoryName: "Tabungan Impian",
      note: `Setor tabungan: ${goal.title}`,
      date: new Date().toISOString(),
    });

    const newAmount = goal.currentAmount + amount;
    const isCompleted = newAmount >= goal.targetAmount;

    const nextGoals = get().savingsGoals.map((g) => {
      if (g.id === id) {
        return {
          ...g,
          currentAmount: newAmount,
          isCompleted,
        };
      }
      return g;
    });
    set({ savingsGoals: nextGoals });
    saveLocal("felys_savings", nextGoals);

    if (userId) {
      try {
        await FirestoreService.updateSavingsGoal(userId, id, { currentAmount: newAmount, isCompleted });
      } catch (err) {
        failSync("depositToSavingsGoal", err);
      }
    }
  },

  deleteSavingsGoal: async (id) => {
    const userId = getCurrentUserId();
    const nextGoals = get().savingsGoals.filter((g) => g.id !== id);
    set({ savingsGoals: nextGoals });
    saveLocal("felys_savings", nextGoals);

    if (userId) {
      try {
        await FirestoreService.deleteSavingsGoal(userId, id);
      } catch (err) {
        failSync("deleteSavingsGoal", err);
      }
    }
  },

  depositEmergencyFund: async (amount, note) => {
    const userId = getCurrentUserId();
    await get().addTransaction({
      type: "expense",
      amount,
      categoryId: "cat_darurat",
      categoryName: "Dana Darurat",
      note: note || "Simpanan Cadangan Darurat Kos",
      date: new Date().toISOString(),
    });

    const newFund = get().emergencyFund + amount;
    set({ emergencyFund: newFund });
    saveLocal("felys_emergency_fund", newFund);

    if (userId) {
      try {
        await FirestoreService.updateEmergencyFund(userId, newFund);
      } catch (err) {
        failSync("depositEmergencyFund", err);
      }
    }
  },

  withdrawEmergencyFund: async (amount, note) => {
    const userId = getCurrentUserId();
    await get().addTransaction({
      type: "income",
      amount,
      categoryId: "cat_darurat",
      categoryName: "Tarik Dana Darurat",
      note: note || "Penarikan Dana Darurat Kos",
      date: new Date().toISOString(),
    });

    const newFund = Math.max(0, get().emergencyFund - amount);
    set({ emergencyFund: newFund });
    saveLocal("felys_emergency_fund", newFund);

    if (userId) {
      try {
        await FirestoreService.updateEmergencyFund(userId, newFund);
      } catch (err) {
        failSync("withdrawEmergencyFund", err);
      }
    }
  },

  rolloverSurplus: async (amount) => {
    await get().depositEmergencyFund(amount, "Rollover Sisa Surplus Kas Bulan Lalu");
  },

  getMonthlyBudgetSummary: (month, year) => {
    const now = new Date();
    const m = month || now.getMonth() + 1;
    const y = year || now.getFullYear();

    return BudgetService.calculateMonthlySummary({
      month: m,
      year: y,
      categories: get().categories,
      transactions: get().transactions,
      budgets: get().budgetLimits,
    });
  },

  getDailyAllowanceSummary: () => {
    const summary = get().getMonthlyBudgetSummary();
    return BudgetService.calculateDailyAllowance({
      summary,
      transactions: get().transactions,
      recurringBills: get().recurringBills,
    });
  },

  // AI & Insights
  dismissInsight: (id) => {
    set((state) => ({
      insights: state.insights.map((ins) =>
        ins.id === id ? { ...ins, isDismissed: true } : ins
      ),
    }));
  },

  refreshInsights: () => {
    const summary = get().getMonthlyBudgetSummary();
    const cross = InsightService.evaluateCrossModeInsight({
      tasks: get().tasks,
      budgets: summary.categories,
    });

    const taskRec = InsightService.generateTaskRecommendation(get().tasks);
    const budgetAlert = InsightService.generateBudgetAlert(summary.categories);

    const newInsights: AIInsight[] = [];
    if (cross) newInsights.push(cross);
    if (taskRec) newInsights.push(taskRec);
    if (budgetAlert) newInsights.push(budgetAlert);

    set({ insights: newInsights });
  },
}));
