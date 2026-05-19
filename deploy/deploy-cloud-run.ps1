# Deploy API server to Google Cloud Run (project: aiseekho-challenge-1)
# Usage: .\deploy\deploy-cloud-run.ps1
# Requires: gcloud auth, deploy/env.yaml (copy from env.cloudrun.example.yaml)

$ErrorActionPreference = "Stop"

$ProjectId = "aiseekho-challenge-1"
$Region = "us-central1"
$ServiceName = "bid-engine-api"
$EnvFile = Join-Path $PSScriptRoot "env.yaml"
$Root = Split-Path $PSScriptRoot -Parent

if (-not (Test-Path $EnvFile)) {
  Write-Host "Missing $EnvFile"
  Write-Host "Copy deploy/env.cloudrun.example.yaml to deploy/env.yaml and set production secrets."
  exit 1
}

Set-Location $Root

Write-Host "Setting gcloud project to $ProjectId..."
gcloud config set project $ProjectId

Write-Host "Enabling required APIs..."
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com --quiet

Write-Host "Deploying $ServiceName to Cloud Run..."
$CloudSqlInstance = "${ProjectId}:${Region}:bid-engine-pg"

gcloud run deploy $ServiceName `
  --source . `
  --region $Region `
  --platform managed `
  --allow-unauthenticated `
  --env-vars-file $EnvFile `
  --add-cloudsql-instances $CloudSqlInstance `
  --memory 1Gi `
  --cpu 1 `
  --min-instances 0 `
  --max-instances 5 `
  --port 8080 `
  --quiet

$url = gcloud run services describe $ServiceName --region $Region --format "value(status.url)"
Write-Host ""
Write-Host "Live URL: $url"
Write-Host "Health:   $url/api/healthz"
Write-Host ""
Write-Host "Verifying health endpoint..."
curl.exe -s -o NUL -w "HTTP %{http_code}`n" "$url/api/healthz"
