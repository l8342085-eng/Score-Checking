import http from "node:http";

import { loadConfig, normalizeConfig, saveConfig, splitCheckTimes, validateConfig } from "./config.js";
import { sendTestEmail } from "./email.js";
import { runCheck } from "./checker.js";
import { startLogin } from "./browserChecker.js";
import { renderApp } from "./ui.js";
import { loadState, markLoginOpened, resetBaseline, saveState } from "./state.js";
import { readRecentLog, appendLog } from "./log.js";
import { checkScriptPath, envPath } from "./paths.js";
import { installSchedule, uninstallSchedule } from "./scheduler.js";

export function startServer({ host = "127.0.0.1", port = 30619 } = {}) {
  const server = http.createServer((request, response) => {
    handleRequest(request, response).catch((error) => {
      sendJson(response, 500, { error: error.message });
    });
  });

  return new Promise((resolve) => {
    server.listen(port, host, () => {
      resolve({ server, url: `http://${host}:${port}/` });
    });
  });
}

async function handleRequest(request, response) {
  const url = new URL(request.url, "http://127.0.0.1");
  if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/setup")) {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    response.end(renderApp());
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/status") {
    const config = await loadConfig(envPath);
    const state = await loadState();
    const log = await readRecentLog();
    sendJson(response, 200, {
      config: maskConfig(config),
      configErrors: validateConfig(config),
      state,
      log
    });
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/config") {
    const body = await readJson(request);
    const existingConfig = await loadConfig(envPath);
    let config;
    try {
      config = await saveConfig(envPath, prepareConfigForSave(body, existingConfig));
    } catch (error) {
      throw toFriendlyConfigError(error);
    }
    const state = await loadState();
    state.configSavedAt = new Date().toISOString();
    await saveState(state);
    await appendLog("Configuration saved");
    sendJson(response, 200, { ok: true, config: maskConfig(config) });
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/login/start") {
    const config = await loadConfig(envPath);
    const errors = validateConfig(config);
    if (errors.length) return sendJson(response, 400, { error: errors.join("; ") });
    await startLogin(config);
    const state = markLoginOpened(await loadState());
    await saveState(state);
    await appendLog("Login page opened");
    sendJson(response, 200, { ok: true, message: "登录页已打开" });
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/email/test") {
    const config = await loadConfig(envPath);
    const errors = validateConfig(config);
    if (errors.length) return sendJson(response, 400, { error: errors.join("; ") });
    const state = await loadState();
    await sendTestEmail(config);
    state.email.lastTestAt = new Date().toISOString();
    state.email.lastError = null;
    await saveState(state);
    await appendLog("Test email sent");
    sendJson(response, 200, { ok: true, message: "测试邮件已发送" });
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/check") {
    const result = await runCheck({ source: "manual" });
    sendJson(response, 200, { ok: true, message: "检查已完成", ...result });
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/baseline/reset") {
    const state = resetBaseline(await loadState());
    await saveState(state);
    await appendLog("Baseline reset");
    sendJson(response, 200, {
      ok: true,
      message: "\u57fa\u7ebf\u5df2\u91cd\u7f6e\uff0c\u4e0b\u6b21\u6210\u529f\u68c0\u67e5\u4f1a\u6309\u76ee\u6807\u5b66\u671f\u91cd\u65b0\u5efa\u7acb\u3002"
    });
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/schedule/install") {
    const config = await loadConfig(envPath);
    await installSchedule({
      checkTimes: splitCheckTimes(config.checkTimes),
      checkScriptPath
    });
    const state = await loadState();
    state.schedule.installed = true;
    state.schedule.lastUpdatedAt = new Date().toISOString();
    await saveState(state);
    await appendLog("Schedule installed");
    sendJson(response, 200, { ok: true, message: "定时任务已安装" });
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/schedule/uninstall") {
    const config = await loadConfig(envPath);
    await uninstallSchedule({
      checkTimes: splitCheckTimes(config.checkTimes)
    });
    const state = await loadState();
    state.schedule.installed = false;
    state.schedule.lastUpdatedAt = new Date().toISOString();
    await saveState(state);
    await appendLog("Schedule uninstalled");
    sendJson(response, 200, { ok: true, message: "定时任务已卸载" });
    return;
  }

  sendJson(response, 404, { error: "Not found" });
}

async function readJson(request) {
  let raw = "";
  for await (const chunk of request) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}

function sendJson(response, status, body) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
}

export function prepareConfigForSave(body, existingConfig = {}) {
  const prepared = { ...body };
  const submittedPass = String(prepared.smtpPass ?? "").trim();
  if ((submittedPass === "" || submittedPass === "********") && existingConfig.smtpPass) {
    prepared.smtpPass = existingConfig.smtpPass;
  }
  return prepared;
}

export function toFriendlyConfigError(error) {
  if (error.code === "EPERM" || error.code === "EACCES") {
    return new Error(
      "无法写入本地配置文件 .env。请关闭当前临时预览页面，双击 start-ui.bat 重新启动工具后再保存。"
    );
  }
  return error;
}

export function maskConfig(config) {
  const normalized = normalizeConfig(config);
  return {
    ...normalized,
    smtpPass: "",
    smtpPassConfigured: Boolean(normalized.smtpPass)
  };
}
