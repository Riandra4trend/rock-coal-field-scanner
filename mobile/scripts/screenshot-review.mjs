// Review-only frames (written to REVIEW_DIR with --review, never to docs/screenshots): an assayed coal sample,
// the error state with the server down, and the main screens in Bahasa Indonesia.

import { CAPTURED_ID } from "./screenshot-flows.mjs";
import { COAL_SITE, contextFor, DESKTOP, PHONE, review, scrollTo } from "./screenshot-support.mjs";

const INDONESIAN = "id";
const UNREACHABLE_API = "http://127.0.0.1:9";

const assayedSample = async (settings) => {
	const listing = await (await fetch(`${settings.api}/v1/samples?site_id=${COAL_SITE}`)).json();
	return listing.items.find((item) => item.status === "assayed" && item.gar_kcal_per_kg).sample_id;
};

const assayedFrames = async (settings) => {
	const context = await contextFor(settings, PHONE);
	const page = await context.newPage();
	await page.goto(`${settings.web}/samples/${await assayedSample(settings)}`);
	await page.getByTestId("lab-card").waitFor();
	await scrollTo(page, "coal-card");
	await review(settings, page, "assayed-coal.png");
	await scrollTo(page, "lab-card");
	await review(settings, page, "assayed-lab.png");
	await context.close();
};

const offlineFrame = async (settings) => {
	const context = await contextFor(settings, DESKTOP, "en", UNREACHABLE_API);
	const page = await context.newPage();
	await page.goto(`${settings.web}/lab`);
	await page.getByRole("alert").first().waitFor();
	await review(settings, page, "lab-offline.png");
	await context.close();
};

const indonesianFrames = async (settings) => {
	const phone = await contextFor(settings, PHONE, INDONESIAN);
	const page = await phone.newPage();
	await page.goto(`${settings.web}/`);
	await page.getByTestId("capture-screen").waitFor();
	await review(settings, page, "id-capture.png");
	await page.goto(`${settings.web}/samples/${CAPTURED_ID}`);
	await page.getByTestId("coal-card").waitFor();
	await review(settings, page, "id-result-top.png");
	await scrollTo(page, "coal-card");
	await review(settings, page, "id-result-coal.png");
	await phone.close();
	const desktop = await contextFor(settings, DESKTOP, INDONESIAN);
	const lab = await desktop.newPage();
	await lab.goto(`${settings.web}/lab`);
	await lab.getByTestId("drift-card").waitFor();
	await review(settings, lab, "id-lab.png");
	await desktop.close();
};

export const reviewFrames = async (settings) => {
	await assayedFrames(settings);
	await offlineFrame(settings);
	await indonesianFrames(settings);
};
