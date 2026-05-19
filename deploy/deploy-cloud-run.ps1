# Deploy bid-engine-api to Cloud Run (project: aiseekho-challenge-1)
# Builds with Dockerfile via `gcloud builds submit` (no Git/repo trigger), then deploys the image.
# New revision receives 100% traffic (same as Console "Serve this revision immediately").
#
# Usage: .\deploy\deploy-cloud-run.ps1
# Requires: gcloud auth, deploy/env.yaml

$ErrorActionPreference = "Stop"

$ProjectId = "aiseekho-challenge-1"
$Region = "us-central1"
$ServiceName = "bid-engine-api"
$EnvFile = Join-Path $PSScriptRoot "env.yaml"
$Root = Split-Path $PSScriptRoot -Parent
$Image = "${Region}-docker.pkg.dev/${ProjectId}/cloud-run/bid-engine-api:latest"
$CloudSqlInstance = "${ProjectId}:${Region}:bid-engine-pg"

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

Write-Host "Ensuring Artifact Registry repo 'cloud-run' exists..."
$prevEap = $ErrorActionPreference
$ErrorActionPreference = "Continue"
gcloud artifacts repositories describe cloud-run --location=$Region 2>&1 | Out-Null
$repoMissing = $LASTEXITCODE -ne 0
$ErrorActionPreference = $prevEap
if ($repoMissing) {
  gcloud artifacts repositories create cloud-run `
    --repository-format=docker `
    --location=$Region `
    --description="Cloud Run images for bid-engine"
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Write-Host "Building container image (Dockerfile) -> $Image ..."
gcloud builds submit . --tag $Image --region $Region --quiet

Write-Host "Deploying $ServiceName (100% traffic to new revision)..."
gcloud run deploy $ServiceName `
  --image $Image `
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
$revision = gcloud run services describe $ServiceName --region $Region --format "value(status.latestReadyRevisionName)"
Write-Host ""
Write-Host "Revision: $revision"
Write-Host "Live URL: $url"
Write-Host "Health:   $url/api/healthz"
Write-Host ""
Write-Host "Verifying health endpoint..."
curl.exe -s -o NUL -w "HTTP %{http_code}`n" "$url/api/healthz"
