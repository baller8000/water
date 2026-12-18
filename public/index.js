"use strict";

// CHANGE THIS to your Wisp server (must be wss://, hosted outside static Cloudflare)
const WISP_URL = "wss://YOUR-WISP-SERVER.example.com/wisp/";

const form = document.getElementById("uv-form");
const address = document.getElementById("uv-address");
const statusEl = document.getElementById("status");
const home = document.getElementById("home");
const frameWrap = document.getElementById("frame-wrap");

let frame = null;
const connection = new BareMux.BareMuxConnection("/baremux/worker.js");

function toUrl(input) {
  input = input.trim();
  try {
    return new URL(input).toString();
  } catch {}
  try {
    const url = new URL("http://" + input);
    if (url.hostname.includes(".")) return url.toString();
  } catch {}
  return "https://duckduckgo.com/?q=" + encodeURIComponent(input);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  statusEl.textContent = "Loading...";

  try {
    await registerSW();
  } catch (err) {
    statusEl.textContent = "Service worker failed";
    console.error(err);
    return;
  }

  try {
    if ((await connection.getTransport()) !== "/epoxy/index.mjs") {
      await connection.setTransport("/epoxy/index.mjs", [{ wisp: WISP_URL }]);
    }
  } catch (err) {
    statusEl.textContent = "Transport failed";
    console.error(err);
    return;
  }

  const url = toUrl(address.value);

  if (!frame) {
    frame = document.createElement("iframe");
    frameWrap.appendChild(frame);
    frame.addEventListener("load", () => {
      statusEl.textContent = "Ready";
    });
  }

  home.style.display = "none";
  frameWrap.style.display = "block";
  frame.src = __uv$config.prefix + __uv$config.encodeUrl(url);
});

document.getElementById("btn-back").addEventListener("click", () => {
  try { frame.contentWindow.history.back(); } catch {}
});
document.getElementById("btn-fwd").addEventListener("click", () => {
  try { frame.contentWindow.history.forward(); } catch {}
});
document.getElementById("btn-reload").addEventListener("click", () => {
  try { frame.contentWindow.location.reload(); } catch {}
});
