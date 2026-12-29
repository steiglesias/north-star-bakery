"use strict";

// Product catalog and validation rules are kept separate from page behavior.
const products = {
  "signature-loaf": { name: "Signature Loaf", category: "Bread" },
  "croissant": { name: "Butter Croissant", category: "Pastry" },
  "cake": { name: "Celebration Cake", category: "Cake" }
};
const validationRules = {
  name: (value) => value.trim().length >= 2 ? "" : "Enter your full name (at least 2 characters).",
  email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? "" : "Enter a valid email address, such as name@example.com.",
  request: (value) => ["preorder", "question"].includes(value) ? "" : "Choose a request type.",
  pickup: (value, request) => request === "preorder" && !value ? "Choose a pickup date for your preorder." : (value && value < localDateString() ? "Choose today or a future pickup date." : ""),
  details: (value) => value.trim().length >= 10 ? "" : "Enter at least 10 characters describing your request."
};

const storageKey = "northStarBakery.favorites.v1";
function localDateString() {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-");
}

function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(saved) ? [...new Set(saved.filter(id => Object.hasOwn(products, id)))] : [];
  } catch (error) {
    return [];
  }
}

let favorites = loadFavorites();
function saveFavorites() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(favorites));
    return true;
  } catch (error) {
    return false;
  }
}

function renderList(list, items) {
  list.replaceChildren();
  items.forEach(id => {
    const li = document.createElement("li");
    li.textContent = products[id].name;
    list.appendChild(li);
  });
}

function renderFavorites(message = "") {
  const list = document.getElementById("favorite-list");
  if (!list) return;
  renderList(list, favorites);
  const count = favorites.length;
  document.getElementById("favorite-count").textContent =
    count + (count === 1 ? " favorite saved." : " favorites saved.") +
    (message ? " " + message : "");
  document.querySelectorAll("[data-product]").forEach(button => {
    const id = button.dataset.product;
    const selected = favorites.includes(id);
    button.setAttribute("aria-pressed", String(selected));
    button.textContent = (selected ? "Remove " : "Save ") + products[id].name;
  });
  document.getElementById("clear-favorites").disabled = count === 0;
}

function toggleFavorite(id) {
  if (!Object.hasOwn(products, id)) return;
  const selected = favorites.includes(id);
  favorites = selected ? favorites.filter(item => item !== id) : [...favorites, id];
  const persisted = saveFavorites();
  renderFavorites(products[id].name + (selected ? " removed." : " added.") +
    (persisted ? "" : " Browser storage is unavailable; changes are temporary."));
}

function setupFavorites() {
  if (!document.getElementById("favorite-list")) return;
  renderFavorites();
  document.querySelectorAll("[data-product]").forEach(button => {
    button.addEventListener("click", () => toggleFavorite(button.dataset.product));
  });
  document.getElementById("clear-favorites").addEventListener("click", () => {
    favorites = [];
    const persisted = saveFavorites();
    renderFavorites(persisted ? "Selection cleared." : "Selection cleared for this visit.");
  });
}

function showFieldError(field, message) {
  const feedback = document.getElementById(field.id + "-error");
  feedback.textContent = message;
  if (message) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
}

function validateField(form, name) {
  const field = form.elements.namedItem(name);
  const message = validationRules[name](field.value, form.elements.namedItem("request").value);
  showFieldError(field, message);
  return !message;
}

function setupPreorderForm() {
  const form = document.getElementById("preorder-form");
  if (!form) return;
  // Keep HTML constraints, but use JavaScript to show readable inline feedback.
  form.noValidate = true;
  const dateField = form.elements.namedItem("pickup");
  dateField.min = localDateString();
  const request = form.elements.namedItem("request");
  const details = form.elements.namedItem("details");
  const feedback = document.getElementById("form-feedback");
  const syncPickup = () => { dateField.required = request.value === "preorder"; };
  syncPickup();
  request.addEventListener("change", syncPickup);

  if (favorites.length) {
    const panel = document.getElementById("saved-favorites-panel");
    panel.hidden = false;
    renderList(document.getElementById("preorder-favorites-list"), favorites);
    document.getElementById("use-favorites").addEventListener("click", () => {
      request.value = "preorder";
      syncPickup();
      const selection = "Saved favorites: " + favorites.map(id => products[id].name).join(", ") + ".";
      if (!details.value.includes(selection)) {
        details.value = details.value.trim() ? details.value.trim() + "\n" + selection : selection;
      }
      validateField(form, "request");
      validateField(form, "details");
      document.getElementById("favorites-feedback").textContent =
        "Favorites added to item details. Add quantities and choose a pickup date.";
    });
  }

  // Show all errors on submit, and clear/update individual errors as users edit.
  Object.keys(validationRules).forEach(name => {
    const field = form.elements.namedItem(name);
    const edit = () => {
      feedback.textContent = "";
      if (field.getAttribute("aria-invalid") === "true") validateField(form, name);
      if (name === "request" && dateField.getAttribute("aria-invalid") === "true") validateField(form, "pickup");
    };
    field.addEventListener("input", edit);
    field.addEventListener("change", edit);
  });

  form.addEventListener("submit", event => {
    // The coursework site is static, so no information is transmitted.
    event.preventDefault();
    const failed = Object.keys(validationRules).filter(name => !validateField(form, name));
    if (failed.length) {
      feedback.textContent = "Please correct the highlighted fields before reviewing your request.";
      form.elements.namedItem(failed[0]).focus();
      return;
    }
    feedback.textContent = "Your request is valid and ready for review. This demo has not sent an order.";
  });
}

document.addEventListener("DOMContentLoaded", () => {
  setupFavorites();
  setupPreorderForm();
});
