export function renderApp() {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>成绩提醒</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #f5f7fb;
      --panel: #ffffff;
      --ink: #1f2937;
      --muted: #667085;
      --line: #d0d5dd;
      --blue: #2563eb;
      --green: #067647;
      --red: #b42318;
      --amber: #b54708;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Microsoft YaHei", "Segoe UI", Arial, sans-serif;
      background: var(--bg);
      color: var(--ink);
      letter-spacing: 0;
    }
    header {
      height: 64px;
      padding: 0 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--line);
      background: var(--panel);
    }
    h1 { margin: 0; font-size: 20px; font-weight: 650; }
    .headerActions { display: flex; align-items: center; gap: 10px; }
    main { display: grid; grid-template-columns: 260px 1fr; min-height: calc(100vh - 64px); }
    nav { border-right: 1px solid var(--line); background: #fbfcfe; padding: 16px; }
    nav button {
      width: 100%;
      height: 40px;
      margin-bottom: 8px;
      border: 1px solid transparent;
      background: transparent;
      border-radius: 7px;
      text-align: left;
      padding: 0 12px;
      font-weight: 600;
      color: #475467;
      cursor: pointer;
    }
    nav button.active { background: #e8f0ff; color: #1d4ed8; border-color: #c7d7fe; }
    section { padding: 22px 28px 32px; display: none; }
    section.active { display: block; }
    .grid { display: grid; grid-template-columns: repeat(4, minmax(160px, 1fr)); gap: 12px; margin-bottom: 18px; }
    .loginGrid { display: grid; grid-template-columns: repeat(4, minmax(160px, 1fr)); gap: 12px; }
    .panel {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 16px;
    }
    .metric { min-height: 86px; }
    .label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 8px; }
    .value { font-size: 18px; font-weight: 700; overflow-wrap: anywhere; }
    h2 { margin: 0 0 14px; font-size: 18px; font-weight: 650; }
    h3 { margin: 0 0 10px; font-size: 15px; font-weight: 650; }
    form { display: grid; grid-template-columns: repeat(2, minmax(220px, 1fr)); gap: 14px; }
    input, select {
      width: 100%;
      height: 38px;
      border: 1px solid var(--line);
      border-radius: 6px;
      padding: 0 10px;
      color: var(--ink);
      background: #fff;
      font: inherit;
    }
    .wide { grid-column: 1 / -1; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }
    .actions button, header button {
      height: 38px;
      border-radius: 6px;
      border: 1px solid #cbd5e1;
      background: #fff;
      color: var(--ink);
      padding: 0 14px;
      font-weight: 650;
      cursor: pointer;
    }
    .actions button.primary, header button.primary { background: var(--blue); color: #fff; border-color: var(--blue); }
    .status-ok { color: var(--green); }
    .status-warn { color: var(--amber); }
    .status-error { color: var(--red); }
    .hidden { display: none !important; }
    .hint {
      color: var(--muted);
      font-size: 13px;
      line-height: 1.6;
      margin: 6px 0 0;
    }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th, td { border-bottom: 1px solid #eaecf0; padding: 10px 8px; text-align: left; }
    th { color: #475467; font-weight: 650; background: #f8fafc; }
    pre {
      margin: 0;
      max-height: 260px;
      overflow: auto;
      white-space: pre-wrap;
      font-family: Consolas, monospace;
      font-size: 12px;
      color: #344054;
      background: #f8fafc;
      border: 1px solid #eaecf0;
      border-radius: 6px;
      padding: 12px;
    }
    #toastPanel {
      position: fixed;
      left: 18px;
      right: 18px;
      bottom: 12px;
      margin: 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    #toastPanel.hidden { display: none; }
    #toast { min-height: 22px; color: var(--muted); font-size: 14px; overflow-wrap: anywhere; }
    #toastCloseBtn {
      width: 32px;
      height: 32px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      background: #fff;
      color: #475467;
      font-size: 20px;
      line-height: 1;
      cursor: pointer;
      flex: 0 0 auto;
    }
    @media (max-width: 900px) {
      main { grid-template-columns: 1fr; }
      nav { display: flex; gap: 8px; overflow: auto; border-right: 0; border-bottom: 1px solid var(--line); }
      nav button { width: auto; white-space: nowrap; margin: 0; }
      .grid, .loginGrid, form { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <header>
    <h1>成绩提醒</h1>
    <div class="headerActions">
      <button id="headerLoginBtn">打开登录页</button>
      <button class="primary" id="refreshBtn">刷新状态</button>
    </div>
  </header>
  <main>
    <nav>
      <button class="active" data-tab="status">状态</button>
      <button data-tab="setup">设置向导</button>
      <button data-tab="schedule">定时</button>
      <button data-tab="logs">日志</button>
    </nav>

    <section id="status" class="active">
      <div class="grid">
        <div class="panel metric"><span class="label">最近检查</span><div class="value" id="lastCheck">-</div></div>
        <div class="panel metric"><span class="label">检查结果</span><div class="value" id="lastStatus">-</div></div>
        <div class="panel metric"><span class="label">新成绩</span><div class="value" id="newScores">0</div></div>
        <div class="panel metric"><span class="label">定时任务</span><div class="value" id="scheduleState">未安装</div></div>
      </div>
      <div class="panel">
        <h2>登录状态</h2>
        <div class="loginGrid">
          <div><span class="label">当前状态</span><div class="value" id="loginStatus">-</div></div>
          <div><span class="label">最近打开登录页</span><div class="value" id="loginLastOpened">-</div></div>
          <div><span class="label">最近成功检查</span><div class="value" id="loginLastSuccessfulCheck">-</div></div>
          <div><span class="label">最近登录过期</span><div class="value" id="loginLastExpired">-</div></div>
        </div>
        <p class="hint status-warn hidden" id="loginExpiredNotice">登录过期：请运行 login.bat，或点击“打开登录页”重新完成验证。</p>
        <div class="actions">
          <button id="loginStatusLoginBtn">打开登录页</button>
        </div>
      </div>
      <div class="panel">
        <h2>操作</h2>
        <p class="hint">如果刚完成登录，请先在打开的学校系统窗口里手动进入成绩查询页面，确认能看到成绩表，再点“立即检查”。</p>
        <div class="actions">
          <button class="primary" id="checkBtn">立即检查</button>
          <button id="loginBtn">打开登录页</button>
          <button id="testEmailBtn">测试邮件</button>
          <button id="resetBaselineBtn">重置基线</button>
        </div>
      </div>
      <div class="panel">
        <h2>最近提醒</h2>
        <table>
          <thead><tr><th>课程</th><th>成绩</th><th>学期</th><th>时间</th></tr></thead>
          <tbody id="notificationRows"><tr><td colspan="4">暂无</td></tr></tbody>
        </table>
      </div>
    </section>

    <section id="setup">
      <div class="panel">
        <h2>设置向导</h2>
        <form id="configForm">
          <label class="wide"><span class="label">登录页</span><input name="loginUrl"></label>
          <label class="wide"><span class="label">成绩页</span><input name="gradeUrl"></label>
          <label><span class="label">目标学期</span><input name="targetTerm" placeholder="2025-2026 2"></label>
          <label><span class="label">邮箱服务</span><select name="smtpProvider"><option value="qq">QQ 邮箱</option><option value="163">163 邮箱</option><option value="custom">自定义</option></select></label>
          <label><span class="label">SMTP 服务器</span><input name="smtpHost"></label>
          <label><span class="label">SMTP 端口</span><input name="smtpPort"></label>
          <label><span class="label">发件邮箱</span><input name="smtpUser"></label>
          <label><span class="label">SMTP 授权码</span><input name="smtpPass" type="password" placeholder="已保存时可留空"></label>
          <label><span class="label">收件邮箱</span><input name="recipientEmail"></label>
          <label class="wide"><span class="label">Chrome 路径</span><input name="chromePath"></label>
          <label><span class="label">检查时间</span><input name="checkTimes"></label>
        </form>
        <div class="actions">
          <button class="primary" id="saveConfigBtn">保存配置</button>
          <button id="setupLoginBtn">打开登录页</button>
          <button id="setupMailBtn">测试邮件</button>
        </div>
        <p class="hint">学校系统的多个页面可能共用同一个网址。打开登录页后，请手动点到成绩查询表所在页面，再回到这里检查。</p>
      </div>
    </section>

    <section id="schedule">
      <div class="panel">
        <h2>定时任务</h2>
        <div class="actions">
          <button class="primary" id="installScheduleBtn">安装定时任务</button>
          <button id="uninstallScheduleBtn">卸载定时任务</button>
        </div>
      </div>
    </section>

    <section id="logs">
      <div class="panel">
        <h2>日志</h2>
        <pre id="logText"></pre>
      </div>
    </section>
  </main>
  <div class="panel" id="toastPanel"><div id="toast"></div><button id="toastCloseBtn" title="关闭提示" aria-label="关闭提示">×</button></div>
  <script>
    const form = document.querySelector("#configForm");
    const toast = document.querySelector("#toast");
    const toastPanel = document.querySelector("#toastPanel");

    document.querySelectorAll("nav button").forEach((button) => {
      button.addEventListener("click", () => {
        document.querySelectorAll("nav button").forEach((item) => item.classList.remove("active"));
        document.querySelectorAll("section").forEach((item) => item.classList.remove("active"));
        button.classList.add("active");
        document.getElementById(button.dataset.tab).classList.add("active");
      });
    });

    document.querySelector("#refreshBtn").addEventListener("click", refreshStatus);
    document.querySelector("#headerLoginBtn").addEventListener("click", () => postAction("/api/login/start", "登录页已打开"));
    document.querySelector("#checkBtn").addEventListener("click", () => postAction("/api/check", "检查已完成"));
    document.querySelector("#loginBtn").addEventListener("click", () => postAction("/api/login/start", "登录页已打开"));
    document.querySelector("#loginStatusLoginBtn").addEventListener("click", () => postAction("/api/login/start", "登录页已打开"));
    document.querySelector("#testEmailBtn").addEventListener("click", () => postAction("/api/email/test", "测试邮件已发送"));
    document.querySelector("#resetBaselineBtn").addEventListener("click", () => postAction("/api/baseline/reset", "基线已重置"));
    document.querySelector("#setupLoginBtn").addEventListener("click", () => postAction("/api/login/start", "登录页已打开"));
    document.querySelector("#setupMailBtn").addEventListener("click", () => postAction("/api/email/test", "测试邮件已发送"));
    document.querySelector("#installScheduleBtn").addEventListener("click", () => postAction("/api/schedule/install", "定时任务已安装"));
    document.querySelector("#uninstallScheduleBtn").addEventListener("click", () => postAction("/api/schedule/uninstall", "定时任务已卸载"));
    document.querySelector("#saveConfigBtn").addEventListener("click", saveConfig);
    document.querySelector("#toastCloseBtn").addEventListener("click", () => {
      toastPanel.classList.add("hidden");
    });

    async function refreshStatus() {
      const data = await getJson("/api/status");
      fillForm(data.config);
      renderState(data.state, data.log);
    }

    async function saveConfig() {
      const payload = Object.fromEntries(new FormData(form).entries());
      await postJson("/api/config", payload);
      await refreshStatus();
      show("配置已保存");
    }

    async function postAction(path, successText) {
      try {
        const result = await postJson(path, {});
        await refreshStatus();
        show(result.message || successText);
      } catch (error) {
        show(error.message, "error");
      }
    }

    async function getJson(path) {
      const response = await fetch(path);
      return response.json();
    }

    async function postJson(path, payload) {
      const response = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "操作失败");
      return data;
    }

    function fillForm(config) {
      for (const [key, value] of Object.entries(config || {})) {
        if (key === "smtpPass" && form.elements[key]?.value) continue;
        if (form.elements[key]) form.elements[key].value = value || "";
      }
      if (config?.smtpPassConfigured && form.elements.smtpPass && !form.elements.smtpPass.value) {
        form.elements.smtpPass.placeholder = "已保存授权码；如需更换请重新输入";
      }
    }

    function renderState(state, log) {
      const last = state.lastCheck || {};
      document.querySelector("#lastCheck").textContent = formatTime(last.finishedAt);
      document.querySelector("#lastStatus").textContent = statusText(last.status);
      document.querySelector("#lastStatus").className = "value " + statusClass(last.status);
      document.querySelector("#newScores").textContent = last.newScoresCount || 0;
      document.querySelector("#scheduleState").textContent = state.schedule?.installed ? "已安装" : "未安装";
      document.querySelector("#logText").textContent = log || "暂无日志";

      const login = state.login || {};
      const lastSuccessfulCheckAt = login.lastSuccessfulCheckAt || latestSuccessfulCheckAt(state.checks);
      const loginStatus = loginStatusInfo(login, last.status, lastSuccessfulCheckAt);
      document.querySelector("#loginStatus").textContent = loginStatus.text;
      document.querySelector("#loginStatus").className = "value " + loginStatus.className;
      document.querySelector("#loginLastOpened").textContent = formatTime(login.lastOpenedAt);
      document.querySelector("#loginLastSuccessfulCheck").textContent = formatTime(lastSuccessfulCheckAt);
      document.querySelector("#loginLastExpired").textContent = formatTime(login.lastExpiredAt);
      document.querySelector("#loginExpiredNotice").classList.toggle("hidden", !loginStatus.expired);

      const rows = state.notifications || [];
      document.querySelector("#notificationRows").innerHTML = rows.length
        ? rows.map((row) => "<tr><td>" + escapeHtml(row.courseName) + "</td><td>" + escapeHtml(row.score) + "</td><td>" + escapeHtml(row.term) + "</td><td>" + formatTime(row.notifiedAt) + "</td></tr>").join("")
        : "<tr><td colspan=\\"4\\">暂无</td></tr>";
    }

    function loginStatusInfo(login, lastCheckStatus, lastSuccessfulCheckAt) {
      if (lastCheckStatus === "login-required" || isAfter(login.lastExpiredAt, lastSuccessfulCheckAt)) {
        return { text: "登录过期", className: "status-warn", expired: true };
      }
      if (lastSuccessfulCheckAt) {
        return { text: "登录态有效", className: "status-ok", expired: false };
      }
      if (login.lastOpenedAt) {
        return { text: "已打开登录页", className: "status-warn", expired: false };
      }
      return { text: "未确认", className: "", expired: false };
    }

    function latestSuccessfulCheckAt(checks = []) {
      const successful = checks.find((check) => check.status === "ok" || check.status === "baseline-created");
      return successful?.finishedAt || null;
    }

    function isAfter(left, right) {
      if (!left) return false;
      if (!right) return true;
      return Date.parse(left) > Date.parse(right);
    }

    function statusText(status) {
      return {
        ok: "正常",
        "baseline-created": "已建立基线",
        "baseline-reset": "已重置基线",
        "login-required": "需要登录",
        error: "出错"
      }[status] || "-";
    }

    function statusClass(status) {
      if (status === "ok" || status === "baseline-created" || status === "baseline-reset") return "status-ok";
      if (status === "login-required") return "status-warn";
      if (status === "error") return "status-error";
      return "";
    }

    function formatTime(value) {
      return value ? new Date(value).toLocaleString() : "-";
    }

    function show(message, kind = "info") {
      toastPanel.classList.remove("hidden");
      toast.textContent = message;
      toast.className = kind === "error" ? "status-error" : "";
    }

    function escapeHtml(value) {
      return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[char]));
    }

    refreshStatus().catch((error) => show(error.message, "error"));
  </script>
</body>
</html>`;
}
