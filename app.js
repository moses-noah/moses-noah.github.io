const projectGrid = document.querySelector("#projects-grid");
const projectCards = Array.from(projectGrid.querySelectorAll(".project-card"));
const filterButtons = document.querySelectorAll("[data-filter]");
const viewer = document.querySelector("#viewer");
const viewerContent = document.querySelector("#viewer-content");
const viewerClose = document.querySelector("#viewer-close");
const menuToggle = document.querySelector(".site-menu-toggle");
const navigation = document.querySelector("#primary-navigation");
let activeProjectIndex = 0;
let previouslyFocusedElement = null;

function readProject(card) {
  const headline = card.querySelector(".project-visual-main strong");
  const gallery = card.querySelector("template.project-gallery-images");

  return {
    card,
    number: card.querySelector(".project-card-meta > span").textContent.trim(),
    title: card.querySelector(".project-card-content h3").textContent.trim(),
    categories: card.dataset.category.split(/\s+/),
    summary: card.querySelector(".project-summary").textContent.trim(),
    headlineMetric: headline
      ? {
          value: headline.textContent.trim(),
          label: card.querySelector(".project-visual-label").textContent.trim(),
        }
      : null,
    metrics: Array.from(card.querySelectorAll(".project-metric-strip > span")).map((metric) => ({
      value: metric.querySelector("strong").textContent.trim(),
      label: metric.querySelector("small").textContent.trim(),
    })),
    images: gallery
      ? Array.from(gallery.content.querySelectorAll("img"), (image) => ({
          src: image.getAttribute("src"),
          alt: image.alt,
        }))
      : [],
    tools: Array.from(card.querySelectorAll(".project-tools span"), (tool) => tool.textContent.trim()),
  };
}

const projects = projectCards.map(readProject);

function snapshotMarkup(project, expanded = false) {
  const metrics = expanded ? project.metrics : project.metrics.slice(0, 3);
  return `
    <div class="project-snapshot${expanded ? " is-expanded" : ""}">
      <div class="snapshot-heading"><span>Portfolio analysis</span><span>Project ${project.number}</span></div>
      <div class="snapshot-primary"><strong>${project.headlineMetric.value}</strong><span>${project.headlineMetric.label}</span></div>
      <div class="snapshot-metrics">${metrics.map((metric) => `<div><strong>${metric.value}</strong><span>${metric.label}</span></div>`).join("")}</div>
    </div>`;
}

function openProjectViewer(index, requestedImageIndex = 0) {
  activeProjectIndex = index;
  const project = projects[index];
  if (viewer.hidden) previouslyFocusedElement = document.activeElement;

  if (project.images.length) {
    const imageIndex = (requestedImageIndex + project.images.length) % project.images.length;
    const image = project.images[imageIndex];
    viewer.dataset.projectIndex = String(index);
    viewer.dataset.imageIndex = String(imageIndex);
    viewerContent.innerHTML = `
      <div class="viewer-controls">
        <button class="site-button site-button-secondary viewer-arrow" type="button" data-image-step="-1" aria-label="Previous ${project.title} image">←</button>
        <span>${imageIndex + 1} / ${project.images.length}</span>
        <button class="site-button site-button-secondary viewer-arrow" type="button" data-image-step="1" aria-label="Next ${project.title} image">→</button>
      </div>
      <h2 class="viewer-project-title" id="viewer-title">${project.title}</h2>
      <figure class="viewer-project-image-frame">
        <img class="viewer-project-image" src="${image.src}" alt="${image.alt}">
        <figcaption>${image.alt}</figcaption>
      </figure>`;
  } else {
    delete viewer.dataset.projectIndex;
    delete viewer.dataset.imageIndex;
    viewerContent.innerHTML = `
      <h2 class="viewer-project-title" id="viewer-title">${project.title}</h2>
      ${snapshotMarkup(project, true)}`;
  }

  viewer.hidden = false;
  document.body.style.overflow = "hidden";
  viewerClose.focus();
}

function openCertificateViewer(button) {
  const image = button.dataset.certificate;
  const description = button.getAttribute("aria-label").replace(/^View /, "");
  previouslyFocusedElement = document.activeElement;
  viewerContent.innerHTML = `<h2 class="viewer-project-title" id="viewer-title">${description}</h2><img class="viewer-certificate" src="${image}" alt="${description}">`;
  viewer.hidden = false;
  document.body.style.overflow = "hidden";
  viewerClose.focus();
}

function closeViewer() {
  viewer.hidden = true;
  viewerContent.replaceChildren();
  delete viewer.dataset.projectIndex;
  delete viewer.dataset.imageIndex;
  document.body.style.overflow = "";
  previouslyFocusedElement?.focus();
}

function setProjectFilter(filter) {
  projectCards.forEach((card, index) => {
    card.hidden = filter !== "all" && !projects[index].categories.includes(filter);
  });
  filterButtons.forEach((button) => {
    const active = button.dataset.filter === filter;
    button.classList.toggle("is-active", active);
    button.classList.toggle("site-button-secondary", !active);
    button.setAttribute("aria-pressed", String(active));
  });
  history.replaceState(null, "", `#${filter === "all" ? "projects" : filter}`);
}

projectGrid.addEventListener("click", (event) => {
  const viewButton = event.target.closest("[data-view-project]");
  if (viewButton) {
    openProjectViewer(Number(viewButton.dataset.viewProject));
    return;
  }

  const detailsButton = event.target.closest("[data-expand-project]");
  if (!detailsButton) return;
  const details = detailsButton.closest(".project-card").querySelector(".project-details");
  const expanded = detailsButton.getAttribute("aria-expanded") !== "true";
  detailsButton.setAttribute("aria-expanded", String(expanded));
  detailsButton.innerHTML = `${expanded ? "Close case study" : "Read case study"} <span aria-hidden="true">${expanded ? "−" : "+"}</span>`;
  details.hidden = !expanded;
});

filterButtons.forEach((button) => button.addEventListener("click", () => setProjectFilter(button.dataset.filter)));

document.addEventListener("click", (event) => {
  const certificateButton = event.target.closest("[data-certificate]");
  if (certificateButton) openCertificateViewer(certificateButton);
});

viewer.addEventListener("click", (event) => {
  if (event.target === viewer) {
    closeViewer();
    return;
  }
  const stepButton = event.target.closest("[data-image-step]");
  if (stepButton) {
    const projectIndex = Number(viewer.dataset.projectIndex);
    const project = projects[projectIndex];
    const imageIndex = Number(viewer.dataset.imageIndex) + Number(stepButton.dataset.imageStep);
    openProjectViewer(projectIndex, imageIndex);
  }
});

viewerClose.addEventListener("click", closeViewer);
document.addEventListener("keydown", (event) => {
  if (viewer.hidden) return;
  if (event.key === "Escape") closeViewer();
  if (!viewerContent.querySelector("[data-image-step]")) return;
  if (event.key === "ArrowRight") openProjectViewer(activeProjectIndex, Number(viewer.dataset.imageIndex) + 1);
  if (event.key === "ArrowLeft") openProjectViewer(activeProjectIndex, Number(viewer.dataset.imageIndex) - 1);
});

menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") !== "true";
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.textContent = isOpen ? "Close menu" : "Menu";
  navigation.classList.toggle("is-open", isOpen);
});

navigation.addEventListener("click", (event) => {
  if (!event.target.closest("a")) return;
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.textContent = "Menu";
  navigation.classList.remove("is-open");
});

document.querySelector("#copy-email").addEventListener("click", async () => {
  const status = document.querySelector("#copy-status");
  try {
    await navigator.clipboard.writeText("mosesn540@gmail.com");
    status.textContent = "Email address copied.";
  } catch (error) {
    console.error("Could not copy the email address.", error);
    status.textContent = "Could not copy automatically. Email: mosesn540@gmail.com";
  }
});

document.querySelector("#contact-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const name = String(data.get("name")).trim();
  const email = String(data.get("email")).trim();
  const message = String(data.get("message")).trim();
  const subject = encodeURIComponent(`Portfolio enquiry from ${name}`);
  const body = encodeURIComponent(`From: ${name}\nEmail: ${email}\n\n${message}`);
  document.querySelector("#form-status").textContent = "Your email app should open with the message ready to send.";
  window.location.href = `mailto:mosesn540@gmail.com?subject=${subject}&body=${body}`;
});

const initialHash = window.location.hash.slice(1).toLowerCase();
if (initialHash === "analysis" || initialHash === "bi") {
  setProjectFilter(initialHash);
  document.querySelector("#projects").scrollIntoView({ behavior: "smooth" });
} else if (initialHash === "engineering") {
  document.querySelector("#projects").scrollIntoView({ behavior: "smooth" });
}
