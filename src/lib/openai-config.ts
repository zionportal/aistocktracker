import "server-only";

export const OPENAI_API_KEY = process.env.OPENAI_API_KEY ?? "";

export const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1";
export const OPENAI_MODEL = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
