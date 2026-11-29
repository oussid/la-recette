import type { Messages } from "../types";

export const auth: Messages["auth"] = {
  login: {
    title: "تسجيل الدخول",
    subtitle: "اعثر على طلباتك وتابعها مباشرة.",
    submit: "تسجيل الدخول",
    pending: "جارٍ تسجيل الدخول…",
    question: "ليس لديك حساب بعد؟",
    switch: "أنشئ حسابًا",
  },
  register: {
    title: "إنشاء حساب",
    subtitle: "تابع طلباتك واعثر عليها في أي وقت.",
    submit: "إنشاء حسابي",
    pending: "جارٍ الإنشاء…",
    question: "لديك حساب بالفعل؟",
    switch: "سجّل الدخول",
  },
  name: "الاسم",
  email: "البريد الإلكتروني",
  emailPlaceholder: "you@example.com",
  password: "كلمة المرور",
  passwordHint: "10 أحرف على الأقل",
  showPassword: "إظهار كلمة المرور",
  hidePassword: "إخفاء كلمة المرور",
  noAccountNeeded: "لا حاجة إلى حساب لتقديم الطلب.",
  errors: {
    INVALID_EMAIL_OR_PASSWORD: "البريد الإلكتروني أو كلمة المرور غير صحيحة",
    INVALID_EMAIL: "عنوان بريد إلكتروني غير صالح",
    USER_ALREADY_EXISTS: "يوجد حساب بهذا البريد الإلكتروني بالفعل",
    PASSWORD_TOO_SHORT: "كلمة المرور قصيرة جدًا",
    PASSWORD_TOO_LONG: "كلمة المرور طويلة جدًا",
    tooManyAttempts: "محاولات كثيرة، أعد المحاولة بعد قليل",
  },
};
