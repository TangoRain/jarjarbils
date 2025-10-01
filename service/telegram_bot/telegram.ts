import { ChatOpenAI } from "@langchain/openai";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import {
  ChatPromptTemplate,
  MessagesPlaceholder,
} from "@langchain/core/prompts";

import type NodeCache from "node-cache";
import TelegramBot from "node-telegram-bot-api";
import { RunnableWithMessageHistory } from "@langchain/core/runnables";
import { InMemoryChatMessageHistory } from "@langchain/core/chat_history";
import type { AIMessageChunk } from "@langchain/core/messages";
import { sleep } from "bun";

export const sessions = new Map<string, InMemoryChatMessageHistory>();

export class Bot extends TelegramBot {
  cache: NodeCache;
  constructor(cache: NodeCache) {
    if (!Bun.env.TELEGRAM_BOT_API) throw Error("bot api is empty");
    super(Bun.env.TELEGRAM_BOT_API, { polling: true });
    this.cache = cache;
  }

  commands() {
    this.startCommand();
    this.handleMessage();
  }

  private startCommand() {
    return this.onText(/\/start/, (msg) => {
      this.sendMessage(msg.chat.id, "привет кусок мяса");
    });
  }

  private clear() {
    return this.onText(/\clear/, (msg) => {
      sessions.set(msg.chat.id.toString(), new InMemoryChatMessageHistory());
      this.sendMessage(msg.chat.id, "история очищена");
    });
  }

  private handleMessage() {
    return this.on("message", async (msg) => {
      if (msg.text?.startsWith("/")) return;

      console.log("создаем модель");
      // const model = new ChatGoogleGenerativeAI({
      //   apiKey: Bun.env.GEMINI_KEY,
      //   model: "gemini-2.5-pro",
      //   baseUrl: "https://ne-phishing.ru/",
      // });

      const model = new ChatOpenAI({
        apiKey: Bun.env.OPENAI_KEY!,
        model: "gpt-5",
        configuration: {
          baseURL: "https://openai.bytebridge.ru/v1/",
        },
      });

      console.log("создаем промт");
      const prompt = ChatPromptTemplate.fromMessages([
        ["system", await Bun.file("promt.txt").text()],
        new MessagesPlaceholder("history"),
        ["user", "{input}"],
      ]);
      console.log("делаем связь");

      const chain = prompt.pipe(model);

      const aiWithHistory = new RunnableWithMessageHistory({
        runnable: chain,
        getMessageHistory: async (sessionId: string) => {
          if (!sessions.has(sessionId)) {
            sessions.set(sessionId, new InMemoryChatMessageHistory());
          }
          return sessions.get(sessionId)!;
        },
        inputMessagesKey: "input", // ключ, где лежит пользовательский ввод
        historyMessagesKey: "history", // ключ, куда подставится история
      });

      this.sendChatAction(msg.chat.id, "typing");

      let result: AIMessageChunk;
      result = await aiWithHistory.invoke(
        {
          input: msg.text ?? "",
        },
        {
          configurable: {
            sessionId: msg.chat.id.toString(),
          },
        },
      );

      console.log("ответ модели ", result);
      this.sendMessage(msg.chat.id, result.content.toString());
    });
  }
}
