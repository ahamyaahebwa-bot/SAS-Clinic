// Department pop-up modal (same pattern as js/services.js)
const modal = document.getElementById("deptModal");
const mScroll = document.getElementById("deptScroll");
const mImg = document.getElementById("deptImg");
const mGroup = document.getElementById("deptGroup");
const mTitle = document.getElementById("deptTitle");
const mDetail = document.getElementById("deptDetail");
const mBook = document.getElementById("deptBook");

function openDept(card) {
  const name = card.querySelector("h3").textContent;
  mImg.src = card.dataset.img;
  mGroup.textContent = card.dataset.group;
  mTitle.textContent = name;
  mDetail.innerHTML = card.querySelector(".dept-detail").innerHTML;
  mBook.href = "appointment.html?department=" + encodeURIComponent(name);
  mScroll.scrollTop = 0;
  modal.showModal();
  document.body.classList.add("modal-open");
}

document.querySelectorAll(".dept-card").forEach((card) => {
  card.addEventListener("click", () => openDept(card));
});

document.getElementById("deptClose").addEventListener("click", () => modal.close());
modal.addEventListener("click", (e) => { if (e.target === modal) modal.close(); });
modal.addEventListener("close", () => document.body.classList.remove("modal-open"));

// Filter chips
const filterBtns = document.querySelectorAll(".filter-btn");
const deptCards = document.querySelectorAll(".dept-card");

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const filter = btn.dataset.filter;
    filterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    deptCards.forEach((card) => {
      card.hidden = filter !== "all" && card.dataset.group !== filter;
    });
  });
});