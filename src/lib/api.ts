import { demoApi } from "./demo";

export type Mode = "server" | "demo" | "offline";

export type Reply = {
  status: string;
  number?: string;
  token?: string;
  minutes?: number;
  attemptsLeft?: number;
  message?: string;
  expired?: boolean;
};

export class ApiError extends Error {
  expired?: boolean;
  constructor(message: string, expired?: boolean) {
    super(message);
    this.name = "ApiError";
    this.expired = expired;
  }
}

declare global {
  interface Window {
    API_URL?: string;
  }
}

/**
 * Обмен с сервером — формат запроса/ответа полностью совпадает с исходным
 * (POST text/plain, чтобы Apps Script не получал CORS-preflight).
 */
export async function api(
  action: "check" | "activate" | "submit",
  data: Record<string, unknown>,
  mode: Mode,
): Promise<Reply> {
  if (mode === "demo") {
    const reply = await demoApi(action, data);
    if (reply.status === "error") {
      throw new ApiError(reply.message || "Ошибка демо-стенда.", reply.expired);
    }
    return reply;
  }
  if (mode === "offline" || !window.API_URL) {
    throw new ApiError(
      "Терминал не подключён: вставьте адрес Google Apps Script в файл config.js или включите демо-режим.",
    );
  }

  let response: Response;
  try {
    response = await fetch(window.API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action, ...data }),
    });
  } catch {
    throw new ApiError("Нет связи с сервером. Проверьте интернет и адрес в config.js.");
  }
  const reply = (await response.json().catch(() => null)) as Reply | null;
  if (!reply) {
    throw new ApiError("Сервер ответил неверно. Проверьте, что в Apps Script доступ открыт «Все».");
  }
  if (reply.status === "error") throw new ApiError(reply.message || "Ошибка сервера.", reply.expired);
  return reply;
}
