// pwa.js - registers the service worker, shows "offline" and "update ready" messages

function noticeBox() {
  let box = document.querySelector("#app-notices");
  if (!box) {
    box = document.createElement("div");
    box.id = "app-notices";
    document.querySelector("main")?.prepend(box);
  }
  return box;
}

// ---------- offline message ----------
function initOfflineNotice() {
  const notice = document.createElement("p");
  notice.className = "app-notice";
  notice.id = "offline-notice";
  notice.setAttribute("role", "status");
  notice.textContent = "You are offline. Your saved words and study modes still work. Searching new words needs internet.";
  notice.hidden = navigator.onLine;
  noticeBox().append(notice);

  window.addEventListener("online", () => (notice.hidden = true));
  window.addEventListener("offline", () => (notice.hidden = false));
}

// ---------- update message ----------
let userAskedForUpdate = false;

function showUpdateNotice(worker) {
  const notice = document.createElement("p");
  notice.className = "app-notice";
  notice.setAttribute("role", "status");
  notice.append("A new version of WordNest is ready. ");

  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn btn-secondary";
  button.textContent = "Reload now";
  button.addEventListener("click", () => {
    userAskedForUpdate = true;
    worker.postMessage({ type: "SKIP_WAITING" });
  });
  notice.append(button);
  noticeBox().append(notice);
}

function watchUpdates(registration) {
  if (registration.waiting && navigator.serviceWorker.controller) {
    showUpdateNotice(registration.waiting);
  }
  registration.addEventListener("updatefound", () => {
    const worker = registration.installing;
    if (!worker) return;
    worker.addEventListener("statechange", () => {
      // "installed" + an existing controller = this is an update, not the first install
      if (worker.state === "installed" && navigator.serviceWorker.controller) showUpdateNotice(worker);
    });
  });
  // reload only when the user clicked the button (not on the very first install)
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (userAskedForUpdate) window.location.reload();
  });
}

// ---------- start ----------
export function initPWA() {
  initOfflineNotice();
  if (!("serviceWorker" in navigator)) return;

  // While you code on localhost the cache would hide your changes, so it stays off.
  // To test offline mode on localhost, open the page with ?sw  (example: index.html?sw)
  const isLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  const forced = new URLSearchParams(window.location.search).has("sw");
  if (isLocal && !forced) return;

  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register("sw.js");
      watchUpdates(registration);
    } catch (error) {
      console.warn("Offline mode unavailable:", error);
    }
  });
}
