// VTizen Audio — thay hai giá trị dưới đây bằng thông tin dự án Supabase của bạn.
// Chỉ dùng Project URL + publishable/anon key. TUYỆT ĐỐI không đưa service_role/secret key vào frontend.
(function () {
  const SUPABASE_URL = "https://cqshnjzthykdgtlkyqfv.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_4iu3caYmSsiCwnj6ZkrFRw_lwdmFRem";
  const config = Object.assign({}, window.VT_CONFIG || {}, { SUPABASE_URL, SUPABASE_ANON_KEY });
  let validUrl = false;
  try {
    const parsed = new URL(SUPABASE_URL);
    validUrl = parsed.protocol === "https:" && parsed.hostname.endsWith(".supabase.co");
  } catch (_) {}

  const hasPlaceholder = /YOUR_PROJECT_ID|YOUR_SUPABASE/i.test(`${SUPABASE_URL} ${SUPABASE_ANON_KEY}`);
  config.ready = validUrl && !!SUPABASE_ANON_KEY && !hasPlaceholder;
  config.error = !validUrl
    ? "Thiếu hoặc sai SUPABASE_URL (cần URL HTTPS của dự án Supabase)."
    : hasPlaceholder || !SUPABASE_ANON_KEY
      ? "Chưa cấu hình Supabase: hãy thay Project URL và publishable/anon key mẫu."
      : "";
  window.VT_CONFIG = config;
  window.vtSupabase = null;

  if (config.ready && window.supabase?.createClient) {
    try {
      window.vtSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
        global: { headers: { "X-Client-Info": "vtizen-audio-web/2.1.0" } }
      });
    } catch (error) {
      console.error("[VTizen] Không khởi tạo được Supabase:", error);
      config.error = "Không khởi tạo được Supabase. Hãy kiểm tra URL và publishable/anon key.";
    }
  } else if (config.ready) {
    config.error = "Không tải được thư viện Supabase. Kiểm tra kết nối mạng hoặc CDN.";
  }
})();
