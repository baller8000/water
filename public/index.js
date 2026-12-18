"use strict";
const form = document.getElementById("sj-form");
const address = document.getElementById("sj-address");
const statusEl = document.getElementById("status");
const homeEl = document.getElementById("home");
const frameWrap = document.getElementById("frame-wrap");

let scramjet = null;
let connection = null;
let activeFrame = null;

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
			if (typeof $scramjetLoadController !== "function") {
				throw new Error("scramjet.all.js not loaded yet — wait for Cloudflare deploy");
			}
			const { ScramjetController } = $scramjetLoadController();
			scramjet = new ScramjetController({
				files: {
					wasm: "/scram/scramjet.wasm.wasm",
					all: "/scram/scramjet.all.js",
					sync: "/scram/scramjet.sync.js",
				},
			});
			scramjet.init();
			connection = new BareMux.BareMuxConnection("/baremux/worker.js");
		}

		statusEl.textContent = "Starting worker...";
		await navigator.serviceWorker.register("/sw.js");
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
