import { Place } from '../types';
import {
  ConversationContext,
  createInitialConversationContext,
  LokaSmartResponse,
  processLokaSmartQuery,
} from './lokaSmartEngine';
import { getCachedLokaSmartConfig, LokaSmartConfig } from './lokaSmartConfig';

export interface AiResponse extends LokaSmartResponse {}

export { createInitialConversationContext };
export type { ConversationContext, LokaSmartResponse };

export async function askLokaAi(
  userQuery: string,
  availablePlaces: Place[],
  context: ConversationContext = createInitialConversationContext(),
  config?: LokaSmartConfig
): Promise<AiResponse> {
  const activeConfig = config || getCachedLokaSmartConfig();
  return processLokaSmartQuery(userQuery, availablePlaces, context, activeConfig);
}

export const askJakitaAi = askLokaAi;
