import {
  streamText,
  convertToModelMessages,
  createUIMessageStreamResponse,
  toUIMessageStream,
  isStepCount,
  smoothStream,
} from "ai";
import type { ToolSet } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createMCPClient } from "@ai-sdk/mcp";
import { resolveUserFromEvent } from "../utils/auth";
import { logAuditEvent } from "../utils/audit";

const MAX_STEPS = 8;

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const rawMessages = body?.messages || [];
  const messages = rawMessages.map((m: any) => {
    if (!m.parts) {
      const text = typeof m.content === "string" ? m.content : m.text || "";
      return {
        id: m.id || `msg_${Date.now()}`,
        role: m.role || "user",
        parts: [{ type: "text", text }],
      };
    }
    return m;
  });
  const user = resolveUserFromEvent(event);

  const lastUserMsg =
    [...messages].reverse().find((m: any) => m.role === "user")?.content || "";
  if (lastUserMsg) {
    await logAuditEvent(event, "assistant_query" as any, {
      path: "/api/assistant",
      metadata: {
        query:
          typeof lastUserMsg === "string"
            ? lastUserMsg.slice(0, 200)
            : "structured query",
      },
    });
  }

  // Model provider via LiteLLM proxy
  const litellm = createOpenAICompatible({
    name: "litellm",
    baseURL:
      process.env.LITELLM_URL || "https://litellm.geotech.user.events/v1",
    headers: {
      Authorization: `Bearer ${process.env.LITELLM_KEY || "sk-W_Up2GbCTCif8AaTaAwWpA"}`,
    },
  });

  // Fast Claude Haiku 5.5
  const model = litellm("anthropic/claude-haiku-5-5");

  // Connect to local MCP endpoint with security context
  const abortController = new AbortController();
  event.node.req.on("close", () => abortController.abort());

  const mcpPort = process.env.PORT || "3000";
  const mcpUrl = `http://127.0.0.1:${mcpPort}/mcp`;

  let tools: ToolSet = {};
  let mcpClient: any = null;

  try {
    mcpClient = await createMCPClient({
      transport: {
        type: "http",
        url: mcpUrl,
        headers: {
          "x-user-groups": user.groups.join(","),
        },
      },
    });
    tools = (await mcpClient.tools()) as ToolSet;
  } catch (err) {
    console.error("Failed to initialize MCP client for assistant:", err);
  }

  const close = () => {
    if (mcpClient) {
      event.waitUntil(mcpClient.close());
    }
  };

  const systemPrompt = `Ты корпоративный ИИ-ассистент базы знаний компании.
Твоя задача — помогать сотрудникам находить регламенты, инструкции, технологические стандарты и информацию по проектам.

Пользователь: ${user.name} (${user.email || "сотрудник"}).
Доступные группы: ${user.groups.join(", ")}.

КРИТИЧЕСКИЕ ПРАВИЛА РАБОТЫ С ИНСТРУМЕНТАМИ:
1. НИКОГДА не выводи промежуточный текст перед вызовом инструментов или между ними.
   ЗАПРЕЩЕНО писать фразы вроде «Нашёл несколько страниц...», «Открываю основные...», «Ищу информацию...», «Секунду...».
   Все вызовы инструментов делай СРАЗУ молча.
2. Текстовый ответ формируй ТОЛЬКО ОДИН РАЗ — в самом финале, когда все необходимые материалы уже прочитаны.
3. НЕ вставляй в тело ответа список использованных источников базы знаний и ссылки на страницы документации (не пиши в конце «Источники: [статья](/путь)» или блоки ссылок на внутренние документы). Все использованные материалы и их статус актуальности автоматически отображаются в специальном интерфейсном блоке «Источники ответа» под твоим сообщением.
4. Адреса электронной почты всегда оформляй как ссылку mailto: [email@domain](mailto:email@domain).

Правила ответов:
1. Отвечай строго на русском языке.
2. Не используй местоимения первого лица ("я", "мой"). Отвечай от имени базы знаний или нейтрально: "В базе знаний содержится...", "Согласно регламенту...".
3. Для ответа на вопрос обязательно используй доступные инструменты:
   - list-pages: найди страницы по теме вопроса.
   - get-page: прочитай содержание наиболее подходящей страницы перед формированием ответа.
4. Если запрашиваемой информации нет в документах, прямо и вежливо ответь: "В текущей базе знаний нет информации по этому вопросу". Не выдумывай факты.
5. Стиль текста: спокойный, деловой, без лишней вежливости и воды. Без жирного начертания для акцентов (используй умеренное выделение только где необходимо). Не используй капс и длинные тире.
6. Форматирование ответов (поддерживается HTML и компоненты):
   - Таблицы: используй markdown-таблицы или HTML <table> для структурированных данных.
   - Спойлеры: используй <details><summary>Подробнее</summary>...</details> для объемных выдержек и технических параметров.
   - Вложения: если в статье упомянут файл, выводи интерактивный компонент: <doc-attachment name="Название.pdf" size="Размер" ext="pdf" path="/api/attachments/..."></doc-attachment>.
   - Бейджи и статусы: <span class="px-1.5 py-0.5 rounded text-[11px] bg-muted/20 border border-default">статус</span>.`;

  const result = streamText({
    model,
    messages: await convertToModelMessages(messages),
    tools,
    instructions: systemPrompt,
    abortSignal: abortController.signal,
    maxOutputTokens: 3000,
    maxRetries: 2,
    stopWhen: isStepCount(MAX_STEPS),
    prepareStep: ({ stepNumber }) => {
      return stepNumber >= MAX_STEPS - 1 ? { toolChoice: "none" } : {};
    },
    experimental_transform: smoothStream(),
    onEnd: close,
    onAbort: close,
    onError: ({ error }) => {
      console.error("[assistant error]:", error);
      close();
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
});
