"use strict";

// CLAUDE: the sound lives here because it must play with no social tab open, and pages block autoplay.
let lastChime = 0;

function chime(notes) {
	if (Date.now() - lastChime < 2000) return;
	lastChime = Date.now();
	const audio = new AudioContext();
	notes.forEach((frequency, i) => {
		const at = audio.currentTime + i * 0.18;
		const oscillator = audio.createOscillator();
		const gain = audio.createGain();
		oscillator.frequency.value = frequency;
		gain.gain.setValueAtTime(0.3, at);
		gain.gain.exponentialRampToValueAtTime(0.001, at + 0.5);
		oscillator.connect(gain).connect(audio.destination);
		oscillator.start(at);
		oscillator.stop(at + 0.5);
	});
	setTimeout(() => audio.close(), 1500);
}

// CLAUDE: alarms are named after their deadline and never cleared, so a content script moving to the next phase cannot cancel a pending sound.
function schedule(state) {
	if (state && state.endsAt > Date.now()) browser.alarms.create(`${state.phase}:${state.endsAt}`, { when: state.endsAt });
}

browser.alarms.onAlarm.addListener(async ({ name }) => {
	const ended = name.split(":")[0];
	chime(ended === "work" ? [523, 659, 784] : [784, 659, 523]);
	if (ended !== "break") return;
	const cfg = await browser.storage.local.get(DEFAULTS);
	const state = advance(cfg.state, cfg, Date.now(), false);
	if (state !== cfg.state) await browser.storage.local.set({ state });
});

browser.storage.onChanged.addListener((changes, area) => {
	if (area === "local" && changes.state) schedule(changes.state.newValue);
});

// CLAUDE: alarms do not survive a browser restart.
const restore = async () => schedule((await browser.storage.local.get(DEFAULTS)).state);
browser.runtime.onStartup.addListener(restore);
browser.runtime.onInstalled.addListener(restore);
