import { getAllAssignmentByOwner } from "./assignments";
import { getAllQuizByOwner } from "./quizzes";
import { getUser } from "./users";

const FREE_WEEKLY_ASSIGNMENT_LIMIT = 1;
const FREE_WEEKLY_QUIZ_LIMIT = 1;

// Monday 00:00 local time of the week the given date falls in
function startOfWeek(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay(); // 0 = Sunday
  const diff = day === 0 ? -6 : 1 - day; // shift back to Monday
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

// created_on can be a Firestore Timestamp, ISO string, or Date
function toMillis(value) {
  if (!value) return 0;
  if (typeof value.toMillis === "function") return value.toMillis();
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

export async function getTeacherPlan(uid) {
  const user = await getUser(uid);
  const plan = user?.plan === "pro" ? "pro" : "free";
  const expiresOn = user?.plan_expires_on ? toMillis(user.plan_expires_on) : 0;
  // plan may be written before expiry lands (webhook event ordering) — treat pro with no
  // expiry yet as active, otherwise require a future expiry date
  const isPro = plan === "pro" && (expiresOn === 0 || expiresOn > Date.now());
  return { isPro, plan: isPro ? "pro" : "free", expiresOn };
}

// Student plan — fields: student_plan, student_plan_expires_on, student_stripe_subscription_id
// Written exclusively by the Stripe webhook Cloud Function (same function, different metadata key)
export async function getStudentPlan(uid) {
  const user = await getUser(uid);
  const plan = user?.student_plan === "premium" ? "premium" : "free";
  const expiresOn = user?.student_plan_expires_on ? toMillis(user.student_plan_expires_on) : 0;
  const isPremium = plan === "premium" && (expiresOn === 0 || expiresOn > Date.now());
  return { isPremium, plan: isPremium ? "premium" : "free", expiresOn };
}

// NOTE: plan fields (plan, plan_expires_on, stripe_customer_id, stripe_subscription_id)
// are written ONLY by the Stripe webhook Cloud Function. Clients read them but cannot update them.

// Counts how many assignments and quizzes this teacher created in the current week
export async function getWeeklyCreationUsage(uid) {
  const weekStart = startOfWeek().getTime();

  const [assignments, quizzes] = await Promise.all([
    getAllAssignmentByOwner(uid),
    getAllQuizByOwner(uid),
  ]);

  const assignmentsThisWeek = assignments.filter(
    (a) => toMillis(a.created_on) >= weekStart
  ).length;
  const quizzesThisWeek = quizzes.filter(
    (q) => toMillis(q.created_on) >= weekStart
  ).length;

  return {
    weekStart,
    assignmentsThisWeek,
    quizzesThisWeek,
    remainingAssignments: Math.max(FREE_WEEKLY_ASSIGNMENT_LIMIT - assignmentsThisWeek, 0),
    remainingQuizzes: Math.max(FREE_WEEKLY_QUIZ_LIMIT - quizzesThisWeek, 0),
  };
}

// type: 'assignment' | 'quiz'
// returns { allowed, reason }
export async function checkTeacherCanCreate(uid, type) {
  try {
    const [{ isPro }, usage] = await Promise.all([
      getTeacherPlan(uid),
      getWeeklyCreationUsage(uid),
    ]);

    if (isPro) return { allowed: true, reason: "" };

    const remaining = type === "quiz" ? usage.remainingQuizzes : usage.remainingAssignments;
    if (remaining > 0) return { allowed: true, reason: "" };

    return {
      allowed: false,
      reason:
        type === "quiz"
          ? "Free plan allows one quiz per week, and this week's quiz has already been created. Upgrade to the Teacher Plan for unlimited quizzes."
          : "Free plan allows one assignment per week, and this week's assignment has already been created. Upgrade to the Teacher Plan for unlimited assignments.",
    };
  } catch (e) {
    console.error("checkTeacherCanCreate:", e);
    // On unexpected failure, don't block the teacher
    return { allowed: true, reason: "" };
  }
}
