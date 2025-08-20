import { AIAGENT } from "./service/ai/ai";
import { Bot } from "./service/telegram_bot/telegram";
import { Cache } from "./service/utils/cache";

// const agent = new AIAGENT();

// await agent.main();

const bot = new Bot(Cache);

bot.commands();
