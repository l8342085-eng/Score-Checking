# Local Sharing Friendly Start Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the local score reminder tool easier for classmates to start from a clean downloaded folder.

**Architecture:** Keep the existing local Node.js app unchanged. Improve only the Windows launcher and user documentation so first-run setup checks happen before the app starts, and classmates have clear setup, sharing, and troubleshooting instructions.

**Tech Stack:** Windows batch script, Node.js, npm, existing Node test runner.

---

## File Structure

- `start-ui.bat`: Windows launcher. It should check for Node.js and npm, install dependencies on first run, start the local UI, and keep readable error messages on screen.
- `README.md`: User-facing Chinese guide for local sharing. It should explain prerequisites, first-time setup, normal use, safe sharing, private files, and common problems.

## Task 1: Friendly Launcher

**Files:**
- Modify: `start-ui.bat`

- [ ] **Step 1: Replace the launcher with preflight checks**

Replace the full contents of `start-ui.bat` with:

```bat
@echo off
setlocal
cd /d "%~dp0"

echo Score Reminder local launcher
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found.
  echo Please install the Node.js LTS version from https://nodejs.org/
  echo After installing Node.js, close this window and run start-ui.bat again.
  echo.
  pause
  exit /b 1
)

where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo npm was not found.
  echo Please reinstall the Node.js LTS version and make sure npm is included.
  echo.
  pause
  exit /b 1
)

if not exist "package.json" (
  echo package.json was not found.
  echo Please run this file from the complete score-checking project folder.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo First run detected. Installing dependencies...
  echo This may take a few minutes.
  echo.
  call npm.cmd install
  if errorlevel 1 (
    echo.
    echo Dependency installation failed.
    echo Please check your network connection, then run start-ui.bat again.
    echo.
    pause
    exit /b 1
  )
  echo.
)

echo Starting the local management page...
start "Score Checker UI" cmd /k "npm.cmd start"
timeout /t 2 >nul
start "" "http://127.0.0.1:30619/"

endlocal
```

- [ ] **Step 2: Check batch syntax by launching it**

Run:

```powershell
.\start-ui.bat
```

Expected:
- If Node.js and dependencies are present, a second terminal opens for the app.
- The browser opens `http://127.0.0.1:30619/`.
- No syntax error appears before the app starts.

- [ ] **Step 3: Commit launcher change**

Run:

```powershell
git add start-ui.bat
git commit -m "Improve local launcher first-run checks"
```

## Task 2: Classmate-Facing README

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Replace README with the local sharing guide**

Replace the full contents of `README.md` with:

```markdown
# 成绩提醒工具

这是一个在自己电脑上运行的成绩提醒小工具。它会用本机 Chrome 保存你手动登录后的教务系统会话，定时检查成绩页，发现新出的成绩后用 QQ/163 SMTP 发邮件提醒。

这个工具不是网站服务。每个人都要在自己的电脑上运行，自己的登录状态、邮箱授权码和成绩记录只保存在自己的电脑里。

## 适合谁使用

- 使用 Windows 电脑。
- 可以手动登录学校教务系统。
- 愿意让工具在本机定时检查成绩页。
- 有 QQ 邮箱、163 邮箱，或其他支持 SMTP 的邮箱。

## 第一次使用

### 1. 安装 Node.js

先安装 Node.js LTS 版本：

https://nodejs.org/

安装完成后，重新打开项目文件夹。

### 2. 启动本地管理页面

双击：

```text
start-ui.bat
```

第一次启动时，脚本会自动安装运行依赖。这个过程可能需要几分钟。

启动成功后，浏览器会打开：

```text
http://127.0.0.1:30619/
```

如果浏览器没有自动打开，可以手动复制这个地址到浏览器。

### 3. 填写设置

进入“设置向导”，填写：

- 登录页
- 成绩页
- 目标学期
- 发件邮箱
- SMTP 授权码
- 收件邮箱
- Chrome 路径
- 检查时间

填写后点“保存配置”，再点“测试邮件”。

### 4. 完成教务系统登录

点“打开登录页”，在打开的学校页面里手动完成验证码、短信或扫码登录。

如果登录后没有直接看到成绩表，请在学校系统里手动点到成绩查询页面。

### 5. 建立第一次基线

确认学校页面上能看到目标学期的成绩表后，回到“状态”，点“立即检查”。

第一次成功读取会建立成绩基线，并发送一封测试邮件。之后工具会用新的检查结果和这个基线对比，只提醒新增成绩。

### 6. 安装定时任务

进入“定时”，点“安装定时任务”。之后 Windows 会按你设置的时间运行检查。

## 常用入口

- `start-ui.bat`：打开本地管理页面。
- `check-now.bat`：马上检查一次。
- `login.bat`：登录过期时重新打开学校登录页。
- `check-scheduled.bat`：给 Windows 定时任务使用，平时不用手动点。

## 本地私密文件

这些文件只属于你自己，不要发给别人，也不要上传到公开仓库：

- `.env`：邮箱和网址配置，包含 SMTP 授权码。
- `.local/browser-profile/`：Chrome 登录会话。
- `.local/state.json`：成绩基线、提醒记录和检查状态。
- `.local/score-checker.log`：运行日志。

项目已经配置了 `.gitignore`，正常使用 Git 时这些文件不会被提交。但如果你直接压缩整个文件夹分享，请自己确认没有把这些文件夹和文件打包进去。

## 分享给同学

推荐方式：

1. 上传到 GitHub，让同学从 GitHub 下载干净代码。
2. 或者从一个干净副本打包压缩，确认不包含 `.env`、`.local/`、`node_modules/`。

不要直接把自己正在使用的项目文件夹完整压缩发给别人，因为里面可能有你的邮箱授权码、登录会话和成绩记录。

同学拿到项目后，只需要：

1. 安装 Node.js LTS。
2. 解压或下载项目。
3. 双击 `start-ui.bat`。
4. 按“第一次使用”的步骤完成自己的配置和登录。

## 常见问题

### 双击 start-ui.bat 后提示找不到 Node.js

说明电脑还没装 Node.js，或者安装后没有重新打开窗口。安装 Node.js LTS 后，再双击 `start-ui.bat`。

### 第一次启动一直在安装依赖

第一次启动会运行依赖安装，网络慢时会等一会儿。如果失败，检查网络后重新双击 `start-ui.bat`。

### 邮件测试失败

检查发件邮箱、SMTP 授权码、SMTP 服务器和端口。QQ 邮箱、163 邮箱一般需要在邮箱设置里单独开启 SMTP，并使用授权码，不是邮箱登录密码。

### 提示需要重新登录

说明学校登录状态过期。双击 `login.bat`，或在管理页面点击“打开登录页”，重新完成登录。

### 立即检查时找不到成绩表

先在打开的学校系统窗口里手动进入成绩查询页面，确认能看到目标学期的成绩表，再回到管理页面点“立即检查”。

### 定时任务没有提醒

先打开管理页面看“日志”和“状态”。如果电脑关机、睡眠、断网，或者登录过期，定时检查都可能失败。

## 注意

- 工具不会保存教务系统账号密码。
- 有验证码、短信或扫码时，需要你本人完成验证。
- 湖南师大教务系统可能多个页面共用同一个网址；首次建立基线时，只保存“设置向导”里的目标学期成绩。
- 如果误建了旧学期基线，可以在“状态”里点“重置基线”。
- 如果学校页面结构变化，成绩表可能需要重新适配。
- 请只用于查询自己的成绩，并遵守学校系统使用规则。
```

- [ ] **Step 2: Review README for private-file guidance**

Run:

```powershell
Select-String -Path README.md -Pattern ".env|.local|node_modules|授权码|GitHub"
```

Expected:
- Output includes the privacy warning for `.env`.
- Output includes the privacy warning for `.local/`.
- Output includes the sharing warning about not packaging `node_modules/`.
- Output includes GitHub sharing guidance.

- [ ] **Step 3: Commit README change**

Run:

```powershell
git add README.md
git commit -m "Document local sharing setup"
```

## Task 3: Final Verification

**Files:**
- Inspect: `start-ui.bat`
- Inspect: `README.md`
- Inspect: `.gitignore`

- [ ] **Step 1: Run automated tests**

Run:

```powershell
npm test
```

Expected:
- The command exits with code 0.
- Node's test runner reports all test files passing.

- [ ] **Step 2: Check launcher still reaches the app**

Run:

```powershell
.\start-ui.bat
```

Expected:
- The launcher opens the app terminal.
- The local page opens at `http://127.0.0.1:30619/`.
- If the app terminal remains open, close it after the check.

- [ ] **Step 3: Confirm private files are not staged or tracked**

Run:

```powershell
git status --short
```

Expected:
- `.env`, `.local/`, and `node_modules/` do not appear as staged or untracked files.
- Only intentional documentation or launcher files appear, if anything remains.

- [ ] **Step 4: Final commit if verification caused any doc-only correction**

Run only if final verification required a small correction:

```powershell
git add start-ui.bat README.md
git commit -m "Polish local sharing setup"
```
