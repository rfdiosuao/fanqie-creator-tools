#!/usr/bin/env node

import path from "node:path";
import process from "node:process";
import {
  DEFAULT_LOGIN_URL,
  DEFAULT_USER_DATA_DIR,
  gotoPage,
  launchPersistentPage,
  parseViewport,
  promptForEnter
} from "./fanqie-browser.mjs";
import { toPositiveInteger } from "./lib/common.mjs";

function printHelp() {
  console.log(`
Usage:
  npm run auth -- [options]

Options:
  --url <url>        Login page URL (default: fanqie homepage)
  --profile <path>   Playwright profile path
  --timeout <ms>     Max wait for initial page navigation (default: 60000)
  --viewport <WxH>   Browser viewport size, e.g. 1440x900 (default: auto-fit screen)
  --help             Print this help
  `);
}

function parseArgs(argv) {
  const args = {
    pageUrl: DEFAULT_LOGIN_URL,
    profileDir: DEFAULT_USER_DATA_DIR,
    timeoutMs: 60000,
    viewport: null
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    switch (arg) {
      case "--help":
      case "-h":
        args.help = true;
        break;
      case "--url":
        args.pageUrl = argv[index + 1] ?? DEFAULT_LOGIN_URL;
        index += 1;
        break;
      case "--profile":
        args.profileDir = path.resolve(argv[index + 1] ?? DEFAULT_USER_DATA_DIR);
        index += 1;
        break;
      case "--timeout":
        args.timeoutMs = toPositiveInteger(argv[index + 1], "--timeout");
        index += 1;
        break;
      case "--viewport":
        args.viewport = parseViewport(argv[index + 1]);
        index += 1;
        break;
      default:
        throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return args;
}

async function isWriterZoneReady(page) {
  try {
    // 检查是否进入作家专区页面（有"创建作品"按钮或作品列表）
    const createBookButton = page
      .locator('button:has-text("创建作品"), a:has-text("创建作品"), [role="button"]:has-text("创建作品")')
      .first();
    
    await createBookButton.waitFor({ state: "visible", timeout: 5000 });
    return true;
  } catch (error) {
    return false;
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    printHelp();
    return;
  }

  const { context, page } = await launchPersistentPage({
    userDataDir: args.profileDir,
    viewport: args.viewport
  });

  try {
    await gotoPage(page, args.pageUrl, args.timeoutMs);
    console.log(`已打开番茄小说首页：${args.pageUrl}`);
    console.log(`登录信息会保存在：${args.profileDir}`);
    console.log("");
    console.log("请在浏览器中手动登录：");
    console.log("  1. 点击右上角「登录」按钮");
    console.log("  2. 使用抖音/头条/火山账号扫码或密码登录");
    console.log("  3. 登录后点击「作家专区」");
    console.log("");
    await promptForEnter("登录完成并进入作家专区后，按 Enter 保存并关闭浏览器");

    // 验证是否成功进入作家专区
    await gotoPage(page, "https://fanqienovel.com/writer/zone/", args.timeoutMs).catch(() => {});
    if (await isWriterZoneReady(page)) {
      console.log("");
      console.log("✅ 登录信息已保存！");
      console.log("后续命令会复用这份鉴权：");
      console.log("  - npm run view         打开作家专区");
      console.log("  - npm run works        查看作品列表");
      console.log("  - npm run book:create  创建新书");
      console.log("  - npm run chapter:publish 发布章节");
      return;
    }

    console.log("");
    console.log("⚠️  浏览器 profile 已保留，但暂时还没检测到作家专区入口。");
    console.log("如果后续命令仍提示未登录，请重新运行 npm run auth 完成登录。");
  } finally {
    await context.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
  process.exitCode = 1;
});
