const sb = window.sasSupabase;

const feedEl = document.getElementById("annFeed");
const filterBtns = document.querySelectorAll(".filter-btn");
const calMonthEl = document.getElementById("calMonth");
const calDaysEl = document.getElementById("calDays");
const upcomingListEl = document.getElementById("calUpcoming");

const modal = document.getElementById("annModal");
const mScroll = document.getElementById("annScroll");
const mMedia = document.getElementById("annMedia");
const mBody = document.getElementById("annBody");
const mImg = document.getElementById("annImg");
const mGroup = document.getElementById("annGroup");
const mTitle = document.getElementById("annTitle");
const mDate = document.getElementById("annDate");
const mDetail = document.getElementById("annDetail");

let announcements = [];
let activeFilter = "all";
let selectedDate = null;

const now = new Date();
let viewYear = now.getFullYear();
let viewMonth = now.getMonth();

function escapeHTML(str) {
  return String(str ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function formatISO(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function formatDisplayDate(iso) {
  if (!iso) return "";
  const dt = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function formatBodyHTML(rawText) {
  const safe = escapeHTML(rawText || "");
  return safe
    .split(/\n{2,}/)
    .map((para) => `<p>${para.replace(/\n/g, "<br>")}</p>`)
    .join("");
}

function getPrimaryImage(item) {
  if (Array.isArray(item.image_urls) && item.image_urls.length) return item.image_urls[0];
  return item.image || "";
}

function openModal(item) {
  const imgUrl = getPrimaryImage(item);
  mGroup.textContent = item.category || "Notice";
  mTitle.textContent = item.title || "";
  mDate.textContent = formatDisplayDate(item.event_date);
  mDetail.innerHTML = formatBodyHTML(item.body);

  if (imgUrl) {
    mImg.src = imgUrl;
    mImg.alt = item.title || "";
    mMedia.classList.remove("no-img");
    mBody.classList.remove("no-img");
  } else {
    mImg.src = "";
    mImg.alt = "";
    mMedia.classList.add("no-img");
    mBody.classList.add("no-img");
  }
  mScroll.scrollTop = 0;
  modal.showModal();
  document.body.classList.add("modal-open");
}

document.getElementById("annClose")?.addEventListener("click", () => modal.close());
modal?.addEventListener("click", (e) => { if (e.target === modal) modal.close(); });
modal?.addEventListener("close", () => document.body.classList.remove("modal-open"));

function renderFeed() {
  const items = announcements.filter((item) => {
    const matchCat = activeFilter === "all" || item.category === activeFilter;
    const matchDate = !selectedDate || item.event_date === selectedDate;
    return matchCat && matchDate;
  });

  if (!items.length) {
    feedEl.innerHTML = `
      <div class="ann-empty">
        <p>No announcements found for this selection.</p>
        <button class="ann-clear-btn" type="button" id="clearFilters">Show all announcements</button>
      </div>`;
    document.getElementById("clearFilters")?.addEventListener("click", () => {
      activeFilter = "all";
      selectedDate = null;
      filterBtns.forEach((b) => b.classList.toggle("active", b.dataset.filter === "all"));
      renderCalendar();
      renderFeed();
    });
    return;
  }

  feedEl.innerHTML = items.map((item) => {
    const imgUrl = getPrimaryImage(item);
    const displayDate = formatDisplayDate(item.event_date);
    const plain = String(item.body || "").trim();
    const summary = plain.length > 160 ? `${plain.slice(0, 157)}...` : plain;

    return `
      <article class="ann-card" data-id="${escapeHTML(item.id)}">
        ${imgUrl ? `<div class="ann-card-media"><img src="${escapeHTML(imgUrl)}" alt="" loading="lazy"></div>` : ""}
        <div class="ann-card-body">
          <div class="ann-meta">
            <span class="ann-badge ${item.category === "Events" ? "event" : ""}">${escapeHTML(item.category)}</span>
            <span class="ann-date">${escapeHTML(displayDate)}</span>
          </div>
          <h3>${escapeHTML(item.title)}</h3>
          <p>${escapeHTML(summary)}</p>
          <button class="read" type="button">Read more <span aria-hidden="true">›</span></button>
        </div>
      </article>`;
  }).join("");

  feedEl.querySelectorAll(".ann-card").forEach((card) => {
    card.addEventListener("click", () => {
      const item = announcements.find((a) => String(a.id) === card.dataset.id);
      if (item) openModal(item);
    });
  });
}

function renderCalendar() {
  const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  calMonthEl.textContent = `${monthNames[viewMonth]} ${viewYear}`;

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const eventDates = new Set(announcements.map((a) => a.event_date));

  let html = "";
  for (let i = 0; i < firstDay; i++) {
    html += `<span class="cal-day muted"></span>`;
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = formatISO(viewYear, viewMonth, d);
    const hasEvent = eventDates.has(iso);
    const isSelected = selectedDate === iso;
    html += `<button class="cal-day ${hasEvent ? "has-event" : ""} ${isSelected ? "selected" : ""}" type="button" ${hasEvent ? `data-date="${iso}"` : "disabled"}>${d}</button>`;
  }
  calDaysEl.innerHTML = html;

  calDaysEl.querySelectorAll(".cal-day.has-event").forEach((btn) => {
    btn.addEventListener("click", () => {
      const clicked = btn.dataset.date;
      selectedDate = selectedDate === clicked ? null : clicked;
      renderCalendar();
      renderFeed();
    });
  });
}

function renderUpcoming() {
  const list = announcements.slice(0, 5);
  if (!list.length) {
    upcomingListEl.innerHTML = `<li style="cursor:default;"><span>No scheduled events yet.</span></li>`;
    return;
  }

  upcomingListEl.innerHTML = list.map((item) => {
    const dt = new Date(`${item.event_date}T00:00:00`);
    const day = Number.isNaN(dt.getTime()) ? "--" : dt.getDate();
    const mon = Number.isNaN(dt.getTime()) ? "" : dt.toLocaleString("en", { month: "short" });
    return `
      <li data-id="${escapeHTML(item.id)}">
        <span class="cal-date-pill">${escapeHTML(day)}<br>${escapeHTML(mon)}</span>
        <span><strong>${escapeHTML(item.title)}</strong>${escapeHTML(item.category)}</span>
      </li>`;
  }).join("");

  upcomingListEl.querySelectorAll("li[data-id]").forEach((li) => {
    li.addEventListener("click", () => {
      const item = announcements.find((a) => String(a.id) === li.dataset.id);
      if (item) openModal(item);
    });
  });
}

document.getElementById("prevMonth")?.addEventListener("click", () => {
  viewMonth--;
  if (viewMonth < 0) { viewMonth = 11; viewYear--; }
  renderCalendar();
});
document.getElementById("nextMonth")?.addEventListener("click", () => {
  viewMonth++;
  if (viewMonth > 11) { viewMonth = 0; viewYear++; }
  renderCalendar();
});

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    activeFilter = btn.dataset.filter;
    selectedDate = null;
    filterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderCalendar();
    renderFeed();
  });
});

async function loadAnnouncements() {
  feedEl.innerHTML = `<div class="ann-empty"><p>Loading announcements...</p></div>`;

  const { data, error } = await sb
    .from("announcements")
    .select("*")
    .order("event_date", { ascending: false });

  if (error) {
    feedEl.innerHTML = `<div class="ann-empty"><p>Could not load announcements right now.</p></div>`;
    renderCalendar();
    renderUpcoming();
    return;
  }

  announcements = data || [];
  if (announcements[0]?.event_date) {
    const firstDt = new Date(`${announcements[0].event_date}T00:00:00`);
    if (!Number.isNaN(firstDt.getTime())) {
      viewYear = firstDt.getFullYear();
      viewMonth = firstDt.getMonth();
    }
  }

  renderCalendar();
  renderUpcoming();
  renderFeed();
}

loadAnnouncements();