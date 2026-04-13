#!/usr/bin/env node

import path from "node:path";
import process from "node:process";
import {
  DEFAULT_WRITER_ZONE_URL,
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
  npm run view -- [options]

打开番茄小说作家专区页面，用于人工检查登录状态或手动操作。

Options:
  --url <url>        Page URL (default: writer zone)
  --profile <path>   Playwright profile path
  --timeout <ms>     Navigation timeout (default: 60000)
  --viewport <WxH>   Browser viewport size
  --help             Print this help
  `);
}

function parseArgs(argv) {
  const args = {
    pageUrl: DEFAULT_WRITER_ZONE_URL,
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
        args.pageUrl = argv[index + 1] ?? DEFAULT_WRITER_ZONE_URL;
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

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    printHelp();
    return;
  }

  const { context, page } = await launchPersistentPage({
    userDataDir: args.profileDir,
    viewport: args.viewport,
    alwaysNewPage: true
  });

  try {
    console.log(`正在打开番茄小说作家专区...`);
    await gotoPage(page, args.pageUrl, args.timeoutMs);
    console.log(`已打开：${args.pageUrl}`);
    console.log("");
    console.log("浏览器窗口已打开，您可以：");
    console.log("  - 检查登录状态");
    console.log("  - 手动创建作品或发布章节");
    console.log("  - 查看作品数据");
    console.log("");
    await promptForEnter("按 Enter 关闭浏览器");
  } finally {
    await context.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
  process.exitCode = 1;
});
