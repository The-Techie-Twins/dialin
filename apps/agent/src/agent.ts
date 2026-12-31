import {generateText, streamText} from 'ai'
import { Agent } from 'agents';
import { createGoogleGenerativeAI} from '@ai-sdk/google'

interface Env {
    GEMINI_API_KEY: string;
}

export class VoiceCallAgent extends Agent<Env> {
    async onRequest(request: Request) : Promise<Response> {
        if (request.method === 'POST') {

            const {message} = await request.json<{message: string}>();

            const google = createGoogleGenerativeAI({apiKey: this.env.GEMINI_API_KEY})
            const {text} = await generateText({
                model: google('gemini-flash-lite-latest'),
                prompt: message,
            })
            return Response.json({text})
        }

    return new Response ('Please send a POST request', {status: 405})
    }
}