// Helpers shared by the screenshot flows: browser contexts pointed at the screenshot API through the app's own
// saved settings, waits, scrolling and file names.

import path from "node:path";

export const FIELD = { latitude: -0.95281, longitude: 116.70139, accuracy: 7 };
export const PHONE = { width: 390, height: 844 };
export const DESKTOP = { width: 1440, height: 900 };
export const SETTINGS_KEY = "field-scanner.settings.v1";
export const SAMPLER = "Rina Kartika";
export const COAL_SITE = "demo-coal-pit";
export const ENGLISH = "en";

export const contextFor = async (settings, viewport, locale = ENGLISH, apiUrl = settings.api) => {
	const context = await settings.browser.newContext({
		viewport,
		deviceScaleFactor: 1,
		geolocation: FIELD,
		permissions: ["geolocation"],
		locale: "en-GB",
		timezoneId: "Asia/Jakarta",
	});
	const saved = JSON.stringify({ apiUrl, siteId: COAL_SITE, samplerName: SAMPLER, locale });
	await context.addInitScript(
		({ key, value }) => {
			if (window.localStorage.getItem(key) === null) {
				window.localStorage.setItem(key, value);
			}
		},
		{ key: SETTINGS_KEY, value: saved },
	);
	return context;
};

export const shot = async (settings, page, name) => {
	await page.waitForTimeout(700);
	await page.screenshot({ path: path.join(settings.outDir, name) });
};

export const review = async (settings, page, name) => {
	if (settings.review) {
		await page.waitForTimeout(400);
		await page.screenshot({ path: path.join(settings.review, name) });
	}
};

export const scrollTo = (page, testId) =>
	page
		.getByTestId(testId)
		.first()
		.evaluate((element) => element.scrollIntoView({ block: "start" }));

export const scrollTop = (page) =>
	page.evaluate(() => {
		for (const element of document.querySelectorAll("div")) {
			if (element.scrollTop > 0) {
				element.scrollTop = 0;
			}
		}
	});

export const waitForSample = async (api, sampleId) => {
	for (let attempt = 0; attempt < 60; attempt += 1) {
		const response = await fetch(`${api}/v1/samples/${sampleId}`);
		if (response.ok) {
			return response.json();
		}
		await new Promise((resolve) => setTimeout(resolve, 500));
	}
	throw new Error(`sample ${sampleId} never synced`);
};

export const fillCapture = async (page, settings, values) => {
	if (values.photo) {
		const [chooser] = await Promise.all([
			page.waitForEvent("filechooser"),
			page.getByTestId("choose-photo").click(),
		]);
		await chooser.setFiles(path.join(settings.repoRoot, "fixtures", "demo-photos", values.photo));
		await page.getByTestId("photo-preview").waitFor();
		await page.getByTestId("device-set").waitFor();
	}
	await page.getByTestId("sample-id").fill(values.sampleId);
	await page.getByTestId("pit-block").fill(values.block);
	await page.getByTestId("measure-totalMoisture").fill(values.moisture);
	await page.getByTestId("measure-ash").fill(values.ash);
	await page.getByTestId("measure-volatileMatter").fill(values.volatile);
};
