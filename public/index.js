"use strict";
const form = document.getElementById("sj-form");
const address = document.getElementById("sj-address");
const error = document.getElementById("sj-error");
const errorCode = document.getElementById("sj-error-code");

const { ScramjetController } = $scramjetLoadController();

const scramjet = new ScramjetController({
	files: {
		wasm: "/scram/scramjet.wasm.wasm",
		all: "/scram/scramjet.all.js",
		sync: "/scram/scramjet.sync.js",
	},
});

scramjet.init();

const connection = new BareMux.BareMuxConnection("/baremux/worker.js");

form.addEventListener("submit", async (event) => {
	event.preventDefault();

	try {
		await registerSW();
	} catch (err) {
		error.textContent = "Failed to register service worker.";
		errorCode.textContent = err.toString();
		throw err;
	}

	const ddgTemplate = "https://duckduckgo" + ".com/?q=%s";
	const url = search(address.value, ddgTemplate);

	// Primary public Wisp server (if this one times out in F12 Console, swap to "wss://wisp." + "rhw.one/")
	let wispUrl = "wss://anura" + ".pro/";

	if ((await connection.getTransport()) !== "/libcurl/index.mjs") {
		await connection.setTransport("/libcurl/index.mjs", [
			{ websocket: wispUrl },
		]);
	}

	const frame = scramjet.createFrame();
	frame.frame.id = "sj-frame";
	frame.frame.style.cssText =
		"position:fixed;top:0;left:0;width:100%;height:100%;border:none;z-index:9999;background:#fff;";
	document.body.appendChild(frame.frame);
	frame.go(url);
});
