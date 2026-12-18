const CDN_BASE = ["https:/", "cdn.jsdelivr.net", "npm", "@mercuryworkshop", "scramjet@latest", "dist"].join("/");
importScripts(CDN_BASE + "/scramjet.all.js");

const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();

self.addEventListener("fetch", (event) => {
	event.respondWith((async () => {
		await scramjet.loadConfig();
		if (scramjet.route(event)) return await scramjet.fetch(event);
		return await fetch(event.request);
	})());
});

