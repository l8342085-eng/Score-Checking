import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import {
  __setActiveLoginContextForTest,
  acquireCheckContext,
  fetchGradeRecords,
  GradeTableNotFoundError,
  launchContext,
  LoginRequiredError,
  readTableRows,
  startLogin
} from "../src/browserChecker.js";
import { browserProfileDir, ensureLocalDirs } from "../src/paths.js";

const COURSE = "\u8bfe\u7a0b\u540d\u79f0";
const CREDIT = "\u5b66\u5206";
const SCORE = "\u603b\u8bc4\u6210\u7ee9";
const ENGLISH = "\u5927\u5b66\u82f1\u8bed";
const LINEAR = "\u7ebf\u6027\u4ee3\u6570";

test("launchContext starts Chromium with the fixed persistent browser profile", async () => {
  let launchedWithProfile = "";
  let launchedWithOptions = null;
  const fakeChromium = {
    launchPersistentContext: async (profileDir, options) => {
      launchedWithProfile = profileDir;
      launchedWithOptions = options;
      return { close: async () => {} };
    }
  };

  await launchContext(
    { chromePath: "C:\\Chrome\\chrome.exe" },
    { headless: true, chromium: fakeChromium }
  );

  assert.equal(launchedWithProfile, browserProfileDir);
  assert.equal(launchedWithOptions.executablePath, "C:\\Chrome\\chrome.exe");
  assert.equal(launchedWithOptions.headless, true);
  assert.equal(launchedWithOptions.storageState, undefined);
});

test("acquireCheckContext preserves existing files in the fixed browser profile", async () => {
  await ensureLocalDirs();
  const markerPath = path.join(browserProfileDir, "profile-preserve-test.txt");
  await fs.writeFile(markerPath, "keep", "utf8");

  try {
    const lease = await acquireCheckContext({}, async () => ({
      pages: () => [],
      close: async () => {}
    }));
    await lease.release();

    assert.equal(await fs.readFile(markerPath, "utf8"), "keep");
  } finally {
    await fs.rm(markerPath, { force: true });
    __setActiveLoginContextForTest(null);
  }
});

test("acquireCheckContext reuses an open login context instead of launching another Chrome", async () => {
  let launched = false;
  let closed = false;
  const activeContext = {
    close: async () => {
      closed = true;
    }
  };

  __setActiveLoginContextForTest(activeContext);
  const lease = await acquireCheckContext({}, async () => {
    launched = true;
    throw new Error("should not launch");
  });

  assert.equal(lease.context, activeContext);
  assert.equal(lease.shouldClose, false);
  assert.equal(launched, false);

  await lease.release();
  assert.equal(closed, false);

  __setActiveLoginContextForTest(null);
});

test("startLogin reuses the controlled browser window when it is already open", async () => {
  let launched = false;
  let navigatedTo = "";
  const page = {
    goto: async (url) => {
      navigatedTo = url;
    },
    url: () => navigatedTo
  };
  const activeContext = {
    on: () => {},
    pages: () => [page],
    close: async () => {}
  };

  __setActiveLoginContextForTest(activeContext);
  const result = await startLogin(
    { loginUrl: "https://login.example.edu/Login" },
    async () => {
      launched = true;
      throw new Error("should not launch");
    }
  );

  assert.equal(launched, false);
  assert.equal(result.url, "https://login.example.edu/Login");

  __setActiveLoginContextForTest(null);
});

test("fetchGradeRecords launches an automatic check against the grade page when the login session is valid", async () => {
  let navigatedTo = "";
  let closed = false;
  let evaluateCalls = 0;
  const page = {
    goto: async (url) => {
      navigatedTo = url;
    },
    url: () => "https://jwglnew.hunnu.edu.cn/eams/homeExt.action",
    evaluate: async () => {
      evaluateCalls += 1;
      if (evaluateCalls === 1) return false;
      if (evaluateCalls === 2) return "2025-2026 2";
      if (evaluateCalls === 3) return undefined;
      return "\u6210\u7ee9\u67e5\u8be2\n2025-2026\u5b66\u5e742\u5b66\u671f";
    },
    waitForLoadState: async () => {},
    waitForTimeout: async () => {},
    $$eval: async () => [
      [COURSE, CREDIT, SCORE],
      [ENGLISH, "2", "92"]
    ],
    frames: () => []
  };

  const records = await fetchGradeRecords(
    {
      gradeUrl: "https://jwglnew.hunnu.edu.cn/eams/homeExt.action",
      targetTerm: "2025-2026 2"
    },
    async () => ({
      pages: () => [page],
      close: async () => {
        closed = true;
      }
    })
  );

  assert.equal(navigatedTo, "https://jwglnew.hunnu.edu.cn/eams/homeExt.action");
  assert.equal(closed, true);
  assert.equal(records[0].courseName, ENGLISH);
});

test("fetchGradeRecords treats a QR verification page as login required instead of zero grades", async () => {
  const page = {
    url: () => "https://jwglnew.hunnu.edu.cn/eams/homeExt.action",
    evaluate: async (fn) => {
      const previousDocument = globalThis.document;
      globalThis.document = {
        body: { innerText: "\u8bf7\u4f7f\u7528\u5fae\u4fe1\u626b\u7801\n\u4e8c\u7ef4\u7801" }
      };
      try {
        return fn();
      } finally {
        globalThis.document = previousDocument;
      }
    },
    waitForLoadState: async () => {},
    $$eval: async () => [],
    frames: () => []
  };

  __setActiveLoginContextForTest({
    pages: () => [page],
    close: async () => {}
  });

  await assert.rejects(
    () =>
      fetchGradeRecords({
        gradeUrl: "https://jwglnew.hunnu.edu.cn/eams/homeExt.action"
      }),
    LoginRequiredError
  );

  __setActiveLoginContextForTest(null);
});

test("fetchGradeRecords reads the current manual page when reusing the login context", async () => {
  let gotoCount = 0;
  const page = {
    goto: async () => {
      gotoCount += 1;
    },
    url: () => "https://jwglnew.hunnu.edu.cn/eams/homeExt.action",
    evaluate: async () => "",
    waitForLoadState: async () => {},
    waitForTimeout: async () => {},
    $$eval: async () => [
      [COURSE, CREDIT, SCORE],
      [ENGLISH, "2", "92"]
    ],
    frames: () => []
  };
  const activeContext = {
    pages: () => [page],
    close: async () => {}
  };

  __setActiveLoginContextForTest(activeContext);
  const records = await fetchGradeRecords({
    gradeUrl: "https://jwglnew.hunnu.edu.cn/eams/homeExt.action"
  });

  assert.equal(gotoCount, 0);
  assert.equal(records[0].courseName, ENGLISH);

  __setActiveLoginContextForTest(null);
});

test("fetchGradeRecords does not change selects or click query buttons in manual page mode", async () => {
  let evaluateCount = 0;
  const page = {
    goto: async () => {
      throw new Error("manual mode must not navigate");
    },
    url: () => "https://jwglnew.hunnu.edu.cn/eams/homeExt.action",
    evaluate: async () => {
      evaluateCount += 1;
      return "";
    },
    waitForLoadState: async () => {},
    waitForTimeout: async () => {
      throw new Error("manual mode must not wait for automation after clicking");
    },
    $$eval: async () => [
      [COURSE, CREDIT, SCORE],
      [ENGLISH, "2", "92"]
    ],
    frames: () => []
  };

  __setActiveLoginContextForTest({
    pages: () => [page],
    close: async () => {}
  });

  await fetchGradeRecords({
    gradeUrl: "https://jwglnew.hunnu.edu.cn/eams/homeExt.action"
  });

  assert.equal(evaluateCount, 2);

  __setActiveLoginContextForTest(null);
});

test("readTableRows collects table rows from child frames", async () => {
  const page = {
    $$eval: async () => [],
    frames: () => [
      {
        $$eval: async () => [
          [COURSE, CREDIT, SCORE],
          [ENGLISH, "2", "92"]
        ]
      }
    ]
  };

  const rows = await readTableRows(page);

  assert.deepEqual(rows, [
    [COURSE, CREDIT, SCORE],
    [ENGLISH, "2", "92"]
  ]);
});

test("fetchGradeRecords scans all open manual pages and uses the page that contains grades", async () => {
  const emptyPage = {
    url: () => "https://jwglnew.hunnu.edu.cn/eams/homeExt.action",
    evaluate: async () => "",
    waitForLoadState: async () => {},
    $$eval: async () => [],
    frames: () => []
  };
  const gradePage = {
    url: () => "https://jwglnew.hunnu.edu.cn/eams/homeExt.action",
    evaluate: async () => "",
    waitForLoadState: async () => {},
    $$eval: async () => [
      [COURSE, CREDIT, SCORE],
      [LINEAR, "3", "88"]
    ],
    frames: () => []
  };

  __setActiveLoginContextForTest({
    pages: () => [gradePage, emptyPage],
    close: async () => {}
  });

  const records = await fetchGradeRecords({
    gradeUrl: "https://jwglnew.hunnu.edu.cn/eams/homeExt.action"
  });

  assert.equal(records[0].courseName, LINEAR);

  __setActiveLoginContextForTest(null);
});

test("fetchGradeRecords accepts an empty target-term grade page as a valid zero-record baseline", async () => {
  const emptyCurrentTermText = [
    "\u6211\u7684\u6210\u7ee9",
    "\u6210\u7ee9\u4e0e\u8003\u8bd5",
    "\u5b66\u5e74\u5b66\u671f\uff1a2025-2026\u5b66\u5e742\u5b66\u671f",
    "\u6682\u65e0\u6570\u636e"
  ].join("\n");
  let evaluateCalls = 0;
  const page = {
    url: () => "https://jwglnew.hunnu.edu.cn/eams/homeExt.action",
    evaluate: async () => {
      evaluateCalls += 1;
      return evaluateCalls === 1 ? false : emptyCurrentTermText;
    },
    waitForLoadState: async () => {},
    $$eval: async () => [],
    frames: () => []
  };

  __setActiveLoginContextForTest({
    pages: () => [page],
    close: async () => {}
  });

  const records = await fetchGradeRecords({
    gradeUrl: "https://jwglnew.hunnu.edu.cn/eams/homeExt.action",
    targetTerm: "2025-2026 2"
  });

  assert.deepEqual(records, []);

  __setActiveLoginContextForTest(null);
});

test("fetchGradeRecords accepts the empty HUNNU target-term table header shown before scores exist", async () => {
  const currentTermText = [
    "\u6211\u7684\u6210\u7ee9",
    "\u6210\u7ee9\u4e0e\u8003\u8bd5",
    "\u5b66\u5e74\u5b66\u671f\uff1a2025-2026\u5b66\u5e742\u5b66\u671f",
    "\u8bfe\u7a0b\u4ee3\u7801",
    "\u8bfe\u7a0b\u5e8f\u53f7",
    "\u8bfe\u7a0b\u540d\u79f0",
    "\u8bfe\u7a0b\u7c7b\u522b",
    "\u5b66\u5206"
  ].join("\n");
  let evaluateCalls = 0;
  const page = {
    url: () => "https://jwglnew.hunnu.edu.cn/eams/homeExt.action",
    evaluate: async () => {
      evaluateCalls += 1;
      return evaluateCalls === 1 ? false : currentTermText;
    },
    waitForLoadState: async () => {},
    $$eval: async () => [
      [
        "\u8bfe\u7a0b\u4ee3\u7801",
        "\u8bfe\u7a0b\u5e8f\u53f7",
        "\u8bfe\u7a0b\u540d\u79f0",
        "\u8bfe\u7a0b\u7c7b\u522b",
        "\u5b66\u5206"
      ]
    ],
    frames: () => []
  };

  __setActiveLoginContextForTest({
    pages: () => [page],
    close: async () => {}
  });

  const records = await fetchGradeRecords({
    gradeUrl: "https://jwglnew.hunnu.edu.cn/eams/homeExt.action",
    targetTerm: "2025-2026 2"
  });

  assert.deepEqual(records, []);

  __setActiveLoginContextForTest(null);
});

test("fetchGradeRecords rejects a previous-term empty grade table header", async () => {
  const previousTermText = [
    "\u6211\u7684\u6210\u7ee9",
    "\u6210\u7ee9\u4e0e\u8003\u8bd5",
    "\u5b66\u5e74\u5b66\u671f\uff1a2025-2026\u5b66\u5e741\u5b66\u671f",
    "\u8bfe\u7a0b\u540d\u79f0",
    "\u5b66\u5206"
  ].join("\n");
  let evaluateCalls = 0;
  const page = {
    url: () => "https://jwglnew.hunnu.edu.cn/eams/homeExt.action",
    evaluate: async () => {
      evaluateCalls += 1;
      return evaluateCalls === 1 ? false : previousTermText;
    },
    waitForLoadState: async () => {},
    $$eval: async () => [
      [
        "\u8bfe\u7a0b\u4ee3\u7801",
        "\u8bfe\u7a0b\u5e8f\u53f7",
        "\u8bfe\u7a0b\u540d\u79f0",
        "\u8bfe\u7a0b\u7c7b\u522b",
        "\u5b66\u5206"
      ]
    ],
    frames: () => []
  };

  __setActiveLoginContextForTest({
    pages: () => [page],
    close: async () => {}
  });

  await assert.rejects(
    () =>
      fetchGradeRecords({
        gradeUrl: "https://jwglnew.hunnu.edu.cn/eams/homeExt.action",
        targetTerm: "2025-2026 2"
      }),
    GradeTableNotFoundError
  );

  __setActiveLoginContextForTest(null);
});

test("fetchGradeRecords still rejects an unrelated empty page", async () => {
  let evaluateCalls = 0;
  const page = {
    url: () => "https://jwglnew.hunnu.edu.cn/eams/homeExt.action",
    evaluate: async () => {
      evaluateCalls += 1;
      return evaluateCalls === 1 ? false : "\u9996\u9875\n\u901a\u77e5\u516c\u544a\n\u6682\u65e0\u6570\u636e";
    },
    waitForLoadState: async () => {},
    $$eval: async () => [],
    frames: () => []
  };

  __setActiveLoginContextForTest({
    pages: () => [page],
    close: async () => {}
  });

  await assert.rejects(
    () =>
      fetchGradeRecords({
        gradeUrl: "https://jwglnew.hunnu.edu.cn/eams/homeExt.action",
        targetTerm: "2025-2026 2"
      }),
    GradeTableNotFoundError
  );

  __setActiveLoginContextForTest(null);
});
