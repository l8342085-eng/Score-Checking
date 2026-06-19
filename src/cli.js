import { loadConfig, splitCheckTimes, validateConfig } from "./config.js";
import { startLogin } from "./browserChecker.js";
import { runCheck } from "./checker.js";
import { sendTestEmail } from "./email.js";
import { startServer } from "./server.js";
import { loadState, markLoginOpened, saveState } from "./state.js";
import { appendLog } from "./log.js";
import { checkScriptPath, envPath } from "./paths.js";
import { installSchedule, uninstallSchedule } from "./scheduler.js";
import { checkOptionsForCommand } from "./checkCommand.js";

const command = process.argv[2] || "serve";

try {
  if (command === "serve") {
    const { url } = await startServer();
    console.log(`成绩提醒页面已启动：${url}`);
  } else if (command === "check" || command === "check-manual") {
    const result = await runCheck(checkOptionsForCommand(command));
    console.log(JSON.stringify(result, null, 2));
  } else if (command === "login") {
    const config = await loadUsableConfig();
    await startLogin(config);
    await saveState(markLoginOpened(await loadState()));
    await appendLog("Login page opened from login.bat");
    console.log("登录页已打开。完成验证码或短信登录后，请保持页面登录成功一会儿再关闭窗口。");
    await new Promise(() => {});
  } else if (command === "test-email") {
    const config = await loadUsableConfig();
    await sendTestEmail(config);
    const state = await loadState();
    state.email.lastTestAt = new Date().toISOString();
    state.email.lastError = null;
    await saveState(state);
    await appendLog("Test email sent from CLI");
    console.log("测试邮件已发送。");
  } else if (command === "schedule-install") {
    const config = await loadUsableConfig();
    await installSchedule({
      checkTimes: splitCheckTimes(config.checkTimes),
      checkScriptPath
    });
    const state = await loadState();
    state.schedule.installed = true;
    state.schedule.lastUpdatedAt = new Date().toISOString();
    await saveState(state);
    console.log("定时任务已安装。");
  } else if (command === "schedule-uninstall") {
    const config = await loadConfig(envPath);
    await uninstallSchedule({
      checkTimes: splitCheckTimes(config.checkTimes)
    });
    const state = await loadState();
    state.schedule.installed = false;
    state.schedule.lastUpdatedAt = new Date().toISOString();
    await saveState(state);
    console.log("定时任务已卸载。");
  } else {
    throw new Error(`未知命令：${command}`);
  }
} catch (error) {
  await appendLog(error.message, "error").catch(() => {});
  console.error(error.message);
  process.exitCode = 1;
}

async function loadUsableConfig() {
  const config = await loadConfig(envPath);
  const errors = validateConfig(config);
  if (errors.length) {
    throw new Error(`配置不完整：${errors.join("; ")}`);
  }
  return config;
}
