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

function printHelp() {
  console.log(`
Usage:
  npm run works [options]

列出番茄小说作家专区的所有作品。

Options:
  --profile <path>   Playwright profile path
  --timeout <ms>     Operation timeout (default: 60000)
  --viewport <WxH>   Browser viewport size
  --json             Output as JSON
  --help             Print this help
  `);
}

function parseArgs(argv) {
  const args = {
    profileDir: DEFAULT_USER_DATA_DIR,
    timeoutMs: 60000,
    viewport: null,
    json: false
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      args.help = true;
    } else if (arg === "--profile") {
      args.profileDir = path.resolve(argv[index + 1] ?? DEFAULT_USER_DATA_DIR);
      index += 1;
    } else if (arg === "--timeout") {
      args.timeoutMs = parseInt(argv[index + 1], 10) || 60000;
      index += 1;
    } else if (arg === "--viewport") {
      args.viewport = parseViewport(argv[index + 1]);
      index += 1;
    } else if (arg === "--json") {
      args.json = true;
    } else if (!arg.startsWith("--")) {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return args;
}

async function listWorks(page, timeoutMs) {
  console.log("正在打开作家专区...");
  
  await gotoPage(page, DEFAULT_WRITER_ZONE_URL, timeoutMs);
  await page.waitForTimeout(5000);

  // 检查是否已登录
  const loginButton = page.locator('button:has-text("登录"), a:has-text("登录")').first();
  if (await loginButton.isVisible().catch(() => false)) {
    console.log("❌ 未登录，请先运行 npm run auth 进行登录");
    return null;
  }

  console.log("已进入作家专区，正在点击工作台...");
  
  // 点击工作台按钮
  const workbenchButton = page.locator('button:has-text("工作台")').first();
  if (await workbenchButton.isVisible().catch(() => false)) {
    await workbenchButton.click();
    await page.waitForTimeout(5000);
    console.log("已进入工作台页面");
  }
  
  // 处理弹窗 - 点击"立即体验"
  try {
    const tryNowButton = page.locator('a:has-text("立即体验")').first();
    if (await tryNowButton.isVisible().catch(() => false)) {
      await tryNowButton.click();
      await page.waitForTimeout(3000);
      console.log("已点击立即体验按钮");
    }
  } catch (e) {
    // 忽略错误
  }
  
  // 等待作品列表加载
  await page.waitForTimeout(3000);
  
  console.log("正在查找作品列表...");
  
  // 获取作品信息
  const workInfo = await page.evaluate(() => {
    const allText = document.body.innerText;
    const lines = allText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const works = [];
    const bookPattern = /.+的第\d+本书/;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (bookPattern.test(line)) {
        const work = { title: line, chapters: '', words: '', status: '' };
        for (let j = i + 1; j < Math.min(i + 10, lines.length); j++) {
          const nextLine = lines[j];
          if (/^\d+\s*章$/.test(nextLine)) work.chapters = nextLine;
          else if (/^\d+\s*字$/.test(nextLine)) work.words = nextLine;
          else if (nextLine === '连载中' || nextLine === '已完结') { work.status = nextLine; break; }
        }
        works.push(work);
      }
    }
    
    return works.slice(0, 10);
  });
  
  if (workInfo.length > 0) {
    console.log('');
    console.log('✅ 找到', workInfo.length, '个作品:');
    for (const work of workInfo) {
      console.log('  📖', work.title);
      if (work.chapters) console.log('     章节:', work.chapters);
      if (work.words) console.log('     字数:', work.words);
      if (work.status) console.log('     状态:', work.status);
    }
    return workInfo;
  }
  
  console.log('⚠️  未找到作品，可能需要手动创建第一个作品');
  return [];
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
    const works = await listWorks(page, args.timeoutMs);
    
    if (args.json && works) {
      console.log("\n--- JSON Output ---");
      console.log(JSON.stringify(works, null, 2));
    }
  } finally {
    await context.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
  process.exitCode = 1;
});
