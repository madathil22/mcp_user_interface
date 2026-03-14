export type ChatRole = 'user' | 'assistant';

export type ChatResultValue =
  | string
  | number
  | boolean
  | null
  | ChatResultValue[]
  | { [key: string]: ChatResultValue };

export type ChatResult = { [key: string]: ChatResultValue } | null;

export type ChatMessage = {
  role: ChatRole;
  content: string;
  intent?: string | null;
  result?: ChatResult;
};

export type ChatApiRequest = {
  message: string;
};

export type ChatApiResponse = {
  intent?: string | null;
  reply?: string | null;
  result?: ChatResult;
};
