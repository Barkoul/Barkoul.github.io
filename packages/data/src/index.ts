import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { buildCargoInsertPayload, canPublishCargo, type Cargo, type CargoDraft, type ProfileRole } from "@barkoul/domain";

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  const previewHost = typeof window !== "undefined" && window.location.hostname.endsWith(".barkoul-ma-3ik.pages.dev");
  // Never let shared Cloudflare preview environment variables point a preview build at production.
  // Every *.barkoul-ma-3ik.pages.dev preview is pinned to the isolated free test project.
  const url = previewHost
    ? "https://ptgoviwthscwmefcfmqx.supabase.co"
    : (import.meta.env.VITE_SUPABASE_URL as string | undefined);
  const key = previewHost
    ? "sb_publishable_nyihg1mruuMGMaHBSCuigg_lQ0ofmpW"
    : (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);
  if (!url || !key) return null;
  if (!client) {
    client = createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce", experimental: { passkey: true } }
    });
  }
  return client;
}

export async function listOpenCargos(): Promise<Cargo[]> {
  const db = getSupabase();
  if (!db) throw new Error("لم يتم إعداد اتصال قاعدة البيانات بعد.");
  const { data, error } = await db.from("cargos")
    .select("id,title,origin_city,destination_city,goods_type,weight_text,truck_type,loading_date,offered_price_mad,notes,status,created_at")
    .eq("status", "open")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Cargo[];
}

export async function getCurrentProfileRole(expectedUserId?: string): Promise<ProfileRole | null> {
  const db = getSupabase();
  if (!db) throw new Error("لم يتم إعداد اتصال قاعدة البيانات بعد.");

  // Bound the authorization lookup so a stalled network request cannot leave
  // the protected admin screen in an endless "checking" state.
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const lookup = async (): Promise<ProfileRole | null> => {
    // Resolve identity from Supabase Auth; never trust a caller-supplied role or user ID.
    const { data: authData, error: authError } = await db.auth.getUser();
    if (authError) throw authError;
    if (!authData.user) return null;
    if (expectedUserId && authData.user.id !== expectedUserId) {
      throw new Error("The authenticated session changed during profile authorization.");
    }

    const { data, error } = await db.from("profiles")
      .select("role")
      .eq("id", authData.user.id)
      .maybeSingle();
    if (error) throw error;

    // Fail closed for missing, malformed, or unknown role values.
    const role: unknown = data?.role;
    return role === "user" || role === "driver" || role === "owner" || role === "admin"
      ? role
      : null;
  };

  try {
    return await Promise.race([
      lookup(),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error("انتهت مهلة التحقق من صلاحية الحساب. تحقق من الاتصال ثم أعد المحاولة.")),
          12000
        );
      })
    ]);
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}

export async function publishCargo(draft: CargoDraft): Promise<void> {
  const db = getSupabase();
  if (!db) throw new Error("لم يتم إعداد اتصال قاعدة البيانات بعد.");

  // Resolve the owner from the verified Supabase session, never from a caller-supplied ID.
  const { data, error: authError } = await db.auth.getUser();
  if (authError || !data.user) {
    throw new Error("يجب تسجيل الدخول قبل نشر الشحنة.");
  }

  const { data: profile, error: profileError } = await db.from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!canPublishCargo(profile?.role)) {
    throw new Error("حسابك مسجل، لكن دورك الحالي لا يسمح بنشر الشحنات. يلزم تفعيل دور صاحب البضاعة من الإدارة.");
  }

  const { error } = await db.from("cargos").insert(
    buildCargoInsertPayload(draft, data.user.id)
  );
  if (error) throw error;
}