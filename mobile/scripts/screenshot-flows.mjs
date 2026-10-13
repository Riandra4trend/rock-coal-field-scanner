// The five screenshot flows. Each opens its own browser context, so device storage starts empty.

import {
	contextFor,
	DESKTOP,
	fillCapture,
	PHONE,
	review,
	scrollTo,
	scrollTop,
	shot,
	waitForSample,
} from "./screenshot-support.mjs";

export const CAPTURED_ID = "CP-26-0190";
const CAPTURE = {
	photo: "coal_high_rank-5.jpg",
	sampleId: CAPTURED_ID,
	block: "PB-05",
	moisture: "29.4",
	ash: "4.6",
	volatile: "33.9",
};
const QUEUED = [
	{
		photo: "coal_low_rank-2.jpg",
		sampleId: "CP-26-0191",
		block: "PB-06",
		moisture: "35.2",
		ash: "6.1",
		volatile: "30.4",
	},
	{ photo: "claystone-2.jpg", sampleId: "CP-26-0192", block: "PB-06", moisture: "", ash: "", volatile: "" },
	{
		photo: "coal_high_rank-3.jpg",
		sampleId: "CP-26-0193",
		block: "PB-05",
		moisture: "24.9",
		ash: "3.8",
		volatile: "34.6",
	},
];

export const captureFlow = async (settings) => {
	const context = await contextFor(settings, PHONE);
	const page = await context.newPage();
	await page.goto(`${settings.web}/`);
	await page.getByTestId("capture-screen").waitFor();
	await fillCapture(page, settings, CAPTURE);
	await page.getByTestId("gps-position").waitFor();
	await scrollTop(page);
	await shot(settings, page, "01-capture-sample.png");
	await scrollTo(page, "measurements-card");
	await review(settings, page, "capture-measurements.png");
	await page.getByTestId("save-sample").click();
	await page.getByTestId("saved-notice").waitFor();
	await waitForSample(settings.api, CAPTURED_ID);
	await page.getByTestId("open-saved").click();
	await page.getByTestId("coal-card").waitFor();
	await review(settings, page, "result-phone-top.png");
	await scrollTo(page, "coal-card");
	await review(settings, page, "result-phone-coal.png");
	await context.close();
};

export const resultFlow = async (settings) => {
	const context = await contextFor(settings, DESKTOP);
	const page = await context.newPage();
	await page.goto(`${settings.web}/samples/${CAPTURED_ID}`);
	await page.getByTestId("coal-card").waitFor();
	await page.getByTestId("rank-card").waitFor();
	await page.getByTestId("result-photo").waitFor();
	await shot(settings, page, "02-screening-result.png");
	await scrollTo(page, "rank-card");
	await review(settings, page, "result-desktop-rank.png");
	await context.close();
};

export const queueFlow = async (settings) => {
	const context = await contextFor(settings, PHONE);
	const page = await context.newPage();
	await page.route("**/v1/samples", (route) =>
		route.request().method() === "POST" ? route.abort("internetdisconnected") : route.continue(),
	);
	await page.goto(`${settings.web}/`);
	await page.getByTestId("capture-screen").waitFor();
	for (const values of QUEUED) {
		await fillCapture(page, settings, values);
		await page.getByTestId("save-sample").click();
		await page.getByTestId("saved-notice").waitFor();
		await page.waitForTimeout(700);
	}
	await page.goto(`${settings.web}/samples`);
	await page.getByTestId("samples-screen").waitFor();
	await page.getByTestId("chip-waiting").first().waitFor();
	await page.getByTestId(`sample-row-${CAPTURED_ID}`).waitFor();
	await shot(settings, page, "03-sync-queue.png");
	await page.goto(`${settings.web}/settings`);
	await page.getByTestId("settings-screen").waitFor();
	await review(settings, page, "settings-phone.png");
	await context.close();
};

export const labFlow = async (settings) => {
	const context = await contextFor(settings, DESKTOP);
	const page = await context.newPage();
	await page.goto(`${settings.web}/lab`);
	await page.getByTestId("drift-card").waitFor();
	await page.getByTestId("residual-chart").locator("svg").waitFor();
	await shot(settings, page, "04-lab-reconciliation.png");
	await scrollTo(page, "calibration-list");
	await review(settings, page, "lab-lower.png");
	await context.close();
};

const pickMineralSample = async (api) => {
	const list = await (await fetch(`${api}/v1/samples?site_id=demo-prospect`)).json();
	const details = await Promise.all(
		list.items.map(async (item) => (await fetch(`${api}/v1/samples/${item.sample_id}`)).json()),
	);
	const raised = (view, element) =>
		view.xrf?.flags.some((flag) => flag.element === element && ["indicative", "strong"].includes(flag.level));
	const score = (view) =>
		(raised(view, "Au") ? 4 : 0) + (view.xrf?.flags.some((flag) => flag.note) ? 2 : 0) + (view.lab ? 1 : 0);
	return details.sort((left, right) => score(right) - score(left))[0].sample_id;
};

export const mineralFlow = async (settings) => {
	const sampleId = await pickMineralSample(settings.api);
	const context = await contextFor(settings, PHONE);
	const page = await context.newPage();
	await page.goto(`${settings.web}/samples/${sampleId}`);
	await page.getByTestId("mineral-card").waitFor();
	await page.getByTestId("result-photo").waitFor();
	await review(settings, page, "mineral-top.png");
	await scrollTo(page, "mineral-card");
	await shot(settings, page, "05-mineral-flags.png");
	await scrollTo(page, "lab-card");
	await review(settings, page, "mineral-lab.png");
	await context.close();
};
