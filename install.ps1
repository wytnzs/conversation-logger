Write-Host "============================================" -ForegroundColor Cyan
Write-Host " 客户交流记录 (Conversation Logger)" -ForegroundColor Cyan
Write-Host " 一键安装" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

$projectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$userDir = [Environment]::GetFolderPath("UserProfile")

# 1. Install deps + build
Write-Host "[1/4] 安装依赖..." -ForegroundColor Yellow
Set-Location $projectDir
npm install 2>&1 | Out-Null
Write-Host "      完成" -ForegroundColor Green

Write-Host "[2/4] 编译 TypeScript..." -ForegroundColor Yellow
npm run build 2>&1 | Out-Null
Write-Host "      完成" -ForegroundColor Green

# 2. Check .env
Write-Host "[3/4] 配置飞书凭证..." -ForegroundColor Yellow
$envPath = Join-Path $projectDir ".env"
if (-not (Test-Path $envPath)) {
    Write-Host ""
    Write-Host "需要飞书应用凭证。请去飞书开放平台创建企业自建应用：" -ForegroundColor White
    Write-Host "https://open.feishu.cn/app" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "创建后获取以下信息：" -ForegroundColor White
    $appId = Read-Host "  FEISHU_APP_ID"
    $appSecret = Read-Host "  FEISHU_APP_SECRET"
    $appToken = Read-Host "  FEISHU_APP_TOKEN"

    @"
FEISHU_APP_ID=$appId
FEISHU_APP_SECRET=$appSecret
FEISHU_APP_TOKEN=$appToken
"@ | Out-File -FilePath $envPath -Encoding utf8
    Write-Host "      已保存到 .env" -ForegroundColor Green
} else {
    Write-Host "      已存在 .env" -ForegroundColor Green
}

# 3. Create table
Write-Host "[4/4] 创建飞书表格..." -ForegroundColor Yellow
$tableId = node dist/setup.js 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host $tableId
} else {
    Write-Host "      创建失败，请手动在飞书中创建表格并设置 FEISHU_TABLE_ID" -ForegroundColor Red
}

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host " 安装完成！" -ForegroundColor Green
Write-Host ""
Write-Host " 将表格分享给 Hermes：" -ForegroundColor White
Write-Host " 1. 打开飞书多维表格，右上角「分享」" -ForegroundColor White
Write-Host " 2. 添加 Hermes 并设为「可编辑」" -ForegroundColor White
Write-Host " 3. Hermes 也安装本工具，配相同的 env" -ForegroundColor White
Write-Host ""
Write-Host " 提供 3 个工具:" -ForegroundColor White
Write-Host "   log_conversation / search_history / get_customer_summary" -ForegroundColor White
Write-Host "============================================" -ForegroundColor Cyan
