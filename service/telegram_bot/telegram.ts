import { ChatOpenAI } from "@langchain/openai";
import {
  ChatPromptTemplate,
  MessagesPlaceholder,
} from "@langchain/core/prompts";

import type NodeCache from "node-cache";
import TelegramBot from "node-telegram-bot-api";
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

  private handleMessage() {
    return this.on("message", async (msg) => {
      if (msg.text?.startsWith("/")) return;

      console.log("создаем модель");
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
        ["user", "{input}"],
      ]);
      console.log("делаем связь");
      const chain = prompt.pipe(model);

      console.log("вызываем модель");

      this.sendChatAction(msg.chat.id, "typing");
      const result = await chain.invoke({
        input: msg.text ?? "",
      });
      console.log("ответ модели ", result.content);
      this.sendMessage(msg.chat.id, result.content.toString());
    });
  }
}
