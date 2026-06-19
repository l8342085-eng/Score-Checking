import { loadConfig, validateConfig } from "./config.js";
import { GradeTableNotFoundError, LoginRequiredError, fetchGradeRecords } from "./browserChecker.js";
import { buildBaseline, detectNewScores, mergeRecords } from "./gradeDiff.js";
import {
  sendCheckSuccessEmail,
  sendLoginExpiredEmail,
  sendNewScoreEmail,
  sendTestEmail
} from "./email.js";
import {
  addCheck,
  addNotifications,
  loadState,
  markLoginCheckSuccess,
  markLoginExpired,
  saveState
} from "./state.js";
import { appendLog } from "./log.js";
import { envPath } from "./paths.js";
import { requireTargetTermRecords } from "./termFilter.js";

const defaultDependencies = {
  loadConfig,
  validateConfig,
  fetchGradeRecords,
  requireTargetTermRecords,
  loadState,
  saveState,
  sendTestEmail,
  sendNewScoreEmail,
  sendCheckSuccessEmail,
  sendLoginExpiredEmail,
  appendLog,
  getNow: () => new Date().toISOString()
};

export function createRunCheck(overrides = {}) {
  const dependencies = { ...defaultDependencies, ...overrides };

  return async function runCheck(options = {}) {
    const startedAt = dependencies.getNow();
    const config = await dependencies.loadConfig(envPath);
    const errors = dependencies.validateConfig(config);
    if (errors.length) {
      throw new Error(`\u914d\u7f6e\u4e0d\u5b8c\u6574\uff1a${errors.join("; ")}`);
    }

    let state = await dependencies.loadState();

    try {
      const allRecords = await dependencies.fetchGradeRecords(config);
      const records = dependencies.requireTargetTermRecords(allRecords, config.targetTerm);
      const now = dependencies.getNow();

      if (!state.baseline?.records) {
        state.baseline = buildBaseline(records);
        state = markLoginCheckSuccess(state, now);
        state = addCheck(state, {
          status: "baseline-created",
          startedAt,
          finishedAt: now,
          recordsCount: records.length,
          newScoresCount: 0
        });
        await dependencies.sendTestEmail(
          config,
          "\u9996\u6b21\u6210\u529f\u8bfb\u53d6\u76ee\u6807\u5b66\u671f\u6210\u7ee9\uff0c\u5f53\u524d\u6210\u7ee9\u5df2\u4f5c\u4e3a\u57fa\u7ebf\u4fdd\u5b58\u3002"
        );
        state.email.lastTestAt = now;
        state.email.lastError = null;
        await dependencies.saveState(state);
        await dependencies.appendLog(
          records.length
            ? `登录态有效；已为 ${config.targetTerm} 建立基线，共 ${records.length} 条成绩`
            : `登录态有效；成绩页为空；已为 ${config.targetTerm} 建立空基线`
        );
        return { status: "baseline-created", recordsCount: records.length, newScores: [] };
      }

      const detection = detectNewScores(state.baseline, records);
      state.baseline = mergeRecords(
        { ...state.baseline, notifiedKeys: detection.notifiedKeys },
        records
      );

      if (detection.newScores.length) {
        await dependencies.sendNewScoreEmail(config, detection.newScores);
        state = addNotifications(
          state,
          detection.newScores.map((record) => ({
            ...record,
            notifiedAt: now
          }))
        );
      } else if (
        shouldSendCheckSuccessEmail({
          source: options.source,
          status: "ok",
          newScoresCount: detection.newScores.length
        })
      ) {
        await dependencies.sendCheckSuccessEmail(config, {
          targetTerm: config.targetTerm,
          recordsCount: records.length,
          checkedAt: now
        });
      }

      state = markLoginCheckSuccess(state, now);
      state = addCheck(state, {
        status: "ok",
        startedAt,
        finishedAt: now,
        recordsCount: records.length,
        newScoresCount: detection.newScores.length
      });
      await dependencies.saveState(state);
      await dependencies.appendLog(
        records.length
          ? `登录态有效；检查完成：${config.targetTerm} ${records.length} 条成绩，新增 ${detection.newScores.length} 条`
          : `登录态有效；成绩页为空：${config.targetTerm} 当前 0 条成绩，新增 0 条`
      );
      return {
        status: "ok",
        recordsCount: records.length,
        newScores: detection.newScores
      };
    } catch (error) {
      if (error instanceof LoginRequiredError) {
        const now = dependencies.getNow();
        state = markLoginExpired(state, now);
        await dependencies.sendLoginExpiredEmail(config).catch(async (mailError) => {
          state.email.lastError = mailError.message;
          await dependencies.appendLog(`Login notice email failed: ${mailError.message}`, "error");
        });
        state.login.lastExpiredNoticeAt = now;
        state = addCheck(state, {
          status: "login-required",
          startedAt,
          finishedAt: now,
          recordsCount: 0,
          newScoresCount: 0
        });
        await dependencies.saveState(state);
        await dependencies.appendLog("登录过期：需要运行 login.bat 重新完成登录", "warn");
        return {
          status: "login-required",
          newScores: [],
          message: "登录过期，请运行 login.bat 重新完成登录。"
        };
      }

      const now = dependencies.getNow();
      state = addCheck(state, {
        status: "error",
        startedAt,
        finishedAt: now,
        error: error.message,
        recordsCount: 0,
        newScoresCount: 0
      });
      await dependencies.saveState(state);
      await dependencies.appendLog(
        error instanceof GradeTableNotFoundError
          ? `成绩页结构异常：${error.message}`
          : error.message,
        "error"
      );
      throw error;
    }
  };
}

export function shouldSendCheckSuccessEmail({ source, status, newScoresCount } = {}) {
  return source === "manual" && status === "ok" && newScoresCount === 0;
}

export const runCheck = createRunCheck();
