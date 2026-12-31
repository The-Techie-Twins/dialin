import { bindings, defineConfig, exports } from "cf/config";
import * as entrypoint from "./src/index.js" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "agent",
		compatibilityDate: "2026-12-17",
		entrypoint,
		observability: {
			enabled: true,
			logs: { enabled: true },
			traces: { enabled: true, headSamplingRate: 0.05 },
			issues: { enabled: true },
		},
		exports: {
			VoiceCallAgent: exports.durableObject({ storage: "sqlite" }),
		},
		env: {
			VoiceCallAgent: bindings.durableObject({
				worker: "agent",
				exportName: "VoiceCallAgent",
			}),
			GEMINI_API_KEY: bindings.secret(),
			NEXT_APP_URL: bindings.secret(),
			WORLD: bindings.text("World"),
		},
	},
});
