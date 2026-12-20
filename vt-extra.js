/* VTizen Audio — mở rộng: đọc truyện, giọng đọc liền mạch, bình luận trả lời/tim, playlist, BXH, liên hệ, quên mật khẩu, sự kiện */
(() => {
const sb = () => window.vtSupabase, esc = escapeHTML;
let isAdmin = false;
const page = h => { $("main").innerHTML = `<section class="page">${h}</section>`; scrollTo({ top: 0 }); };
const back = `<button class="back-btn" data-page="home">← Trang chủ</button>`;
const need = () => { if (!currentUser) { toast("Hãy đăng nhập trước nhé."); navigate("account"); return false; } return true; };
const fmtT = s => Math.floor(s / 3600) + "g " + Math.floor(s % 3600 / 60) + "p";
const css = document.createElement("style");
css.textContent = `.reader-text{font-size:var(--reader-size,16px);line-height:1.9;margin-top:14px}.reader-text p{margin:0 0 1em;text-indent:1.2em}
.rd-bar{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:10px 0}.rd-tts{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.cm-act{display:flex;gap:14px;margin-top:6px}.cm-act button{background:none;border:0;color:var(--muted);font-size:12px;padding:2px 0}.cm-act button.on{color:#e5736b}
.reply{margin-left:20px;padding-left:12px;border-left:2px solid var(--border)}.rank-row{display:flex;gap:12px;align-items:center;padding:12px;background:var(--surface);border:1px solid var(--border);border-radius:8px;margin-top:8px}
.rank-row b{width:34px;color:var(--gold);font-size:18px}.rank-row div{flex:1;min-width:0}.rank-row small{color:var(--muted)}
.ev-banner{background:var(--gold);color:#17130b;text-align:center;font-size:13px;font-weight:bold;padding:6px}
.ev-fx{position:fixed;z-index:5;pointer-events:none;animation-iteration-count:infinite;animation-timing-function:linear}.ev-fall{animation-name:evfall}.ev-rise{animation-name:evrise}.ev-twinkle{animation-name:evtw;animation-timing-function:ease-in-out}@keyframes evfall{to{transform:translateY(115vh) rotate(300deg)}}@keyframes evrise{to{transform:translateY(-115vh)}}@keyframes evtw{0%,100%{opacity:0}50%{opacity:1}}.reduce-motion .ev-fx{display:none}`;
document.head.append(css);

/* ===== Đọc truyện + giọng đọc máy liền mạch ===== */
const T = { active: false, tok: 0 };
const chunk = t => { t = t.replace(/\s*\n+\s*/g, " ").replace(/\s+/g, " ").trim(); const out = []; let cur = "";
  for (const m of t.match(/[^.!?…。]+[.!?…。]*\s*/g) || [t]) { if ((cur + m).length > 240 && cur) { out.push(cur); cur = m; } else cur += m; }
  if (cur) out.push(cur); return out; };
function stopTTS() { T.active = false; T.tok++; clearInterval(T.ka); window.speechSynthesis?.cancel(); const b = $("ttsBtn"); if (b) b.textContent = "🔊 Nghe giọng đọc máy"; }
function startTTS() {
  if (!("speechSynthesis" in window)) return toast("Trình duyệt chưa hỗ trợ giọng đọc.");
  const c = currentStory.chapters[currentChapter]; if (!c?.text) return;
  audio.pause(); speechSynthesis.cancel(); const tok = ++T.tok; T.active = true; T.key = currentStory.id + ":" + currentChapter;
  const v = speechSynthesis.getVoices().find(x => /^vi/i.test(x.lang)), rate = Number($("ttsRate")?.value || 1), parts = chunk(c.text);
  parts.forEach((p, i) => { const u = new SpeechSynthesisUtterance(p); u.lang = "vi-VN"; if (v) u.voice = v; u.rate = rate;
    if (i === parts.length - 1) u.onend = () => { if (tok !== T.tok || !T.active) return;
      if ($("autoNext")?.checked && currentChapter + 1 < currentStory.chapters.length) { readGo(currentChapter + 1); startTTS(); } else stopTTS(); };
    speechSynthesis.speak(u); });
  clearInterval(T.ka); if (!/Android|iPhone|iPad/i.test(navigator.userAgent)) T.ka = setInterval(() => { if (speechSynthesis.speaking) { speechSynthesis.pause(); speechSynthesis.resume(); } }, 10000);
  $("ttsBtn").textContent = "⏹ Dừng đọc";
}
function readGo(i) { const n = (currentStory.chapters || []).length; if (i < 0 || i >= n) return; currentChapter = i; renderChapters(); setupPlayer(); }
const _rc = renderChapters;
renderChapters = function () { _rc(); injectExtras(); };
function injectExtras() {
  if (!currentStory || !$("chapterList")) return;
  if (T.active && T.key !== currentStory.id + ":" + currentChapter) stopTTS();
  const c = (currentStory.chapters || [])[currentChapter], has = !!c?.text?.trim();
  if (!$("readerBox")) $("chapterList").closest(".audio-section").insertAdjacentHTML("beforebegin", `<section class="audio-section" id="readerBox"></section>`);
  $("readerBox").innerHTML = `<p class="eyebrow">VTIZEN READER</p><h2>Đọc truyện</h2>
   <div class="rd-bar"><button class="filter" data-rd="-1">← Trước</button><strong>${esc(c?.title || "")}</strong><button class="filter" data-rd="1">Sau →</button></div>
   ${has ? `<div class="rd-tts"><button class="gold-btn" id="ttsBtn">${T.active ? "⏹ Dừng đọc" : "🔊 Nghe giọng đọc máy"}</button>
   <select id="ttsRate" class="field" style="width:auto;margin:15px 0"><option value="0.9">0.9x</option><option value="1" selected>1x</option><option value="1.2">1.2x</option><option value="1.4">1.4x</option></select></div>
   <div class="reader-text">${c.text.split(/\n+/).filter(p => p.trim()).map(p => `<p>${esc(p.trim())}</p>`).join("")}</div>` : empty("Chương này chưa có nội dung chữ.")}`;
  if (!$("plBtn") && $("favoriteBtn")) $("favoriteBtn").insertAdjacentHTML("afterend", ` <button class="gold-btn" id="plBtn">＋ Playlist</button><div id="plBox"></div>`);
  if (isAdmin && !$("admEdit") && $("favoriteBtn")) $("favoriteBtn").insertAdjacentHTML("afterend", ` <button class="gold-btn" id="admEdit">✎ Sửa truyện (Admin)</button>`);
}
audio.addEventListener("playing", () => { const n = (currentStory?.chapters || [])[currentChapter + 1]; if (n?.src) { T.pre = new Audio(); T.pre.preload = "auto"; T.pre.src = n.src; } });
audio.preload = "auto";

/* ===== Bình luận: trả lời + tim + xóa ===== */
renderComments = async function () {
  if (!currentStory || !sb() || !$("commentList")) return;
  const { data: cs } = await sb().from("comments").select("id,parent_id,user_id,display_name,body,created_at").eq("story_id", String(currentStory.id)).order("created_at");
  const list = cs || [], ids = list.map(c => c.id); let likes = [];
  if (ids.length) likes = (await sb().from("comment_likes").select("comment_id,user_id").in("comment_id", ids)).data || [];
  const cnt = {}, mine = new Set(); likes.forEach(l => { cnt[l.comment_id] = (cnt[l.comment_id] || 0) + 1; if (l.user_id === currentUser?.id) mine.add(l.comment_id); });
  const one = (c, r) => `<div class="comment ${r ? "reply" : ""}"><strong>${esc(c.display_name)}</strong> <small>· ${new Date(c.created_at).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}</small><p>${esc(c.body)}</p>
   <div class="cm-act"><button data-like="${c.id}" class="${mine.has(c.id) ? "on" : ""}">${mine.has(c.id) ? "♥" : "♡"} ${cnt[c.id] || 0}</button>${r ? "" : `<button data-reply="${c.id}">Trả lời</button>`}${isAdmin || c.user_id === currentUser?.id ? `<button data-delcm="${c.id}">Xóa</button>` : ""}</div><div id="rp-${c.id}"></div></div>`;
  const tops = list.filter(c => !c.parent_id);
  $("commentList").innerHTML = tops.length ? tops.map(c => one(c) + list.filter(r => r.parent_id === c.id).map(r => one(r, true)).join("")).join("") : empty("Chưa có bình luận.");
};

/* ===== Các trang mới ===== */
const PAGES = {};
const myMsgs = async () => { const b = $("myMsgs"); if (!b || !currentUser) return;
  const { data } = await sb().from("messages").select("subject,status,admin_reply,created_at").eq("user_id", currentUser.id).order("created_at", { ascending: false }).limit(10);
  b.innerHTML = (data || []).length ? `<h3>Tin đã gửi</h3>` + data.map(m => `<div class="comment"><strong>${esc(m.subject)}</strong> <small>· ${m.status === "done" ? "Đã trả lời" : "Chờ xử lý"}</small>${m.admin_reply ? `<p>Admin: ${esc(m.admin_reply)}</p>` : ""}</div>`).join("") : ""; };
PAGES.contact = () => { page(`${back}<p class="eyebrow">SUPPORT</p><h1>Liên hệ Admin</h1><p class="story-description">Gửi câu hỏi, báo lỗi hoặc nhờ hỗ trợ tài khoản. Đăng nhập để xem phản hồi của Admin tại đây.</p>
 <form id="contactForm"><input class="field" name="name" placeholder="Tên của bạn" value="${esc(currentUser?.name || "")}" required maxlength="60"><input class="field" name="email" type="email" placeholder="Email liên hệ" value="${esc(currentUser?.email || "")}" required>
 <input class="field" name="subject" placeholder="Chủ đề" required maxlength="120"><textarea class="field" name="body" rows="5" placeholder="Nội dung" required maxlength="3000"></textarea><button class="gold-btn" type="submit">Gửi</button></form><div id="myMsgs"></div>`); myMsgs(); };
PAGES.rank = async () => { if (!sb()) return page(`${back}${empty("Website chưa kết nối Supabase.")}`); page(`${back}<p class="eyebrow">LEADERBOARD</p><h1>Bảng xếp hạng</h1><p class="story-description">Điểm = bình luận (+3), tim nhận được (+1), cộng thời gian online (1 điểm/phút).</p><div id="rankBox"><div class="sk sk-block"></div></div>`);
  const { data, error } = await sb().rpc("vt_leaderboard"); if (error) return $("rankBox").innerHTML = empty("Chưa tải được bảng xếp hạng.");
  $("rankBox").innerHTML = data.length ? data.map((u, i) => `<div class="rank-row"><b>${["🥇", "🥈", "🥉"][i] || i + 1}</b><div><strong>${esc(u.display_name)}</strong><br><small>⏱ ${fmtT(u.online_seconds)} · ⭐ ${u.points} điểm tương tác</small></div></div>`).join("") : empty("Chưa có dữ liệu."); };
const shareUrl = c => location.origin + location.pathname + "?pl=" + c;
PAGES.playlists = async () => { if (!sb()) return page(`${back}${empty("Website chưa kết nối Supabase.")}`); if (!need()) return; page(`${back}<p class="eyebrow">PLAYLIST</p><h1>Playlist của tôi</h1><div class="acc-box"><input class="field" id="newPlName" placeholder="Tên playlist mới" maxlength="80"><button class="gold-btn" id="newPl">Tạo playlist</button></div><div id="plList"></div>`);
  const { data } = await sb().from("playlists").select("id,name,is_public,share_code,playlist_items(story_id)").eq("owner", currentUser.id).order("created_at", { ascending: false });
  $("plList").innerHTML = (data || []).length ? data.map(p => `<div class="acc-box"><h3>${esc(p.name)}</h3><small>${p.playlist_items.length} bộ · ${p.is_public ? "Công khai" : "Riêng tư"}</small>
   <input class="field" readonly value="${shareUrl(p.share_code)}" onclick="this.select()"><button class="filter" data-plopen="${p.share_code}">Mở</button> <button class="filter" data-pltoggle="${p.id}" data-pub="${p.is_public}">${p.is_public ? "Chuyển riêng tư" : "Công khai"}</button> <button class="filter" data-pldel="${p.id}">Xóa</button></div>`).join("") : empty("Chưa có playlist."); };
PAGES.plview = async code => { activePage = "plview"; page(`${back}<p class="eyebrow">PLAYLIST</p><div class="sk sk-block"></div>`);
  const { data: p } = await sb().from("playlists").select("id,name,owner,playlist_items(story_id)").eq("share_code", code).maybeSingle();
  if (!p) return page(`${back}${empty("Playlist không tồn tại hoặc đang riêng tư.")}`);
  const ids = p.playlist_items.map(i => i.story_id), list = stories.filter(s => ids.includes(s.id));
  page(`${back}<p class="eyebrow">PLAYLIST CHIA SẺ</p><h1>${esc(p.name)}</h1><div class="story-grid">${list.length ? list.map(storyCard).join("") : empty("Playlist trống.")}</div>`); };
PAGES.reset = () => { activePage = "reset"; page(`<p class="eyebrow">ACCOUNT</p><h1>Đặt mật khẩu mới</h1><form id="resetForm"><input class="field" name="pw" type="password" minlength="8" placeholder="Mật khẩu mới (≥ 8 ký tự)" required><button class="gold-btn" type="submit">Lưu mật khẩu</button></form>`); };
const _nav = navigate;
navigate = function (p) { if (PAGES[p]) { ++navToken; barEnd(); stopTTS(); activePage = p; return PAGES[p](); } stopTTS(); _nav(p); };
const d = $("drawer").querySelector('[data-page="settings"]');
d.insertAdjacentHTML("beforebegin", `<button data-page="rank">Bảng xếp hạng</button><button data-page="playlists">Playlist của tôi</button><button data-page="contact">Liên hệ Admin</button>`);

/* ===== Tài khoản: quên mật khẩu, vai trò Admin ===== */
const _af = authForm;
authForm = function (m) { _af(m); if (m !== "register") $("authForm").insertAdjacentHTML("beforeend", `<p><button type="button" class="text-btn" data-forgot>Quên mật khẩu?</button> · <button type="button" class="text-btn" data-page="contact">Liên hệ Admin</button></p>`); };
const _ra = renderAccount;
renderAccount = function () { _ra(); if (currentUser) $("main").querySelector(".page")?.insertAdjacentHTML("beforeend", `<div class="acc-box"><button class="filter" data-page="playlists">Playlist của tôi</button> <button class="filter" data-page="contact">Liên hệ Admin</button> <button class="filter" data-page="rank">Bảng xếp hạng</button>${isAdmin ? ` <button class="filter" data-admin>⚙ Quản trị</button>` : ""}</div>`); };
const _login = login;
login = async function (u) { const r = await sb().from("profiles").select("role").eq("id", u.id).maybeSingle(); isAdmin = r.data?.role === "admin"; await _login(u); };
setInterval(() => { if (currentUser && !document.hidden && sb()) sb().rpc("vt_ping"); }, 60000);
sb()?.auth.onAuthStateChange(ev => { if (ev === "PASSWORD_RECOVERY") setTimeout(() => PAGES.reset(), 1200); });

/* ===== Sự kiện do Admin tạo: nhiều sự kiện, tự chọn biểu tượng / màu / kiểu hiệu ứng / ngày ===== */
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const glyphs = t => { t = String(t || "").replace(/\s+/g, ""); return window.Intl?.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(t)].map(x => x.segment) : Array.from(t); };
function applyEvent(src) {
  document.querySelectorAll(".ev-fx,.ev-banner").forEach(e => e.remove()); document.body.style.removeProperty("--gold");
  const n = today(), ev = (src?.events || []).find(e => e.enabled !== false && !(e.from && n < e.from) && !(e.to && n > e.to));
  if (!ev) return;
  if (/^#[0-9a-f]{6}$/i.test(ev.color || "")) document.body.style.setProperty("--gold", ev.color);
  if (ev.banner) document.body.insertAdjacentHTML("afterbegin", `<div class="ev-banner">${esc(ev.banner)}</div>`);
  const g = glyphs(ev.emojis), cnt = Math.min(60, Math.max(0, ev.count === "" || ev.count == null ? 16 : Number(ev.count) || 0)), fx = ["fall", "rise", "twinkle"].includes(ev.effect) ? ev.effect : "fall";
  if (!g.length) return;
  for (let i = 0; i < cnt; i++) document.body.insertAdjacentHTML("beforeend", `<span class="ev-fx ev-${fx}" style="left:${Math.random() * 100}%;top:${fx === "rise" ? "105%" : fx === "twinkle" ? Math.random() * 90 + "%" : "-8%"};font-size:${14 + Math.random() * 14}px;animation-duration:${fx === "twinkle" ? 2 + Math.random() * 3 : 8 + Math.random() * 8}s;animation-delay:-${Math.random() * 10}s">${esc(g[i % g.length])}</span>`);
}
window.__vtApplyEvent = applyEvent;
const prev = new URLSearchParams(location.search).has("preview") && VTData.draft();
if (prev) applyEvent(prev); else if (sb()) sb().rpc("vt_public_site_content").then(r => applyEvent(r.data || null)).catch(err => console.warn("VTizen event config:", err));
/*EV_FALLBACK*/


/* ===== Quản trị tích hợp ngay trong trang người dùng (không dùng khung nhúng) ===== */
const admRoot = () => $("adminRoot") || (document.body.insertAdjacentHTML("beforeend", `<div id="adminRoot" hidden><div id="root"></div></div>`), $("adminRoot"));
async function openAdmin(after) {
  admRoot();
  if (!window.vtAdmin) {
    if (!openAdmin.busy) { openAdmin.busy = true;
      try { const html = window.VT_ADMIN_SRC || await (await fetch("./admin.html?standalone=1")).text();
        const st = document.createElement("style"); st.textContent = html.match(/<style>([\s\S]*?)<\/style>/)[1]; document.head.append(st);
        const js = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).pop(); window.VT_ADMIN_EMBED = true; (0, eval)(js);
      } catch (e) { openAdmin.busy = false; return toast("Không tải được phần quản trị."); } }
    for (let i = 0; i < 40 && !window.vtAdmin?.ready(); i++) await new Promise(r => setTimeout(r, 150));
    if (!window.vtAdmin?.ready()) return toast("Không vào được quản trị. Hãy đăng nhập bằng tài khoản Admin.");
  }
  $("app").hidden = true; admRoot().hidden = false; scrollTo({ top: 0 }); after?.();
}
window.vtShowUser = () => { $("app").hidden = false; admRoot().hidden = true; scrollTo({ top: 0 }); };
function updAdm() {
  $("admBtn")?.remove(); $("drawer").querySelector("[data-admin]")?.remove(); if (!isAdmin) return;
  document.body.insertAdjacentHTML("beforeend", `<button id="admBtn" data-admin style="position:fixed;left:16px;bottom:18px;z-index:15;border:1px solid var(--border);background:var(--gold);color:#17130b;border-radius:24px;padding:12px 16px;font-weight:bold">⚙ Quản trị</button>`);
  $("drawer").querySelector(".drawer-head").insertAdjacentHTML("afterend", `<button data-admin>⚙ Quản trị (Admin)</button>`);
}
const _lg = login; login = async function (u) { await _lg(u); updAdm(); if (new URLSearchParams(location.search).has("admin") && isAdmin) openAdmin(); };
const _lo = logout; logout = async function () { await _lo(); isAdmin = false; updAdm(); window.vtShowUser(); };
if (new URLSearchParams(location.search).has("admin")) setTimeout(() => { if (!currentUser) { toast("Đăng nhập bằng tài khoản Admin để vào quản trị."); navigate("account"); } }, 2500);
document.addEventListener("click", e => { const t = e.target.closest("[data-admin],#admEdit"); if (!t) return; closeDrawer(); if (t.id === "admEdit") openAdmin(() => window.vtAdmin.editStory(currentStory.id)); else openAdmin(); });

/* ===== Sự kiện bấm / gửi form ===== */
document.addEventListener("click", async e => {
  const t = e.target.closest("[data-rd],#ttsBtn,[data-like],[data-reply],[data-sendreply],[data-delcm],#plBtn,[data-addpl],#newPl,[data-plopen],[data-pltoggle],[data-pldel],[data-forgot]"); if (!t) return;
  const D = t.dataset;
  if (D.rd) return readGo(currentChapter + Number(D.rd));
  if (t.id === "ttsBtn") return T.active ? stopTTS() : startTTS();
  if (D.like) { if (!need()) return; const mine = t.classList.contains("on");
    await (mine ? sb().from("comment_likes").delete().match({ comment_id: D.like, user_id: currentUser.id }) : sb().from("comment_likes").insert({ comment_id: D.like, user_id: currentUser.id })); return renderComments(); }
  if (D.reply) { if (!need()) return; $("rp-" + D.reply).innerHTML = `<textarea class="field" rows="2" id="rt-${D.reply}" placeholder="Trả lời..."></textarea><button class="gold-btn" data-sendreply="${D.reply}">Gửi</button>`; return; }
  if (D.sendreply) { const v = $("rt-" + D.sendreply).value.trim(); if (!v) return;
    const { error } = await sb().from("comments").insert({ story_id: String(currentStory.id), user_id: currentUser.id, display_name: currentUser.name, body: v, parent_id: D.sendreply }); if (error) toast("Không gửi được."); return renderComments(); }
  if (D.delcm) { if (!confirm("Xóa bình luận này?")) return; await sb().from("comments").delete().eq("id", D.delcm); return renderComments(); }
  if (t.id === "plBtn") { if (!need()) return; const { data } = await sb().from("playlists").select("id,name").eq("owner", currentUser.id);
    $("plBox").innerHTML = `<div class="acc-box">${(data || []).map(p => `<button class="filter" data-addpl="${p.id}">＋ ${esc(p.name)}</button> `).join("")}<input class="field" id="plNew" placeholder="Hoặc tạo playlist mới rồi thêm"><button class="filter" data-addpl="new">Tạo và thêm</button></div>`; return; }
  if (D.addpl) { let id = D.addpl; if (id === "new") { const n = $("plNew").value.trim(); if (!n) return toast("Nhập tên playlist.");
      const r = await sb().from("playlists").insert({ owner: currentUser.id, name: n }).select("id").single(); if (r.error) return toast("Không tạo được."); id = r.data.id; }
    const { error } = await sb().from("playlist_items").upsert({ playlist_id: id, story_id: currentStory.id }); toast(error ? "Không thêm được." : "Đã thêm vào playlist."); $("plBox").innerHTML = ""; return; }
  if (t.id === "newPl") { const n = $("newPlName").value.trim(); if (!n) return; await sb().from("playlists").insert({ owner: currentUser.id, name: n }); return PAGES.playlists(); }
  if (D.plopen) return PAGES.plview(D.plopen);
  if (D.pltoggle) { await sb().from("playlists").update({ is_public: D.pub !== "true" }).eq("id", D.pltoggle); return PAGES.playlists(); }
  if (D.pldel) { if (confirm("Xóa playlist?")) await sb().from("playlists").delete().eq("id", D.pldel); return PAGES.playlists(); }
  if (D.forgot) { const em = $("authForm").email.value.trim(); if (!em) return toast("Nhập email ở ô Email trước.");
    const { error } = await sb().auth.resetPasswordForEmail(em, { redirectTo: location.origin + location.pathname }); toast(error ? "Không gửi được email." : "Đã gửi email đặt lại mật khẩu."); }
});
document.addEventListener("submit", async e => {
  if (e.target.id === "contactForm") { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); if (!sb()) return toast("Website chưa cấu hình Supabase.");
    const { error } = await sb().from("messages").insert({ ...f, user_id: currentUser?.id || null }); toast(error ? "Gửi thất bại." : "Đã gửi tới Admin."); if (!error) { e.target.reset(); myMsgs(); } }
  if (e.target.id === "resetForm") { e.preventDefault(); const { error } = await sb().auth.updateUser({ password: e.target.pw.value }); toast(error ? error.message : "Đã đổi mật khẩu."); if (!error) navigate("account"); }
});
const code = new URLSearchParams(location.search).get("pl");
if (code && sb()) { activePage = "plview"; vtReady.then(() => PAGES.plview(code)); }
})();
