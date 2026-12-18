const apptForm = document.getElementById("appointmentForm");
const apptResult = document.getElementById("appointmentResult");
const dateInput = document.getElementById("apptDate");

if (dateInput) {
  dateInput.min = new Date().toISOString().split("T")[0];
}

// Pre-select department or branch from URL query string
const params = new URLSearchParams(window.location.search);
const deptParam = params.get("dept");
const branchParam = params.get("branch");

if (deptParam) {
  const deptSelect = document.getElementById("apptDept");
  const match = Array.from(deptSelect?.options || []).find((o) => o.value === deptParam);
  if (match) deptSelect.value = deptParam;
}
if (branchParam) {
  const radio = document.querySelector(`input[name="branch"][value="${branchParam}"]`);
  if (radio) radio.checked = true;
}

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

apptForm?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const submitBtn = apptForm.querySelector('button[type="submit"]');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "Submitting...";
  }

  const branch = document.querySelector('input[name="branch"]:checked')?.value || "Bombo Rd.";
  const booking = {
    patient_name: document.getElementById("apptName").value.trim(),
    patient_email: document.getElementById("apptEmail").value.trim(),
    patient_phone: document.getElementById("apptPhone").value.trim(),
    branch,
    department: document.getElementById("apptDept").value,
    visit_type: document.getElementById("apptType").value,
    preferred_date: document.getElementById("apptDate").value,
    reason: document.getElementById("apptReason")?.value || "General consultation",
    status: "pending"
  };

  try {
    const { error } = await window.sasSupabase
      .from("appointments")
      .insert(booking);

    if (error) throw error;

    apptResult.hidden = false;
    apptResult.innerHTML = `
      <div class="appt-notice" role="status">
        <h3>Request received — pending review</h3>
        <p>We saved your booking request for <strong>${escapeHTML(booking.patient_name)}</strong>. Our team will confirm via email or phone once approved.</p>
        <div class="appt-notice-meta">
          <span class="appt-chip">${escapeHTML(booking.branch)}</span>
          <span class="appt-chip">${escapeHTML(booking.department)}</span>
          <span class="appt-chip">${escapeHTML(booking.preferred_date)}</span>
          <span class="appt-chip">${escapeHTML(booking.visit_type)}</span>
        </div>
      </div>
    `;

    apptForm.reset();
    if (dateInput) dateInput.min = new Date().toISOString().split("T")[0];
  } catch (err) {
    apptResult.hidden = false;
    apptResult.innerHTML = `
      <div class="appt-notice" role="alert" style="background:#fdecec;border-color:#f0b8b8;color:#9b1c1c;">
        <h3>Could not submit request</h3>
        <p>${escapeHTML(err.message || "Please try again in a moment.")}</p>
      </div>
    `;
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit appointment request";
    }
    apptResult.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
});