import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import escapeMarkdown from "@/utils/escapeMarkdown";

const MAX_MESSAGE_LENGTH = 3000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 3;

const rateLimiter = new Map<string, { count: number; resetAt: number }>();

const BodySchema = z.object({
  formData: z
    .array(
      z.object({
        title: z.string().max(100),
        data: z.record(z.string(), z.string()),
      })
    )
    .max(20),
  website: z.string().optional(),
});

const getOrigin = (req: NextRequest): string | null => {
  return req.headers.get("origin") || req.headers.get("referer");
};

const isOriginAllowed = (req: NextRequest): boolean => {
  const origin = getOrigin(req);
  if (!origin) return false;
  try {
    const originUrl = new URL(origin);
    if (process.env.NODE_ENV === "development") {
      return (
        originUrl.hostname === "localhost" ||
        originUrl.hostname === "127.0.0.1"
      );
    }
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    if (!siteUrl) return false;
    return originUrl.origin === new URL(siteUrl).origin;
  } catch {
    return false;
  }
};

const checkRateLimit = (ip: string): boolean => {
  const now = Date.now();
  const entry = rateLimiter.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimiter.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) return false;
  entry.count += 1;
  return true;
};

const getClientIp = (req: NextRequest): string => {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
};

const getMessage = (
  formData: z.infer<typeof BodySchema>["formData"]
): string => {
  return formData
    .map(({ title, data }) => {
      const filteredData = Object.entries(data).filter(([, value]) => value);
      const formattedData = filteredData
        .map(
          ([key, value]) =>
            `${escapeMarkdown(key)}: ${escapeMarkdown(value.trim())}`
        )
        .join("\n");
      return `*${escapeMarkdown(title)}*` + (formattedData ? `\n${formattedData}` : "");
    })
    .join("\n\n");
};

const getTelegramCreds = () => {
  const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
  const CHAT_ID = process.env.TELEGRAM_CHAT_ID;
  if (!BOT_TOKEN || !CHAT_ID) {
    throw new Error("Missing Telegram credentials");
  }
  const URL = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
  return { URL, CHAT_ID };
};

const sendToTelegram = async (
  message: string,
  URL: string,
  CHAT_ID: string
) => {
  const telegramResponse = await fetch(URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: CHAT_ID,
      text: message,
      parse_mode: "Markdown",
    }),
  });
  if (!telegramResponse.ok) {
    const body = await telegramResponse.text().catch(() => "");
    console.error("Ошибка Telegram API:", telegramResponse.status, body);
    throw new Error("Failed to send message to Telegram");
  }
};

export async function POST(req: NextRequest) {
  try {
    if (!isOriginAllowed(req)) {
      return NextResponse.json({ error: "Запрос отклонён" }, { status: 403 });
    }

    const ip = getClientIp(req);
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "Слишком много запросов. Попробуйте позже." },
        { status: 429 }
      );
    }

    const json = await req.json();
    const parsed = BodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Некорректный формат данных" },
        { status: 400 }
      );
    }

    const { formData, website } = parsed.data;
    if (website && website.trim().length > 0) {
      return NextResponse.json({ success: true });
    }

    const message = getMessage(formData);
    if (!message.trim() || message.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { error: "Нет данных для отправки" },
        { status: 400 }
      );
    }

    const { URL, CHAT_ID } = getTelegramCreds();
    await sendToTelegram(message, URL, CHAT_ID);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Ошибка обработки запроса:", error);
    return NextResponse.json(
      { error: "Ошибка при отправке заявки." },
      { status: 500 }
    );
  }
}