#!/usr/bin/env bash
p='(^|[^0-9.])10\.[0-9]+\.[0-9]+\.[0-9]+|192\.168\.[0-9]+\.[0-9]+|172\.(1[6-9]|2[0-9]|3[01])\.[0-9]+\.[0-9]+|169\.254\.[0-9]+\.[0-9]+|100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\.[0-9]+\.[0-9]+|\bf[cd][0-9a-f]{2}:|\bfe80:|/(home|Users|root|tmp|var|private)/|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\b[0-9a-f]{32}\b|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9_-]{20,}|BEGIN [A-Z ]*PRIVATE KEY'
ok='^[0-9]+\+[A-Za-z0-9-]+@users\.noreply\.github\.com$|^noreply@anthropic\.com$|@([a-z0-9-]+\.)*(example(\.(com|org|net))?|invalid|test|localhost)$'
x='\b[fF][cdCD][0-9a-fA-F]{2}:|\b[fF][eE]80:'
h=$(printf '\200-\377') e="[A-Za-z0-9._%+$h-]+@[A-Za-z0-9.$h-]+\.[A-Za-z$h]{2,}"
a='[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}'
v=$(printf '\302[\200-\240\255]|\315\217|\330\234|\341\205[\237\240]|\341\232\200|\341\236[\264\265]|\341\240[\213-\217]|\342\200[\200-\217\250-\257]|\342\201[\237-\257]')
v=$v$(printf '|\342\240\200|\343\200\200|\343\205\244|\357\270[\200-\217]|\357\273\277|\357\276\240|\357\277[\260-\273]|\360\233\262[\240-\243]|\360\235\205[\263-\272]|\363\240[\200-\277][\200-\277]')
k="([[:cntrl:]]|$v)"
w() { printf '%s' "$1" | sed -E "s/\\\\b/~/g; s#(\[[^]]*\]|\\\\\.|[A-Za-z0-9/@_: -])([+*]|\{[0-9,]+\})?#($2*\1)\2#g; s/~/\\\\b/g"; }
all() { local w; w=$(printf '%s\n' "$1" | grep -aoE "$a") && ! printf '%s\n' "$w" | grep -aqv "${@:2}"; }
u() {
  awk 'function f(i, k) { for (i = 1; i <= m; i++) { k = o[i]; while (c[k] > n[k]) { print k; n[k]++ } delete c[k] } m = 0 }
    $0 == "" { f(); s = 1; next } !s { n[$0]++; print; next } !c[$0]++ { o[++m] = $0 } END { f() }'
}
g() { grep -a '[^ -~]' | grep -aviE "$ok" | while IFS= read -r v; do all "$v" -iE "$ok" || printf '%s\n' "$v"; done; }
z() {
  awk -F'\t+' '{ for (i = 1; i <= NF; i++) print $i; for (i = 1; i < NF; i++) print $i "\t" $(i + 1) }' | grep -aE "$k" | grep -aoE "$1" |
    sed -E "s/^$k+//; s/^[^0-9]?$k*(1$k*0$k*\.)/\2/" | grep -a '[A-Za-z./]' | g | awk '!s[$0]++'
}
hits() {
  cat > "$d/i" || echo "cannot read: its temporary copy" >&3
  { grep -aoE "$p" "$d/i" | sed -E 's/^[^0-9]?(10\.)/\1/'; echo
    LC_ALL=C.UTF-8 grep -aoE "$p" "$d/i" | LC_ALL=C.UTF-8 sed -E 's/^[^0-9]?(10\.)/\1/'
    grep -aoE "$x" "$d/i" | grep -a '[A-F]'
    grep -aoE "$e" "$d/i" | g; echo
    tr '\0' '\1' < "$d/i" | z "$r"; echo
    tr '\0' '\1' < "$d/i" | LC_ALL=C.UTF-8 grep -ax '.*' | z "$q"; } | u | grep -aviE "$ok"
}
rd() { git "$1" ${o-} "${@:2}" || echo "cannot read: git $*" >&3; }
new() { o=--no-textconv rd show --format= -U0 --output-indicator-new='>' "$c" -- "$1" | sed -n 's/^>//p'; }
lines() { new "$up$f"; case $up$f in :*) new "./$f" ;; esac; }
b() { rd cat-file blob "$c:$f" | tee "$d/x" | strings -n 5 "$@"; [ "${PIPESTATUS[1]}" = 0 ] || echo "cannot read: its temporary copy" >&3; }
export LC_ALL=C GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null GIT_NO_REPLACE_OBJECTS=1 GIT_ATTR_NOSYSTEM=1
export GIT_CONFIG_PARAMETERS="'color.diff=never' 'diff.relative=false' 'i18n.logOutputEncoding=UTF-8' 'core.attributesFile=/dev/null'"
unset GIT_CONFIG_COUNT GIT_ATTR_SOURCE
q=$(w "$e" '[[:cntrl:]]') r=$(w "$p|$x" "$k")
base=$(git merge-base origin/main HEAD) || exit 2
up=$(git rev-parse --show-cdup) || exit 2
d=$(mktemp -d) || exit 2
trap 'rm -rf "$d"' EXIT
bl=$d/b
pub= o=
[ -n "${SITE_SRC:-}" ] && pub=$(git -C "$SITE_SRC" show 6a54247:index.html | grep -oE 'mailto:[^"?]+' | head -n 1 | sed 's/^mailto://')
out=$(
  exec 3>&1
  trap 'rm -rf "$d"' EXIT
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
        { { b; b -el; } | hits; for y in b L B; do echo; strings -n 5 -e$y "$d/x" | hits; done
          echo; tr '\0' '\n' < "$d/x" | z "$r"
          for y in {1,2}:16{L,B}E {1..4}:32{L,B}E; do echo; tail -c +${y%:*} "$d/x" | iconv -c -f UTF-${y#*:} -t UTF-8 2> /dev/null | tr '\0' '\n' | z "$r"; done; } | u
      elif [ -n "$lk" ] && git show "$base:$f" > "$bl" 2>/dev/null && grep -q . "$bl"; then
        { lines | grep -avxFf "$bl" || [ $? = 1 ] || lines; } | hits
      else
        lines | hits
      fi |
      while IFS= read -r m; do
        [ -n "$tp" ] && git show "$base:$tp" 2>/dev/null | grep -qF -- "$m" && continue
        case $f in apps/portfolio/*.html | apps/portfolio/src/kane/*) [ -n "$pub" ] && all "$m" -xF -- "$pub" && continue ;; esac
        echo "$id $f: $m"
      done
    done
  done
  for f in "$@"; do
    if [ -f "$f" ] && [ -r "$f" ]; then hits < "$f" | sed "s|^|$f: |"; else echo "cannot read: $f"; fi
  done
)
[ -z "$out" ] || { printf '%s\n' "$out" | tr '\1-\10\13-\37\177' '?'; false; }
