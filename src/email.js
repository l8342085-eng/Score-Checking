export function formatNewScoreEmail(records) {
  const lines = [
    "检测到新的成绩公布：",
    "",
    ...records.map((record) => {
      const extras = [
        record.credit ? `学分：${record.credit}` : "",
        record.gradePoint ? `绩点：${record.gradePoint}` : ""
      ].filter(Boolean);
      return `- ${record.courseName}：${record.score}（${record.term}${extras.length ? `，${extras.join("，")}` : ""}）`;
    }),
    "",
    "这封邮件由本机成绩提醒工具自动发送。"
  ];

  return {
    subject: records.length > 1 ? `有 ${records.length} 门新的成绩公布` : "有新的成绩公布",
    text: lines.join("\n")
  };
}

export function formatLoginExpiredEmail() {
  return {
    subject: "成绩提醒工具需要重新登录",
    text: [
      "本次检查发现教务系统登录状态已经过期。",
      "",
      "请在电脑上打开 login.bat，按学校页面要求完成验证码或短信验证。",
      "工具不会保存教务系统密码，只会复用本机浏览器登录状态。",
      "",
      "这封邮件由本机成绩提醒工具自动发送。"
    ].join("\n")
  };
}

export function formatCheckSuccessEmail({ targetTerm, recordsCount, checkedAt }) {
  return {
    subject: "成绩查询成功：暂无新成绩",
    text: [
      "本次手动成绩查询已成功完成，暂时没有发现新的成绩。",
      "",
      `目标学期：${targetTerm || "未设置"}`,
      `读取成绩数：${recordsCount}`,
      `检查时间：${formatShanghaiTime(checkedAt)}`,
      "",
      "这封邮件由本机成绩提醒工具自动发送。"
    ].join("\n")
  };
}

export function formatTestEmail(reason = "邮件配置已通过测试。") {
  return {
    subject: "成绩提醒工具测试邮件",
    text: [
      reason,
      "",
      "如果你能收到这封邮件，说明 SMTP 和收件邮箱配置可用。",
      "",
      "这封邮件由本机成绩提醒工具自动发送。"
    ].join("\n")
  };
}

export async function sendTestEmail(config, reason) {
  return sendMail(config, formatTestEmail(reason));
}

export async function sendNewScoreEmail(config, records) {
  if (!records.length) return null;
  return sendMail(config, formatNewScoreEmail(records));
}

export async function sendCheckSuccessEmail(config, summary) {
  return sendMail(config, formatCheckSuccessEmail(summary));
}

export async function sendLoginExpiredEmail(config) {
  return sendMail(config, formatLoginExpiredEmail());
}

export async function sendMail(config, message) {
  const { default: nodemailer } = await import("nodemailer");
  const transporter = nodemailer.createTransport({
    host: config.smtpHost,
    port: Number(config.smtpPort || 465),
    secure: String(config.smtpPort || "465") === "465",
    auth: {
      user: config.smtpUser,
      pass: config.smtpPass
    }
  });

  return transporter.sendMail({
    from: config.smtpUser,
    to: config.recipientEmail,
    subject: message.subject,
    text: message.text
  });
}

function formatShanghaiTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value || "");

  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  })
    .format(date)
    .replace(/\//g, "-");
}
