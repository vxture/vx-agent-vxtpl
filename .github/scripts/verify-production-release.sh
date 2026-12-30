#!/usr/bin/env bash
# Verify the exact release before approval and again before writing to the host.
set -euo pipefail

fail() { printf 'Release verification failed: %s\n' "$*" >&2; exit 1; }

[[ "$BUILD_RUN_ID" =~ ^[1-9][0-9]{0,19}$ && "$BUILD_ATTEMPT" =~ ^[1-9][0-9]{0,8}$ ]] ||
  fail "Supply a build run ID and attempt"
[[ "${REQUESTED_RELEASE_TAG:-}" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] ||
  fail "Supply a production release tag in vX.Y.Z format"
[[ "$GITHUB_REF" == refs/heads/main ]] || fail "Run deploy from main"
[[ -n "$ACR_REGISTRY" && -n "$ACR_NAMESPACE" ]] || fail "Missing mirror registry configuration"

repository_endpoint="repos/$GITHUB_REPOSITORY"
workflow_id="$(gh api "$repository_endpoint/actions/workflows/build.yml" --jq .id)"
run="$(gh api "$repository_endpoint/actions/runs/$BUILD_RUN_ID/attempts/$BUILD_ATTEMPT")"
tag="$(jq -er '.head_branch' <<< "$run")"
sha="$(jq -er '.head_sha' <<< "$run")"
[[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ && "$sha" =~ ^[0-9a-f]{40}$ ]] || fail "Build is not a production release"
jq -e --arg workflow "$workflow_id" --arg run "$BUILD_RUN_ID" --arg attempt "$BUILD_ATTEMPT" \
  --arg repo "$GITHUB_REPOSITORY" '
    (.workflow_id|tostring) == $workflow and (.id|tostring) == $run and (.run_attempt|tostring) == $attempt and
    .path == ".github/workflows/build.yml" and .repository.full_name == $repo and .head_repository.full_name == $repo and
    (.event == "push" or .event == "workflow_dispatch") and .status == "completed" and .conclusion == "success"
  ' <<< "$run" >/dev/null || fail "Build is not a successful attempt from this repository"
[[ "$tag" == "$REQUESTED_RELEASE_TAG" ]] || fail "Requested release tag does not match the selected build"

object="$(gh api "$repository_endpoint/git/ref/tags/$tag" --jq .object)"
for depth in {1..8}; do
  ref_sha="$(jq -er '.sha | select(test("^[0-9a-f]{40}$"))' <<< "$object")"
  kind="$(jq -er .type <<< "$object")"
  [[ "$kind" == tag ]] || break
  object="$(gh api "$repository_endpoint/git/tags/$ref_sha" --jq .object)"
done
[[ "$kind" == commit && "$ref_sha" == "$sha" ]] || fail "Tag no longer identifies the build commit"
status="$(gh api "$repository_endpoint/compare/$sha...main" --jq .status)"
[[ "$status" == ahead || "$status" == identical ]] || fail "Release commit is outside main"
if [[ "${GITHUB_EVENT_NAME:-}" == workflow_run && "$status" != identical ]]; then
  fail "Automatic deployment requires the current main commit; dispatch manually to select an older release"
fi
bash "$(dirname "${BASH_SOURCE[0]}")/verify-main-ci.sh" "$sha"

artifact="$(gh api --paginate "$repository_endpoint/actions/runs/$BUILD_RUN_ID/artifacts?per_page=100" |
  jq -esc --arg name "production-release-$BUILD_ATTEMPT" '
    [.[].artifacts[] | select(.name == $name)] | select(length == 1) | .[0] |
    select(.expired == false and .size_in_bytes > 0 and .size_in_bytes <= 10485760)
  ')" || fail "Release artifact missing, expired, duplicated, or oversized"
artifact_id="$(jq -er '.id | tostring | select(test("^[1-9][0-9]{0,19}$"))' <<< "$artifact")"
archive_digest="$(jq -er '.digest | select(test("^sha256:[0-9a-f]{64}$"))' <<< "$artifact")"
[[ -z "${EXPECTED_ARTIFACT_DIGEST:-}" || "$archive_digest" == "$EXPECTED_ARTIFACT_DIGEST" ]] ||
  fail "Release artifact changed after approval"

workspace="$(mktemp -d)"
trap 'rm -rf -- "$workspace"' EXIT
archive="$workspace/release.zip"
gh api "$repository_endpoint/actions/artifacts/$artifact_id/zip" > "$archive"
printf '%s  %s\n' "${archive_digest#sha256:}" "$archive" | sha256sum --check --status ||
  fail "Release artifact does not match its GitHub checksum"
[[ "$(unzip -Z1 "$archive" | LC_ALL=C sort)" == $'release.json\ntrivy-results.sarif' ]] ||
  fail "Unexpected release artifact contents"
unzip -p "$archive" release.json > "$workspace/release.json"
scan_sha="$(unzip -p "$archive" trivy-results.sarif | sha256sum | cut -d ' ' -f 1)"
manifest="$workspace/release.json"
ghcr="ghcr.io/$GHCR_NAMESPACE/$PRODUCT_CODE-app"
acr="$ACR_REGISTRY/$ACR_NAMESPACE/$PRODUCT_CODE-app"

jq -e --arg repo "$GITHUB_REPOSITORY" --arg run "$BUILD_RUN_ID" --arg attempt "$BUILD_ATTEMPT" \
  --arg tag "$tag" --arg sha "$sha" --arg ghcr "$ghcr" --arg acr "$acr" --arg scan "$scan_sha" '
    def digest: type == "string" and test("^sha256:[0-9a-f]{64}$");
    .schema == 1 and .repository == $repo and .workflow == ".github/workflows/build.yml" and
    .run_id == $run and .attempt == $attempt and .tag == $tag and .ref == ("refs/tags/" + $tag) and
    .sha == $sha and .version == $tag and .environment == "production" and
    (.build_time|type == "string" and test("^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$")) and
    .images.ghcr.repository == $ghcr and .images.acr.repository == $acr and
    (.images.ghcr.digest|digest) and (.images.acr.digest|digest) and (.image_config_digest|digest) and
    .scan.repository == $ghcr and .scan.digest == .images.ghcr.digest and .scan.sha256 == $scan
  ' "$manifest" >/dev/null || fail "Release manifest does not match build, registry, or scan evidence"

primary_digest="$(jq -er '.images.ghcr.digest' "$manifest")"
fallback_digest="$(jq -er '.images.acr.digest' "$manifest")"
build_time="$(jq -er .build_time "$manifest")"
config_digest="$(jq -er .image_config_digest "$manifest")"
verify_image() {
  local reference="$1"
  docker pull "$reference" >/dev/null
  [[ "$(docker image inspect "$reference" --format '{{.Id}}')" == "$config_digest" ]] ||
    fail "Image configuration digest does not match the release"
  docker image inspect "$reference" --format '{{json .Config}}' |
    jq -e --arg sha "$sha" --arg version "$tag" --arg time "$build_time" '
      .Labels["org.opencontainers.image.revision"] == $sha and
      .Labels["org.opencontainers.image.version"] == $version and
      .Labels["org.opencontainers.image.created"] == $time and .Labels["com.vxture.deploy-stage"] == "production" and
      (.Env | index("APP_VERSION=" + $version) != null and index("DEPLOY_STAGE=production") != null
        and index("GIT_SHA=" + $sha) != null and index("BUILD_TIME=" + $time) != null)
    ' >/dev/null || fail "Image configuration does not match the release"
}
verify_image "$ghcr@$primary_digest"
if [[ "${1:-}" == --with-mirror ]]; then verify_image "$acr@$fallback_digest"; fi

cp "$manifest" "$RUNNER_TEMP/vxtpl-release.json"
{
  echo "sha=$sha"
  echo "tag=$tag"
  echo "primary_digest=$primary_digest"
  echo "fallback_digest=$fallback_digest"
  echo "artifact_digest=$archive_digest"
} >> "$GITHUB_OUTPUT"
printf 'Verified %s at %s from build %s, attempt %s\n' "$tag" "$sha" "$BUILD_RUN_ID" "$BUILD_ATTEMPT"
