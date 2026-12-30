"use strict";

const form = document.querySelector("form");
const fields = form.elements;
const message = document.getElementById("status");

function hostname(line) {
	try {
		return new URL(line.includes("://") ? line : `https://${line}`).hostname.replace(/^www\./, "");
	} catch (err) {
		console.debug("Invalid site:", line, err);
		return null;
	}
}

async function showNow() {
	const cfg = await browser.storage.local.get(DEFAULTS);
	const now = Date.now();
	const state = advance(cfg.state, cfg, now, false);
	let text = "The timer starts when you open a social site.";
	if (state?.phase === "break") text = `${cfg.breakLabel}: ${clock(state.endsAt - now)} left`;
	else if (state && now < state.endsAt) text = `${cfg.workLabel}: ${clock(state.endsAt - now)} left`;
	else if (state) text = `${cfg.breakLabel} ready: open a social site.`;
	document.getElementById("now").textContent = text;
}

async function fill() {
	const cfg = await browser.storage.local.get(DEFAULTS);
	for (const key of ["workLabel", "workMinutes", "breakLabel", "breakMinutes"]) fields[key].value = cfg[key];
	fields.sites.value = cfg.sites.join("\n");
}

form.addEventListener("submit", async (e) => {
	e.preventDefault();
	const lines = fields.sites.value.split("\n").map((l) => l.trim()).filter(Boolean);
	const invalid = lines.filter((l) => hostname(l) === null);
	if (invalid.length) {
		message.textContent = `Not a valid site: ${invalid.join(", ")}`;
		return;
	}
	await browser.storage.local.set({
		workLabel: fields.workLabel.value.trim() || DEFAULTS.workLabel,
		workMinutes: Number(fields.workMinutes.value),
		breakLabel: fields.breakLabel.value.trim() || DEFAULTS.breakLabel,
		breakMinutes: Number(fields.breakMinutes.value),
		sites: [...new Set(lines.map(hostname))],
	});
	await fill();
	message.textContent = "Saved. New durations apply from the next phase.";
});

fill();
showNow();
setInterval(showNow, 500);
