import { createClient } from "https://esm.sh/@supabase/supabase-js@2.109.0";

const SUPABASE_URL = "https://ptgoviwthscwmefcfmqx.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_nyihg1mruuMGMaHBSCuigg_lQ0ofmpW";
const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: "pkce",
    experimental: { passkey: true }
  }
});
const $ = (id) => document.getElementById(id);
const status = (message, kind = "") => {
  $("status").textContent = message;
  $("status").className = "status " + kind;
};
const sessionStatus = (message) => { $("session").textContent = message; };
const setSignedIn = (signedIn) => {
  $("register").disabled = !signedIn;
  $("list").disabled = !signedIn;
  $("logout").disabled = !signedIn;
};
const explain = (error) => {
  const code = String(error?.code || "").toLowerCase();
  if (code === "passkey_disabled") return "خدمة Passkeys غير مفعّلة بعد في إعدادات مشروع الاختبار.";
  if (code === "webauthn_credential_not_found") return "لا يوجد مفتاح مرور لهذا الحساب على نطاق المختبر. ادخل بالبريد ثم سجّل مفتاحاً جديداً.";
  if (error?.name === "NotAllowedError") return "أُلغيت العملية أو انتهت مهلتها. أعد المحاولة.";
  return error?.message || "حدث خطأ غير متوقع.";
};
async function showSession() {
  const { data, error } = await client.auth.getUser();
  if (error) throw error;
  if (!data.user) {
    setSignedIn(false);
    sessionStatus("لا توجد جلسة نشطة.");
    return;
  }
  setSignedIn(true);
  const { data: profile, error: profileError } = await client.from("profiles")
    .select("role").eq("id", data.user.id).maybeSingle();
  const role = profileError ? "تعذر قراءة الدور" : (profile?.role || "غير محدد");
  sessionStatus("تم التحقق من جلسة Supabase.\nالحساب: " + data.user.email + "\nالدور المسجل: " + role + "\nملاحظة: الهوية والدور فحصان منفصلان.");
}
$("emailLogin").addEventListener("click", async () => {
  status("جارٍ تسجيل الدخول بالبريد…");
  const email = $("email").value.trim();
  const password = $("password").value;
  if (!email || !password) return status("أدخل بريد حساب الاختبار وكلمة مروره.");
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) return status(explain(error), "danger");
  try { await showSession(); status("نجح تسجيل الدخول بالبريد. يمكنك الآن تسجيل مفتاح مرور لهذا النطاق.", "ok"); }
  catch (error) { status(explain(error), "danger"); }
});
$("passkeyLogin").addEventListener("click", async () => {
  if (!window.isSecureContext || !("credentials" in navigator) || !("PublicKeyCredential" in window))
    return status("المتصفح لا يدعم WebAuthn أو أن الصفحة ليست ضمن سياق آمن.", "danger");
  status("انتظر نافذة البصمة أو قفل الشاشة…");
  try {
    const { error } = await client.auth.signInWithPasskey();
    if (error) throw error;
    await showSession();
    status("نجح الدخول بمفتاح المرور وتم التحقق من الجلسة.", "ok");
  } catch (error) { status(explain(error), "danger"); }
});
$("register").addEventListener("click", async () => {
  status("ابدأ التحقق بالبصمة أو قفل الجهاز…");
  try {
    const { error } = await client.auth.registerPasskey();
    if (error) throw error;
    status("تم تسجيل مفتاح المرور لهذا الحساب وعلى هذا النطاق.", "ok");
    await showSession();
  } catch (error) { status(explain(error), "danger"); }
});
$("list").addEventListener("click", async () => {
  try {
    const { data, error } = await client.auth.passkey.list();
    if (error) throw error;
    status("قائمة مفاتيح المرور:\n" + JSON.stringify(data, null, 2), "ok");
  } catch (error) { status(explain(error), "danger"); }
});
$("logout").addEventListener("click", async () => {
  const { error } = await client.auth.signOut();
  if (error) return status(explain(error), "danger");
  setSignedIn(false); sessionStatus("تم تسجيل الخروج.");
  status("تم تسجيل الخروج. جرّب الآن الدخول بمفتاح المرور.");
});
client.auth.onAuthStateChange((_event, session) => {
  if (!session) setSignedIn(false);
});
(async () => {
  if (!window.isSecureContext) return status("تحذير: المختبر يحتاج HTTPS.", "danger");
  if (!("credentials" in navigator) || !("PublicKeyCredential" in window))
    return status("هذا المتصفح لا يوفر WebAuthn؛ جرّب Chrome Android المحدّث.", "danger");
  try { await showSession(); status("المتصفح يدعم WebAuthn. المشروع الاختباري متصل. سجّل الدخول بالبريد أولاً ثم أضف مفتاح المرور.", "ok"); }
  catch (error) { status(explain(error), "danger"); }
})();