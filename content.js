"use strict";

(() => {
	const root = document.documentElement;
	const host = document.createElement("ps-timer");
	const [label, time, note] = ["ps-label", "ps-time", "ps-note"].map((tag) => host.appendChild(document.createElement(tag)));
	host.popover = "manual";
	note.textContent = "Your break starts when this timer ends.";

	let cfg;
	let interval = null;
	let blocked = false;

	const listed = () => cfg.sites.some((s) => location.hostname === s || location.hostname.endsWith(`.${s}`));
	const pause = (media) => media.pause();

	function pauseShadowed(tree) {
		for (const el of tree.querySelectorAll("*")) {
			if (el instanceof HTMLMediaElement) pause(el);
			if (el.openOrClosedShadowRoot) pauseShadowed(el.openOrClosedShadowRoot);
		}
	}

	function setBlocked(on) {
		if (on === blocked) return;
		blocked = on;
		root.toggleAttribute("data-ps-block", on);
		if (on) pauseShadowed(document);
		else if (document.body) document.body.inert = false;
	}

	function stop() {
		clearInterval(interval);
		interval = null;
		setBlocked(false);
		host.remove();
	}

	function tick() {
		const now = Date.now();
		const state = advance(cfg.state, cfg, now, !document.hidden);
		if (state !== cfg.state) {
			cfg.state = state;
			browser.storage.local.set({ state }).catch((err) => console.warn("Pomodoro Socials:", err));
		}
		const onBreak = state?.phase === "break";
		setBlocked(!onBreak);
		// CLAUDE: some sites rewrite <html>, so both the attribute and the element are re-asserted.
		root.toggleAttribute("data-ps-block", blocked);
		if (!host.isConnected) root.append(host);
		if (!host.matches(":popover-open")) host.showPopover();
		host.dataset.mode = onBreak ? "break" : "work";
		label.textContent = onBreak ? cfg.breakLabel : cfg.workLabel;
		time.textContent = clock(state ? state.endsAt - now : cfg.workMinutes * MINUTE);
		if (blocked) {
			document.querySelectorAll("video, audio").forEach(pause);
			if (document.body) document.body.inert = true;
			if (document.fullscreenElement) document.exitFullscreen().catch((err) => console.debug("Pomodoro Socials:", err));
		}
	}

	function refresh() {
		if (!listed()) return stop();
		interval ??= setInterval(tick, 500);
		tick();
	}

	async function load() {
		cfg = await browser.storage.local.get(DEFAULTS);
		refresh();
	}

	document.addEventListener("play", (e) => {
		if (blocked) pause(e.target);
	}, true);
	document.addEventListener("visibilitychange", () => cfg && refresh());
	// CLAUDE: reopening the popover puts it back above a fullscreen element.
	document.addEventListener("fullscreenchange", () => {
		if (interval === null || !host.matches(":popover-open")) return;
		host.hidePopover();
		host.showPopover();
	});
	browser.storage.onChanged.addListener((changes, area) => {
		if (area !== "local" || !cfg) return;
		for (const [key, { newValue }] of Object.entries(changes)) cfg[key] = newValue ?? DEFAULTS[key];
		refresh();
	});
	load().catch((err) => console.warn("Pomodoro Socials:", err));
})();
