const sb = window.sasSupabase;

function escapeHTML(str) {
  return String(str ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

// ---------- LOGIN PAGE ----------
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("adminEmail").value.trim();
    const password = document.getElementById("adminPassword").value;
    const btn = loginForm.querySelector('button[type="submit"]');

    let errEl = document.getElementById("loginError");
    if (!errEl) {
      errEl = document.createElement("p");
      errEl.id = "loginError";
      errEl.style.cssText = "color:#c62828;font-size:.86rem;font-weight:600;margin-top:4px;";
      loginForm.appendChild(errEl);
    }
    errEl.textContent = "";

    if (btn) { btn.disabled = true; btn.textContent = "Signing in..."; }
    try {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      window.location.href = "dashboard.html";
    } catch (err) {
      errEl.textContent = err.message || "Invalid email or password.";
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "Sign in"; }
    }
  });
}

// ---------- DASHBOARD PAGE ----------
const apptBody = document.getElementById("apptBody");
if (apptBody) {
  document.getElementById("todayDate").textContent = new Date().toLocaleDateString("en-UG", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });

  let appts = [];
  let anns = [];
  let searchQuery = "";
  let viewYear = new Date().getFullYear();
  let viewMonth = new Date().getMonth();

  // Mobile drawer
  const shell = document.querySelector(".dash-shell");
  const drawerOpenBtn = document.getElementById("drawerOpen");
  const drawerOverlay = document.getElementById("drawerOverlay");

  function setDrawer(open) {
    if (!shell || !drawerOpenBtn || !drawerOverlay) return;
    shell.classList.toggle("drawer-open", open);
    drawerOverlay.hidden = !open;
    drawerOpenBtn.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  }

  drawerOpenBtn?.addEventListener("click", () => setDrawer(true));
  drawerOverlay?.addEventListener("click", () => setDrawer(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setDrawer(false);
  });

  // Sign out
  document.querySelectorAll('.dash-side .dash-link').forEach((link) => {
    link.addEventListener("click", async (e) => {
      setDrawer(false);
      if (link.getAttribute("href") === "login.html") {
        e.preventDefault();
        await sb.auth.signOut();
        window.location.href = "login.html";
      }
    });
  });

  function renderStats() {
    const pending = appts.filter((a) => a.status === "pending").length;
    const approved = appts.filter((a) => a.status === "approved").length;
    document.getElementById("statPending").textContent = pending;
    document.getElementById("statApproved").textContent = approved;
    document.getElementById("statAnn").textContent = anns.length;
    document.getElementById("statTotal").textContent = appts.length;
    document.getElementById("pendingBadge").textContent = pending;
  }

  function renderAppts() {
    const q = searchQuery.toLowerCase();
    const list = appts.filter((a) =>
      `${a.patient_name} ${a.patient_email} ${a.department} ${a.reason} ${a.status}`.toLowerCase().includes(q)
    );

    if (!list.length) {
      apptBody.innerHTML = `<tr><td colspan="6" style="color:var(--muted);padding:18px 10px;">No appointment requests yet.</td></tr>`;
      return;
    }

    apptBody.innerHTML = list.map((a) => `
      <tr>
        <td><strong>${escapeHTML(a.patient_name)}</strong><br><small style="color:var(--muted)">${escapeHTML(a.patient_email)}</small></td>
        <td>${escapeHTML(a.department)}</td>
        <td>${escapeHTML(a.preferred_date)}</td>
        <td>${escapeHTML(a.reason)}</td>
        <td><span class="status ${escapeHTML(a.status)}">${escapeHTML(a.status)}</span></td>
        <td>
          ${a.status === "pending" ? `
            <div class="row-actions">
              <button class="btn-sm btn-approve" type="button" data-action="approve" data-id="${escapeHTML(a.id)}">Approve</button>
              <button class="btn-sm btn-decline" type="button" data-action="decline" data-id="${escapeHTML(a.id)}">Decline</button>
            </div>` : `<small style="color:var(--muted)">Done</small>`}
        </td>
      </tr>`).join("");

    apptBody.querySelectorAll("button[data-action]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const newStatus = btn.dataset.action === "approve" ? "approved" : "declined";
        btn.disabled = true;
        const { error } = await sb
          .from("appointments")
          .update({ status: newStatus })
          .eq("id", btn.dataset.id);

        if (error) {
          alert("Could not update status: " + error.message);
          btn.disabled = false;
          return;
        }
        const appt = appts.find((x) => x.id === btn.dataset.id);
        if (appt) appt.status = newStatus;
        renderAppts();
        renderStats();
      });
    });
  }

  function renderAnns() {
    const q = searchQuery.toLowerCase();
    const listEl = document.getElementById("annList");
    const list = anns.filter((a) =>
      `${a.title} ${a.category} ${a.body} ${a.event_date}`.toLowerCase().includes(q)
    );

    if (!list.length) {
      listEl.innerHTML = `<p style="color:var(--muted)">No announcements found.</p>`;
      return;
    }
    listEl.innerHTML = list.map((a) => `
      <div class="ann-row">
        <div>
          <strong>${escapeHTML(a.title)}</strong>
          <small>${escapeHTML(a.category)} &bull; ${escapeHTML(a.event_date)}</small>
          <p>${escapeHTML(a.body)}</p>
        </div>
        <button class="btn-del" type="button" data-del="${escapeHTML(a.id)}">Delete</button>
      </div>`).join("");

    listEl.querySelectorAll("[data-del]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.del;
        btn.disabled = true;
        const { error } = await sb.from("announcements").delete().eq("id", id);
        if (error) {
          alert("Could not delete: " + error.message);
          btn.disabled = false;
          return;
        }
        anns = anns.filter((x) => x.id !== id);
        renderAnns();
        renderStats();
        renderCalendar();
      });
    });
  }

  function renderCalendar() {
    const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
    document.getElementById("calMonth").textContent = `${months[viewMonth]} ${viewYear}`;
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const today = new Date();
    const eventDates = new Set(anns.map((a) => a.event_date));

    let html = "";
    for (let i = 0; i < firstDay; i++) html += `<span class="cal-day"></span>`;
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const isToday = d === today.getDate() && viewMonth === today.getMonth() && viewYear === today.getFullYear();
      const hasEvent = eventDates.has(iso);
      html += `<span class="cal-day ${isToday ? "today" : hasEvent ? "has-event" : ""}">${d}</span>`;
    }
    document.getElementById("calDays").innerHTML = html;

    const upEl = document.getElementById("upcomingEvents");
    upEl.innerHTML = anns.slice(0, 3).map((a) => {
      const dt = new Date(a.event_date + "T00:00:00");
      const day = isNaN(dt) ? "--" : dt.getDate();
      const mon = isNaN(dt) ? "" : dt.toLocaleString("en", { month: "short" });
      return `
        <div class="up-item">
          <span class="up-pill">${day}<br>${mon}</span>
          <div><strong>${escapeHTML(a.title)}</strong><span>${escapeHTML(a.category)} &bull; ${escapeHTML(a.event_date)}</span></div>
        </div>`;
    }).join("") || `<p style="color:var(--muted);font-size:.84rem;">No upcoming events.</p>`;
  }

  document.getElementById("prevMonth").addEventListener("click", () => {
    viewMonth--;
    if (viewMonth < 0) { viewMonth = 11; viewYear--; }
    renderCalendar();
  });
  document.getElementById("nextMonth").addEventListener("click", () => {
    viewMonth++;
    if (viewMonth > 11) { viewMonth = 0; viewYear++; }
    renderCalendar();
  });

  document.getElementById("searchInput").addEventListener("input", (e) => {
    searchQuery = e.target.value.trim();
    renderAppts();
    renderAnns();
  });

  // Publish announcement + optional image uploads
  document.getElementById("annForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Publishing..."; }

    try {
      const files = Array.from(document.getElementById("annPhoto")?.files || []);
      const image_urls = [];

      for (const file of files) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${Date.now()}-${safeName}`;
        const { error: uploadErr } = await sb.storage
          .from("announcement-images")
          .upload(path, file);
        if (uploadErr) throw uploadErr;

        const { data: pub } = sb.storage
          .from("announcement-images")
          .getPublicUrl(path);
        if (pub?.publicUrl) image_urls.push(pub.publicUrl);
      }

      const payload = {
        title: document.getElementById("annTitle").value.trim(),
        event_date: document.getElementById("annDate").value,
        category: document.getElementById("annCat").value,
        body: document.getElementById("annText").value.trim(),
        image_urls
      };

      const { data, error } = await sb
        .from("announcements")
        .insert(payload)
        .select()
        .single();

      if (error) throw error;

      anns.unshift(data);
      form.reset();
      renderAnns();
      renderStats();
      renderCalendar();
    } catch (err) {
      alert("Could not publish announcement: " + (err.message || err));
    } finally {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "Publish announcement"; }
    }
  });

  // Tab switching
  const tabs = document.querySelectorAll(".dash-tab");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      tabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById("tab-appointments").hidden = target !== "appointments";
      document.getElementById("tab-announcements").hidden = target !== "announcements";
      document.getElementById("pageTitle").textContent = target === "appointments" ? "Hello, Administrator" : "Announcements";
      document.getElementById("pageSub").textContent = target === "appointments"
        ? "Review appointment requests and publish clinic announcements."
        : "Create, manage, and schedule updates for the website.";
      setDrawer(false);
    });
  });

  // Auth guard + initial load
  async function initDashboard() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) {
      window.location.href = "login.html";
      return;
    }

    const [apptRes, annRes] = await Promise.all([
      sb.from("appointments").select("*").order("created_at", { ascending: false }),
      sb.from("announcements").select("*").order("event_date", { ascending: false })
    ]);

    if (!apptRes.error) appts = apptRes.data || [];
    if (!annRes.error) anns = annRes.data || [];

    renderAppts();
    renderAnns();
    renderStats();
    renderCalendar();
  }

  initDashboard();
}