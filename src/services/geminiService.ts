import {
  askLlmMentor,
  getDefaultConfigForProvider,
  LlmMentorError,
  parseMentorResponse,
} from './llmProviderService';
import type { ConversationTurn, MentorResponse } from '../types/mentor';

export { LlmMentorError as GeminiMentorError, parseMentorResponse };

export interface AskMentorParams {
  apiKey: string;
  userMessage: string;
  currentCode: string;
  history?: ConversationTurn[];
  model?: string;
  signal?: AbortSignal;
}

export async function askGeminiMentor({
  apiKey,
  userMessage,
  currentCode,
  history = [],
  model,
  signal,
}: AskMentorParams): Promise<MentorResponse> {
  const defaults = getDefaultConfigForProvider('gemini');
  return askLlmMentor({
    config: {
      ...defaults,
      apiKey,
      model: model?.trim() || defaults.model,
    },
    userMessage,
    currentCode,
    history,
    signal,
  });
}
