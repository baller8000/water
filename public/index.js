"use strict";
const form = document.getElementById("sj-form");
const address = document.getElementById("sj-address");
const statusEl = document.getElementById("status");
const homeEl = document.getElementById("home");
const frameWrap = document.getElementById("frame-wrap");

const CDN_BASE = ["https:/", "cdn.jsdelivr.net", "npm", "@mercuryworkshop", "scramjet@latest", "dist"].join("/");

let scramjet = null;
let connection = null;
let activeFrame = null;

function loadScript(src) {
	return new Promise((resolve, reject) => {
		const s = document.createElement("script");
		s.src = src;
		s.onload = resolve;
		s.onerror = () => reject(new Error("Failed to load " + src));
		document.head.appendChild(s);
	});
}

function formatInput(input) {
	const trimmed = input.trim();
	if (/^https?:\/\//i.test(trimmed)) return trimmed;
	if (!trimmed.includes(" ") && trimmed.includes(".")) return "https://" + trimmed;
	return ["https:/", "duckduckgo.com", "?q=" + encodeURIComponent(trimmed)].join("/");
}

async function pickWorkingWisp() {
	const servers = [
		["wss:/", "anura.pro", ""].join("/"),
		["wss:/", "wisp.mercurywork.shop", ""].join("/"),
		["wss:/", "wisp.rhw.one", ""].join("/"),
		["wss:/", "nebulaproxy.io", "wisp", ""].join("/")
	];
	for (const url of servers) {
		const ok = await new Promise((resolve) => {
			try {
				const ws = new WebSocket(url);
				const t = setTimeout(() => { ws.close(); resolve(false); }, 2500);
				ws.onopen = () => { clearTimeout(t); ws.close(); resolve(true); };
				ws.onerror = () => { clearTimeout(t); resolve(false); };
			} catch { resolve(false); }
		});
		if (ok) return url;
	}
	return servers[0];
}

form.addEventListener("submit", async (e) => {
	e.preventDefault();
	if (!address.value.trim()) return;

	try {
		if (!scramjet) {
			statusEl.textContent = "Loading Scramjet...";
			await loadScript(CDN_BASE + "/scramjet.all.js");
			const { ScramjetController } = $scramjetLoadController();
			scramjet = new ScramjetController({
				files: {
					wasm: CDN_BASE + "/scramjet.wasm.wasm",
					all: CDN_BASE + "/scramjet.all.js",
					sync: CDN_BASE + "/scramjet.sync.js",
				},
			});
			scramjet.init();
			connection = new BareMux.BareMuxConnection("/baremux/worker.js");
		}

		statusEl.textContent = "Starting worker...";
		await navigator.serviceWorker.register("/uv/sw.js", { scope: "/" });
		await navigator.serviceWorker.ready;

		statusEl.textContent = "Connecting Wisp...";
		const wispUrl = await pickWorkingWisp();
		await connection.setTransport("/epoxy/index.mjs", [{ wisp: wispUrl }]);

		const target = formatInput(address.value);
		statusEl.textContent = "Loading...";

		if (!activeFrame) {
			activeFrame = scramjet.createFrame();
			frameWrap.appendChild(activeFrame.frame);
			homeEl.style.display = "none";
			frameWrap.style.display = "block";
		}
		activeFrame.go(target);
		statusEl.textContent = "Connected";
	} catch (err) {
		statusEl.textContent = "Error: " + err.message;
		console.error(err);
	}
});

document.getElementById("btn-back").onclick = () => activeFrame && activeFrame.back();
document.getElementById("btn-fwd").onclick = () => activeFrame && activeFrame.forward();
document.getElementById("btn-reload").onclick = () => activeFrame && activeFrame.reload();
