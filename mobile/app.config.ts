import type { ConfigContext, ExpoConfig } from "expo/config";
import rootPackage from "../package.json";

const APP = {
	NAME: "Field Scanner",
	SLUG: "rock-coal-field-scanner",
	SCHEME: "fieldscanner",
	BUNDLE: "id.weaveward.fieldscanner",
	BACKGROUND: "#fafaf9",
} as const;

const PERMISSION = {
	CAMERA: "Field Scanner uses the camera to photograph samples and scan sample labels.",
	PHOTOS: "Field Scanner reads photos you choose to attach to a sample.",
	LOCATION: "Field Scanner records where each sample was taken.",
} as const;

const config = (context: ConfigContext): ExpoConfig => ({
	...context.config,
	name: APP.NAME,
	slug: APP.SLUG,
	version: rootPackage.version,
	scheme: APP.SCHEME,
	orientation: "portrait",
	icon: "./assets/icon.png",
	userInterfaceStyle: "light",
	backgroundColor: APP.BACKGROUND,
	ios: { supportsTablet: true, bundleIdentifier: APP.BUNDLE },
	android: {
		package: APP.BUNDLE,
		adaptiveIcon: {
			backgroundColor: APP.BACKGROUND,
			foregroundImage: "./assets/android-icon-foreground.png",
			backgroundImage: "./assets/android-icon-background.png",
			monochromeImage: "./assets/android-icon-monochrome.png",
		},
	},
	web: { favicon: "./assets/favicon.png", bundler: "metro", output: "single" },
	plugins: [
		"expo-router",
		"expo-sqlite",
		"expo-font",
		["expo-camera", { cameraPermission: PERMISSION.CAMERA, barcodeScannerEnabled: true }],
		["expo-image-picker", { photosPermission: PERMISSION.PHOTOS, cameraPermission: PERMISSION.CAMERA }],
		["expo-location", { locationWhenInUsePermission: PERMISSION.LOCATION }],
	],
});

export default config;
