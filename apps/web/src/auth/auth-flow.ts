import type { SupabaseClient } from "@supabase/supabase-js";

type AuthClient = SupabaseClient;

export type PasskeyState = "checking" | "registered" | "none" | "error";

export function validateNewPassword(password: string): string | null {
  if (password.length < 12) return "اجعل كلمة المرور 12 حرفاً على الأقل.";
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    return "استخدم حروفاً كبيرة وصغيرة ورقماً ورمزاً واحداً على الأقل.";
  }
  return null;
}

export function authMessage(error: unknown): string {
  const value = error as { code?: string; message?: string; status?: number; name?: string };
  const code = String(value?.code ?? "").toLowerCase();
  const message = String(value?.message ?? "").toLowerCase();
  if (code === "invalid_credentials" || code === "invalid_login_credentials") return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  if (code === "email_not_confirmed") return "أكد بريدك الإلكتروني أولاً ثم أعد تسجيل الدخول.";
  if (code === "user_already_exists" || code === "email_exists") return "هذا البريد مسجل بالفعل. اختر تسجيل الدخول.";
  if (code === "weak_password") return "كلمة المرور ضعيفة. اختر كلمة أقوى.";
  if (code === "over_email_send_rate_limit" || code === "too_many_requests" || value?.status === 429) return "محاولات كثيرة خلال وقت قصير. انتظر قليلاً ثم أعد المحاولة.";
  if (code === "passkey_disabled") return "الدخول بمفتاح المرور غير مفعّل في إعدادات الخدمة حالياً. استخدم البريد وكلمة المرور.";
  if (code === "webauthn_credential_not_found") return "لا يوجد مفتاح مرور لهذا الحساب على هذا النطاق. ادخل بالبريد أولاً ثم أضف مفتاحاً جديداً.";
  if (code === "webauthn_credential_exists") return "مفتاح المرور مسجل بالفعل على هذا الجهاز.";
  if (code.startsWith("webauthn_")) return "تعذر التحقق بمفتاح المرور. استخدم البريد وكلمة المرور ثم أعد تسجيل المفتاح من هذا النطاق.";
  if (value?.name === "NotAllowedError") return "أُلغيت عملية التحقق أو انتهت مهلتها. حاول مجدداً.";
  if (value?.name === "NotSupportedError" || message.includes("not supported")) return "هذا المتصفح لا يدعم مفاتيح المرور. استخدم متصفحاً حديثاً عبر HTTPS.";
  if (message.includes("failed to fetch") || message.includes("network") || message.includes("timeout")) return "تعذر الاتصال بالخدمة. تحقق من الإنترنت ثم أعد المحاولة.";
  return "لم تكتمل العملية. تحقق من البيانات والاتصال ثم حاول مجدداً.";
}

export async function signInWithEmail(client: AuthClient, email: string, password: string) {
  return client.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
}

export async function createEmailAccount(client: AuthClient, email: string, password: string, fullName: string) {
  const validation = validateNewPassword(password);
  if (validation) throw new Error(validation);
  return client.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: { data: { full_name: fullName.trim() } },
  });
}

export async function requestPasswordReset(client: AuthClient, email: string, redirectTo: string) {
  if (!email.trim()) throw new Error("أدخل بريدك الإلكتروني أولاً.");
  return client.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo });
}

const PASSKEY_ENABLED_PREVIEW_HOST = "feat-separate-admin-room-202.barkoul-ma-3ik.pages.dev";

export function isIsolatedPreviewOrigin(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname.toLowerCase();
  // Only the explicitly configured branch preview may use the isolated test
  // project's Passkey RP ID. Other generated previews remain blocked.
  return host.endsWith(".barkoul-ma-3ik.pages.dev")
    && host !== PASSKEY_ENABLED_PREVIEW_HOST;
}

export function supportsPasskeys(): boolean {
  return !isIsolatedPreviewOrigin()
    && typeof window !== "undefined"
    && window.isSecureContext
    && "credentials" in navigator
    && "PublicKeyCredential" in window;
}

export async function listAccountPasskeys(client: AuthClient) {
  return client.auth.passkey.list();
}

export async function registerAccountPasskey(client: AuthClient) {
  if (!supportsPasskeys()) throw new Error("Passkeys are not supported on this device or browser.");
  return client.auth.registerPasskey();
}

export async function signInAccountWithPasskey(client: AuthClient) {
  if (!supportsPasskeys()) throw new Error("NotSupportedError");
  const result = await client.auth.signInWithPasskey();
  if (result.error) throw result.error;
  const session = await client.auth.getSession();
  if (session.error) throw session.error;
  if (!session.data.session?.user) throw new Error("No authenticated session after passkey sign-in.");
  return session.data.session.user;
}
