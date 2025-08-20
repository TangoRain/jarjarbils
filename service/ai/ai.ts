import { ChatOpenAI, OpenAI } from "@langchain/openai";
import {
  ChatPromptTemplate,
  MessagesPlaceholder,
} from "@langchain/core/prompts";

const model = new ChatOpenAI({
  apiKey: Bun.env.OPENAI_KEY!,
  model: "gpt-5",
  configuration: {
    baseURL: "https://openai.bytebridge.ru/v1/",
  },
});

export class AIAGENT {
  async main() {
    const prompt = ChatPromptTemplate.fromMessages([
      ["system", "ты ассистент"],
      ["user", "{input}"],
    ]);
    const chain = prompt.pipe(model);

    let res = await chain.invoke({
      input: "привет, расскажи анекдот про проргаммиста",
    });
    console.log(res.content);
  }
}
