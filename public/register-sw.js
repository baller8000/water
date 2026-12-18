"use strict";
const stockSW = "/sw.js";

async function registerSW() {
	if (!navigator.serviceWorker) {
		throw new Error("Service workers are not supported in this browser.");
	}
	await navigator.serviceWorker.register(stockSW);
}
