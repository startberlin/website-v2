// Opens START Run in the page's full-screen overlay. The game module loads on
// first open and is mounted fresh on every open, then destroyed on close.
import type { StartRunApi, StartRunOptions } from 'virtual:start-run';

type GameModule = typeof import('virtual:start-run');

const PHONE_PORTRAIT = '(orientation: portrait) and (max-width: 599.98px)';

const overlay = document.querySelector<HTMLElement>('[data-start-run-overlay]');
if (overlay) setUp(overlay);

function setUp(overlay: HTMLElement) {
	// The overlay must not sit inside <main>, which becomes inert while it is open.
	document.body.append(overlay);

	const stage = overlay.querySelector<HTMLElement>('[data-start-run-stage]')!;
	const status = overlay.querySelector<HTMLElement>('[data-start-run-status]')!;
	const rotate = overlay.querySelector<HTMLElement>('[data-start-run-rotate]')!;
	const controls = overlay.querySelector<HTMLElement>('[data-start-run-controls]')!;
	const controlsHome = controls.parentElement!;
	// Close stays in the bar; the skip control returns in front of it.
	const controlsNext = controls.nextElementSibling;
	const phonePortrait = window.matchMedia(PHONE_PORTRAIT);
	const data = overlay.dataset;
	const options: StartRunOptions = {
		// Skip: the game shows it at the top of its answer column during a run.
		controls,
		applyUrl: data.applyUrl,
		applicationsOpen: data.applicationsOpen === 'true',
		batchNote: data.batchNote,
		// Result links navigate on their own; links to this page's sections are handled below.
		resultCta: data.resultHref && data.resultLabel ? { label: data.resultLabel, href: data.resultHref } : undefined,
		onResult: () => { overlay.dataset.result = ''; },
	};

	let gameModule: Promise<GameModule> | undefined;
	let api: StartRunApi | undefined;
	let root: HTMLElement | undefined;
	let isOpen = false;
	let mounting = false;
	let trigger: HTMLElement | undefined;
	let historyEntry = false;
	let afterClose: (() => void) | undefined;
	let inertBefore = new Map<HTMLElement, boolean>();
	let overflowBefore = { html: '', body: '' };

	const showStatus = (text: string | null) => {
		status.hidden = text === null;
		status.textContent = text ?? '';
	};

	const setBackgroundInert = (inert: boolean) => {
		if (inert) {
			inertBefore = new Map();
			for (const element of document.body.children) {
				if (element === overlay || !(element instanceof HTMLElement)) continue;
				inertBefore.set(element, element.inert);
				element.inert = true;
			}
		} else {
			for (const [element, before] of inertBefore) element.inert = before;
			inertBefore.clear();
		}
	};

	const lockScroll = (lock: boolean) => {
		const html = document.documentElement.style;
		const body = document.body.style;
		if (lock) {
			overflowBefore = { html: html.overflow, body: body.overflow };
			html.overflow = 'hidden';
			body.overflow = 'hidden';
		} else {
			html.overflow = overflowBefore.html;
			body.overflow = overflowBefore.body;
		}
	};

	const mount = async () => {
		if (api || mounting) return;
		mounting = true;
		showStatus('Loading START Run…');
		try {
			gameModule ??= import('virtual:start-run');
			const game = await gameModule;
			if (!isOpen) return;
			root = document.createElement('div');
			root.className = 'start-run-overlay__game';
			// The game reads keys only while focus is inside its root.
			root.tabIndex = -1;
			stage.append(root);
			api = game.createStartRun(root, options);
			showStatus(null);
			if (phonePortrait.matches) api.pause?.();
			else focusGame();
		} catch (error) {
			gameModule = undefined;
			console.error(error);
			showStatus('START Run could not be loaded. Check your connection and try again.');
		} finally {
			mounting = false;
		}
	};

	// Only take focus from the dialog itself, never from a control the visitor chose.
	function focusGame() {
		const active = document.activeElement;
		if (root && (active === overlay || active === document.body || !overlay.contains(active))) root.focus({ preventScroll: true });
	}

	// The skip control belongs in the top bar whenever the game cannot show it.
	const restoreControls = () => {
		if (controls.parentElement !== controlsHome) controlsHome.insertBefore(controls, controlsNext);
	};

	const unmount = () => {
		try {
			api?.destroy?.();
		} catch (error) {
			console.error(error);
		}
		restoreControls();
		root?.replaceChildren();
		root?.remove();
		api = undefined;
		root = undefined;
	};

	// Phones held upright get the rotate notice instead of the game.
	const updateOrientation = () => {
		if (!isOpen) return;
		const upright = phonePortrait.matches;
		overlay.toggleAttribute('data-rotate', upright);
		rotate.hidden = !upright;
		if (upright) {
			api?.pause?.();
			restoreControls();
		} else if (api) {
			api.resume?.();
			requestAnimationFrame(() => api?.fit?.());
			focusGame();
		} else {
			void mount();
		}
	};

	const open = (from: HTMLElement) => {
		if (isOpen) return;
		isOpen = true;
		trigger = from;
		overlay.hidden = false;
		setBackgroundInert(true);
		lockScroll(true);
		history.pushState({ startRun: true }, '');
		historyEntry = true;
		overlay.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
		overlay.focus({ preventScroll: true });
		updateOrientation();
	};

	const returnFocus = () => {
		if (trigger?.isConnected && trigger.getClientRects().length) trigger.focus({ preventScroll: true });
		trigger = undefined;
	};

	/** Hides the overlay now; `then` (or the focus return) runs once the history entry is gone. */
	function close(then?: () => void) {
		if (!isOpen) return;
		isOpen = false;
		unmount();
		showStatus(null);
		overlay.hidden = true;
		overlay.removeAttribute('data-rotate');
		delete overlay.dataset.result;
		rotate.hidden = true;
		if (document.fullscreenElement === overlay) document.exitFullscreen().catch(() => {});
		setBackgroundInert(false);
		lockScroll(false);
		const finish = then ?? returnFocus;
		if (historyEntry) {
			// Going back restores the page's scroll position, so focus moves afterwards.
			historyEntry = false;
			afterClose = finish;
			history.back();
			setTimeout(runAfterClose, 500);
		} else {
			// Closed by Back: focus moves once the browser has finished the traversal.
			setTimeout(finish, 50);
		}
	}

	function runAfterClose() {
		const next = afterClose;
		afterClose = undefined;
		next?.();
	}

	const goToSection = (id: string) => () => {
		const target = document.getElementById(id);
		if (!target) return returnFocus();
		trigger = undefined;
		if (!target.matches('a[href], button, input, select, textarea, [tabindex]')) target.tabIndex = -1;
		const smooth = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
		target.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' });
		target.focus({ preventScroll: true });
	};

	window.addEventListener('popstate', () => {
		// Chromium ignores focus() until a same-document traversal has settled.
		if (afterClose) {
			setTimeout(runAfterClose, 50);
		} else if (isOpen) {
			historyEntry = false;
			close();
		}
	});

	document.addEventListener('keydown', (event) => {
		// The game stops Escape itself while its result sheet is open.
		if (event.key === 'Escape' && isOpen && !event.defaultPrevented) close();
	});

	overlay.querySelectorAll('[data-start-run-close]').forEach((button) => {
		button.addEventListener('click', () => close());
	});

	// Closed round: skipping leads to the page's departments. Open round: the skip
	// controls are plain links to the application form.
	overlay.querySelectorAll<HTMLElement>('button[data-start-run-skip]').forEach((button) => {
		button.addEventListener('click', () => close(goToSection(data.skipTarget ?? 'departments')));
	});

	// Links to a section of this page (such as the newsletter) close the game first.
	overlay.addEventListener('click', (event) => {
		// "Drive again" starts a new run: bring back the skip control and keep focus in the game.
		if ((event.target as Element).closest('[data-act="restart"]')) {
			delete overlay.dataset.result;
			requestAnimationFrame(focusGame);
			return;
		}
		const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
		if (!link || event.defaultPrevented) return;
		const url = new URL(link.href, location.href);
		if (!url.hash || url.origin !== location.origin || url.pathname !== location.pathname) return;
		event.preventDefault();
		close(goToSection(decodeURIComponent(url.hash.slice(1))));
	});

	phonePortrait.addEventListener('change', updateOrientation);
	// Behind the rotate notice the stage has no size to fit to.
	window.addEventListener('resize', () => {
		if (isOpen && !phonePortrait.matches) api?.fit?.();
	});
	// The stage also changes size without a window resize, e.g. when the skip control
	// leaves the top bar for the game's answer column.
	new ResizeObserver(() => {
		if (isOpen && !phonePortrait.matches) api?.fit?.();
	}).observe(stage);

	document.querySelectorAll<HTMLElement>('[data-start-run-open]').forEach((element) => {
		element.hidden = false;
		element.addEventListener('click', (event) => {
			// Let modified clicks on a link open it as usual.
			if (event instanceof MouseEvent && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)) return;
			event.preventDefault();
			open(element);
		});
	});
}
