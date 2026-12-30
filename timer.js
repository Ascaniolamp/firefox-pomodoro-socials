"use strict";

const DEFAULTS = {
	workLabel: "Work",
	workMinutes: 25,
	breakLabel: "Break",
	breakMinutes: 5,
	sites: [
		"9gag.com", "bsky.app", "facebook.com", "instagram.com", "linkedin.com",
		"mastodon.social", "pinterest.com", "reddit.com", "snapchat.com", "threads.com",
		"threads.net", "tiktok.com", "tumblr.com", "twitch.tv", "twitter.com", "x.com",
		"youtube.com",
	],
	state: null,
};

const MINUTE = 60000;

// CLAUDE: a break only starts while a social page is visible, so it is never spent unseen.
function advance(state, cfg, now, visible) {
	const work = cfg.workMinutes * MINUTE;
	if (state?.phase === "break") {
		if (now < state.endsAt) return state;
		state = { phase: "work", endsAt: state.endsAt + work };
	}
	if (!visible) return state;
	if (!state) return { phase: "work", endsAt: now + work };
	if (now >= state.endsAt) return { phase: "break", endsAt: now + cfg.breakMinutes * MINUTE };
	return state;
}

function clock(ms) {
	const s = Math.max(0, Math.ceil(ms / 1000));
	return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
