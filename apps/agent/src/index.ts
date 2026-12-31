import { routeAgentRequest } from 'agents'
export { VoiceCallAgent } from './agent'

interface Env {
  VoiceCallAgent: DurableObjectNamespace;
  GEMINI_API_KEY: string
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		return (
			(await routeAgentRequest(request, env)) ?? new Response("Not Found", { status: 404 })
		)
	},
} satisfies ExportedHandler<Env>;
