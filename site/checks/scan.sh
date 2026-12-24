#!/usr/bin/env bash
p='(^|[^0-9.])10\.[0-9]+\.[0-9]+\.[0-9]+|192\.168\.[0-9]+\.[0-9]+|172\.(1[6-9]|2[0-9]|3[01])\.[0-9]+\.[0-9]+|169\.254\.[0-9]+\.[0-9]+|100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\.[0-9]+\.[0-9]+|\bf[cd][0-9a-f]{2}:|\bfe80:|/(home|Users|root|tmp|var|private)/|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\b[0-9a-f]{32}\b|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9_-]{20,}|BEGIN [A-Z ]*PRIVATE KEY'
ok='^[0-9]+\+[A-Za-z0-9-]+@users\.noreply\.github\.com$|^noreply@anthropic\.com$|@([a-z0-9-]+\.)*(example(\.(com|org|net))?|invalid|test|localhost)$'
hits() { grep -aoE "$p" | sed -E 's/^[^0-9]?(10\.)/\1/' | grep -viE "$ok"; }
rd() { git "$@" || echo "cannot read: git $*" >&3; }
new() { rd show --format= -U0 --output-indicator-new='>' "$c" -- "$1" | sed -n 's/^>//p'; }
lines() { new "$up$f"; case $up$f in :*) new "./$f" ;; esac; }
export GIT_CONFIG_PARAMETERS="${GIT_CONFIG_PARAMETERS:+$GIT_CONFIG_PARAMETERS }'color.diff=never'"
base=$(git merge-base origin/main HEAD) || exit 2
up=$(git rev-parse --show-cdup) || exit 2
bl=$(mktemp) || exit 2
trap 'rm -f "$bl"' EXIT
pub=
[ -n "${SITE_SRC:-}" ] && pub=$(git -C "$SITE_SRC" show 6a54247:index.html | grep -oE 'mailto:[^"?]+' | head -n 1 | sed 's/^mailto://')
out=$(
  exec 3>&1
  trap 'rm -f "$bl"' EXIT
  rd rev-list --merges "$base"..HEAD | sed 's/^/merge commit, not allowed: /'
  for c in $(rd rev-list --no-merges "$base"..HEAD); do
    id=${c:0:8}
    rd log -1 --format='%an <%ae>%n%cn <%ce>%n%B' "$c" | hits | sed "s|^|$id message: |"
    [ -n "$(git log -1 --format='%(trailers:key=Copied-from)' "$c")" ] && continue
    gen=$(git log -1 --format='%(trailers:key=Generated-by)' "$c")
    rd diff-tree -r -z --no-commit-id --numstat --diff-filter=AMT "$c" |
    while IFS=$'\t' read -r -d '' added _ f; do
      tp= lk=
      [ -n "$gen" ] && case $f in apps/portfolio/*) tp=apps/otta-web/${f#apps/portfolio/} ;; pnpm-lock.yaml) lk=1 ;; esac
      [ -n "$tp" ] && git cat-file -e "$base:$tp" 2>/dev/null || printf '%s\n' "$f" | hits | sed "s|^|$id path: |"
      if [ "$added" = - ] && ! git ls-tree --full-tree "$c" -- ":(literal)$f" | grep -q '^160000 '; then
        { rd cat-file blob "$c:$f" | strings -n 6; rd cat-file blob "$c:$f" | strings -n 6 -el; } | hits
      elif [ -n "$lk" ] && git show "$base:$f" > "$bl" 2>/dev/null && grep -q . "$bl"; then
        { lines | grep -avxFf "$bl" || [ $? = 1 ] || lines; } | hits
      else
        lines | hits
      fi |
      while IFS= read -r m; do
        [ -n "$tp" ] && git show "$base:$tp" 2>/dev/null | grep -qF -- "$m" && continue
        case $f in apps/portfolio/*.html | apps/portfolio/src/kane/*) [ -n "$pub" ] && [ "$m" = "$pub" ] && continue ;; esac
        echo "$id $f: $m"
      done
    done
  done
  for f in "$@"; do
    if [ -f "$f" ] && [ -r "$f" ]; then hits < "$f" | sed "s|^|$f: |"; else echo "cannot read: $f"; fi
  done
)
[ -z "$out" ] || { printf '%s\n' "$out"; false; }
