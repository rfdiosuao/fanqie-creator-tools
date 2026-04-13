#!/usr/bin/env node

import path from "node:path";
import process from "node:process";
import fs from "node:fs";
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
  npm run chapter:publish -- <chapter.json> [options]

发布小说章节到番茄小说。

chapter.json 格式：
{
  "bookId": "书籍 ID（必填）",
  "bookTitle": "书籍标题",
  "chapterTitle": "章节标题（必填）",
  "chapterContent": "章节正文（必填）",
  "isFree": true,
  "authorSay": "作者有话说（可选）"
}

Options:
  --profile <path>   Playwright profile path
  --timeout <ms>     Operation timeout (default: 120000)
  --viewport <WxH>   Browser viewport size
  --help             Print this help
  `);
}

function parseArgs(argv) {
  const args = {
    chapterFile: null,
    profileDir: DEFAULT_USER_DATA_DIR,
    timeoutMs: 120000,
    viewport: null
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      args.help = true;
    } else if (arg === "--profile") {
      args.profileDir = path.resolve(argv[index + 1] ?? DEFAULT_USER_DATA_DIR);
      index += 1;
    } else if (arg === "--timeout") {
      args.timeoutMs = toPositiveInteger(argv[index + 1], "--timeout");
      index += 1;
    } else if (arg === "--viewport") {
      args.viewport = parseViewport(argv[index + 1]);
      index += 1;
    } else if (!arg.startsWith("--") && !args.chapterFile) {
      args.chapterFile = path.resolve(arg);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return args;
}

async function publishChapter(page, chapterData, timeoutMs) {
  const { bookId, chapterNum, chapterTitle, chapterContent, isFree = true, authorSay = "" } = chapterData;

  console.log(`正在发布章节：第${chapterNum}章 ${chapterTitle}`);
  
  // 1. 直接访问创建章节页面
  const publishUrl = `https://fanqienovel.com/main/writer/${bookId}/publish/?enter_from=newchapter_0`;
  console.log(`访问发布页面：${publishUrl}`);
  await gotoPage(page, publishUrl, timeoutMs);
  await page.waitForTimeout(5000);
  
  // 2. 处理可能的弹窗
  try {
    const tryNow = page.locator('a:has-text("立即体验")').first();
    if (await tryNow.isVisible().catch(() => false)) {
      await tryNow.click();
      await page.waitForTimeout(2000);
      console.log("已点击立即体验");
    }
  } catch (e) {}
  
  // 3. 填写章节号（只填数字）
  console.log("正在填写章节号...");
  // 第一个 serial-input 输入框是章节号
  const chapterNumInput = page.locator('.serial-input.byte-input-size-default').first();
  if (await chapterNumInput.isVisible().catch(() => false)) {
    await chapterNumInput.fill(chapterNum);
    console.log(`已填写章节号：第${chapterNum}章`);
    await page.waitForTimeout(1000);
  } else {
    console.log("⚠️  未找到章节号输入框（可能页面已自动填充）");
  }
  
  // 4. 填写章节标题
  console.log("正在填写章节标题...");
  const titleInput = page.locator('input[placeholder="请输入标题"]').first();
  if (await titleInput.isVisible().catch(() => false)) {
    await titleInput.fill(chapterTitle);
    console.log(`已填写标题：${chapterTitle}`);
    await page.waitForTimeout(1000);
  } else {
    console.log("⚠️  未找到标题输入框");
  }
  
  // 5. 填写章节内容
  console.log("正在填写正文...");
  // 正文编辑器是 contenteditable 的 div，class 是 ProseMirror
  const contentEditor = page.locator('div.ProseMirror[contenteditable="true"]').first();
  if (await contentEditor.isVisible().catch(() => false)) {
    // 对于 contenteditable 的 div，使用 evaluate 设置 innerHTML
    await contentEditor.evaluate((el, text) => {
      el.innerHTML = text.replace(/\n/g, '<br>');
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, chapterContent);
    console.log(`已填写正文内容（${chapterContent.length} 字）`);
    await page.waitForTimeout(2000);
  } else {
    console.log("⚠️  未找到正文输入框");
    // 尝试备用选择器
    const altEditor = page.locator('[contenteditable="true"]').first();
    if (await altEditor.isVisible().catch(() => false)) {
      await altEditor.evaluate((el, text) => {
        el.innerHTML = text.replace(/\n/g, '<br>');
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }, chapterContent);
      console.log(`已使用备用编辑器填写正文（${chapterContent.length} 字）`);
    }
  }
  
  // 6. 填写作者有话说（如果有）
  if (authorSay) {
    console.log("正在填写作者有话说...");
    const authorSayInput = page.locator('textarea[placeholder*="作者有话说"], textarea[placeholder*="作者"]').first();
    if (await authorSayInput.isVisible().catch(() => false)) {
      await authorSayInput.fill(authorSay);
      console.log(`已填写作者有话说`);
    }
  }
  
  // 7. 选择默认选项（作品类型、性别、阵营）
  console.log("正在选择默认选项...");
  
  // 选择第一个作品类型
  const firstType = page.locator('.serial-character-first-type .arco-select-view').first();
  if (await firstType.isVisible().catch(() => false)) {
    await firstType.click();
    await page.waitForTimeout(500);
    const firstOption = page.locator('.arco-select-option').first();
    if (await firstOption.isVisible().catch(() => false)) {
      await firstOption.click();
      await page.waitForTimeout(500);
      console.log("已选择作品类型");
    }
  }
  
  // 选择男性
  const maleRadio = page.locator('.arco-radio:has-text("男性")').first();
  if (await maleRadio.isVisible().catch(() => false)) {
    await maleRadio.click();
    await page.waitForTimeout(500);
    console.log("已选择男性");
  }
  
  // 选择主角
  const protagonistRadio = page.locator('.arco-radio:has-text("主角")').first();
  if (await protagonistRadio.isVisible().catch(() => false)) {
    await protagonistRadio.click();
    await page.waitForTimeout(500);
    console.log("已选择主角");
  }
  
  // 8. 点击下一步
  console.log("正在点击下一步...");
  const nextButton = page.locator('button:has-text("下一步")').first();
  if (await nextButton.isVisible().catch(() => false)) {
    await nextButton.click();
    await page.waitForTimeout(8000);
    console.log("已点击下一步");
  }
  
  // 9. 等待并处理风险检测
  console.log("检查风险检测选项...");
  await page.waitForTimeout(3000);
  
  // 点击"开启检测"按钮
  const detectButton = page.locator('button:has-text("开启检测")').first();
  if (await detectButton.isVisible().catch(() => false)) {
    console.log("点击开启检测...");
    await detectButton.click();
    await page.waitForTimeout(10000);
    console.log("已点击开启检测，等待检测结果...");
  }
  
  // 查找并点击确认按钮（如果有弹窗）
  const confirmButton = page.locator('button:has-text("确定"), button:has-text("确认")').first();
  if (await confirmButton.isVisible().catch(() => false)) {
    console.log("点击确认按钮...");
    await confirmButton.click();
    await page.waitForTimeout(5000);
  }
  
  // 10. 等待页面加载完成
  await page.waitForTimeout(5000);
  
  // 11. 查找并填写分卷选项
  console.log("检查分卷选项...");
  const volumeSelect = page.locator('.arco-select:has-text("分卷"), input[placeholder*="分卷"], .volume-select').first();
  if (await volumeSelect.isVisible().catch(() => false)) {
    console.log("选择分卷...");
    await volumeSelect.click();
    await page.waitForTimeout(1000);
    const firstVolumeOption = page.locator('.arco-select-option').first();
    if (await firstVolumeOption.isVisible().catch(() => false)) {
      await firstVolumeOption.click();
      console.log("已选择分卷");
    }
    await page.waitForTimeout(1000);
  } else {
    console.log("未找到分卷选项（可能已自动选择）");
  }
  
  // 12. 查找并勾选 AI 相关选项
  console.log("检查 AI 相关选项...");
  const aiCheckboxes = page.locator('.arco-checkbox:has-text("AI"), .arco-checkbox:has-text("使用"), input[type="checkbox"]');
  const aiCount = await aiCheckboxes.count();
  console.log(`找到 ${aiCount} 个 AI 相关选项`);
  
  for (let i = 0; i < aiCount; i++) {
    const checkbox = aiCheckboxes.nth(i);
    if (await checkbox.isVisible().catch(() => false)) {
      const isChecked = await checkbox.evaluate(el => el.checked || el.parentElement?.classList.contains('arco-checkbox-checked'));
      if (!isChecked) {
        console.log(`勾选 AI 选项 ${i+1}...`);
        await checkbox.click();
        await page.waitForTimeout(500);
      }
    }
  }
  
  // 13. 查找其他需要勾选的选项
  console.log("检查其他选项...");
  const otherCheckboxes = page.locator('.arco-checkbox:not(:has-text("AI")):not(:has-text("使用"))');
  const otherCount = await otherCheckboxes.count();
  console.log(`找到 ${otherCount} 个其他选项`);
  
  for (let i = 0; i < Math.min(otherCount, 3); i++) {
    const checkbox = otherCheckboxes.nth(i);
    if (await checkbox.isVisible().catch(() => false)) {
      const isChecked = await checkbox.evaluate(el => el.checked || el.parentElement?.classList.contains('arco-checkbox-checked'));
      if (!isChecked) {
        console.log(`勾选选项 ${i+1}...`);
        await checkbox.click();
        await page.waitForTimeout(500);
      }
    }
  }
  
  // 14. 查找发布按钮
  console.log("正在查找发布按钮...");
  await page.waitForTimeout(2000);
  
  const publishButton = page.locator('button:has-text("发布"), button:has-text("确认发布"), button:has-text("立即发布")').first();
  if (await publishButton.isVisible().catch(() => false)) {
    console.log("正在点击发布按钮...");
    await publishButton.click();
    await page.waitForTimeout(5000);
    
    // 检查是否有"发布设置"弹窗
    console.log("检查发布设置弹窗...");
    await page.waitForTimeout(3000);
    
    const publishSettingsModal = page.locator('.arco-modal:has-text("发布设置"), [class*="modal"]:has-text("发布设置"), .serial-modal:has-text("发布设置")').first();
    if (await publishSettingsModal.isVisible().catch(() => false)) {
      console.log("发现发布设置弹窗，确认设置...");
      
      // 勾选"是否使用 AI"的"是"选项
      console.log("选择是否使用 AI...");
      // 在弹窗内查找"是否使用 AI"标签旁边的"是"单选框
      const aiYesRadio = page.locator('.arco-modal .arco-radio:has-text("是"), .arco-modal input[type="radio"]').first();
      if (await aiYesRadio.isVisible().catch(() => false)) {
        const isChecked = await aiYesRadio.evaluate(el => el.checked);
        if (!isChecked) {
          console.log("选择使用 AI...");
          await aiYesRadio.click();
          await page.waitForTimeout(1000);
          console.log("已选择使用 AI");
        } else {
          console.log("AI 选项已选择");
        }
      } else {
        console.log("未找到 AI 选项，尝试其他方式...");
        // 尝试点击第一个单选框
        const firstRadio = page.locator('.arco-modal input[type="radio"]').first();
        if (await firstRadio.isVisible().catch(() => false)) {
          await firstRadio.click();
          await page.waitForTimeout(500);
          console.log("已点击单选框");
        }
      }
      
      // 定时发布开关（默认关闭即可，不需要操作）
      console.log("确认定时发布设置（默认关闭）...");
      await page.waitForTimeout(1000);
      
      // 点击"确认发布"按钮
      const confirmPublishBtn = page.locator('button:has-text("确认发布"), .arco-modal-footer button:has-text("确认"), .arco-modal button:has-text("确认发布")').first();
      if (await confirmPublishBtn.isVisible().catch(() => false)) {
        console.log("点击确认发布按钮...");
        await confirmPublishBtn.click();
        console.log("已确认发布");
        await page.waitForTimeout(8000);
      } else {
        console.log("⚠️  未找到确认发布按钮");
      }
    }
    
    // 检查是否发布成功
    const successMessage = page.locator('.ant-message-success, .toast-success, [class*="success"]').first();
    if (await successMessage.isVisible().catch(() => false)) {
      console.log("✅ 章节发布成功！");
      return true;
    }
    
    // 检查是否有二次确认
    const secondConfirm = page.locator('button:has-text("确认"), button:has-text("确定")').first();
    if (await secondConfirm.isVisible().catch(() => false)) {
      await secondConfirm.click();
      await page.waitForTimeout(3000);
      console.log("✅ 已确认发布！");
      return true;
    }
  } else {
    console.log("⚠️  未找到发布按钮");
  }
  
  console.log("⚠️  发布流程完成，请在浏览器中检查是否成功");
  return false;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help || !args.chapterFile) {
    printHelp();
    if (!args.chapterFile) {
      console.error("错误：请指定章节 JSON 文件路径");
      process.exitCode = 1;
    }
    return;
  }

  // 读取章节数据
  if (!fs.existsSync(args.chapterFile)) {
    console.error(`错误：文件不存在：${args.chapterFile}`);
    process.exitCode = 1;
    return;
  }

  let chapterData;
  try {
    const content = fs.readFileSync(args.chapterFile, "utf-8");
    chapterData = JSON.parse(content);
  } catch (error) {
    console.error(`错误：无法解析 JSON 文件：${error.message}`);
    process.exitCode = 1;
    return;
  }

  // 验证必填字段
  if (!chapterData.chapterTitle || !chapterData.chapterContent) {
    console.error("错误：chapterTitle 和 chapterContent 是必填字段");
    process.exitCode = 1;
    return;
  }

  const { context, page } = await launchPersistentPage({
    userDataDir: args.profileDir,
    viewport: args.viewport
  });

  try {
    const success = await publishChapter(page, chapterData, args.timeoutMs);
    
    if (success) {
      console.log("");
      console.log("✅ 发布完成！");
    } else {
      console.log("");
      console.log("⚠️  请在浏览器中检查发布状态");
    }
  } finally {
    await context.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
  process.exitCode = 1;
});
