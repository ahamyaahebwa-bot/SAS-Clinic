// Service pop-up: tapping a card fills the shared <dialog> with that card's content and opens it
const modal = document.getElementById("svcModal");
const mScroll = document.getElementById("svcScroll");
const mImg = document.getElementById("svcImg");
const mGroup = document.getElementById("svcGroup");
const mTitle = document.getElementById("svcTitle");
const mDetail = document.getElementById("svcDetail");
const mBook = document.getElementById("svcBook");

function openService(card) {
  const name = card.querySelector("h3").textContent;
  mImg.src = card.dataset.img;                                     // picture comes from data-img on the card
  mGroup.textContent = card.dataset.group;
  mTitle.textContent = name;
  mDetail.innerHTML = card.querySelector(".svc-detail").innerHTML; // text comes from the hidden block in the card
  mBook.href = "appointment.html?service=" + encodeURIComponent(name);
  mScroll.scrollTop = 0;                                           // always start at the top
  modal.showModal();                                               // built-in: dark backdrop, Esc to close, focus stays inside
  document.body.classList.add("modal-open");                       // stops the page behind from scrolling
}

document.querySelectorAll(".svc-tile").forEach((card) => {
  card.addEventListener("click", () => openService(card));         // the whole card is tappable (the Read more button is inside it)
});

document.getElementById("svcClose").addEventListener("click", () => modal.close());
modal.addEventListener("click", (e) => { if (e.target === modal) modal.close(); });   // tap the dark area outside to close
modal.addEventListener("close", () => document.body.classList.remove("modal-open")); // runs for every way of closing