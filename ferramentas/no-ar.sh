#!/bin/bash
# Roda uma vez no Cloud Shell do projeto: publica o app e autoriza o GitHub a publicar os próximos.
# Não cria chave nem senha. Só a branch main deste repositório (pelo número dele) consegue usar a permissão.
set -eu
P=appbereanos
N=812361765958
REPO=1507303785
cd "$(dirname "$0")/.."
python3 ferramentas/preparar.py
firebase deploy --only hosting,firestore:rules,firestore:indexes --project $P --non-interactive
echo "== NO AR: https://$P.web.app =="

gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com cloudresourcemanager.googleapis.com --project $P
C=publicar@$P.iam.gserviceaccount.com
gcloud iam service-accounts describe $C --project $P >/dev/null 2>&1 || { gcloud iam service-accounts create publicar --display-name "Publicar pelo GitHub" --project $P; sleep 15; }
for R in firebasehosting.admin firebaserules.admin datastore.indexAdmin serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding $P --member "serviceAccount:$C" --role "roles/$R" --condition None --quiet >/dev/null
  echo "papel $R ok"
done
gcloud iam workload-identity-pools describe github --location global --project $P >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools create github --location global --display-name GitHub --project $P
gcloud iam workload-identity-pools providers describe bereanos --workload-identity-pool github --location global --project $P >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools providers create-oidc bereanos --workload-identity-pool github --location global --project $P \
    --issuer-uri https://token.actions.githubusercontent.com \
    --attribute-mapping "google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
    --attribute-condition "assertion.repository_id=='$REPO' && assertion.ref=='refs/heads/main'"
gcloud iam service-accounts add-iam-policy-binding $C --project $P --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/projects/$N/locations/global/workloadIdentityPools/github/attribute.repository_id/$REPO" --quiet >/dev/null
echo "== GITHUB AUTORIZADO =="
