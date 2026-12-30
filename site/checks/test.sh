#!/usr/bin/env bash
set -u
checks=$(cd "$(dirname "$0")" && pwd)
t=$(mktemp -d)
trap 'rm -rf "$t"' EXIT
export HOME=$t GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1 LC_ALL=C.UTF-8 \
  GIT_AUTHOR_NAME=t GIT_COMMITTER_NAME=t GIT_AUTHOR_EMAIL=1+t@users.noreply.github.com GIT_COMMITTER_EMAIL=1+t@users.noreply.github.com
at=@ ten=10 b=172 c=192
a10=$ten.20.30.40 a172=$b.16.5.6 a192=$c.168.7.8
person=someone${at}corp-mail.dev owner=kane${at}owner-site.dev t1=dev${at}otta-tmpl.dev t2=$ten.0.0.9
dep="    deprecated: moved in v1.2, write to $person"
hd=src/pages/home
tok=$(printf 'gh%s_%s' p "$(printf 'A%.0s' $(seq 36))")
runs=0 fails=0

check() {
  local name=$1 rc=$2 want=$3 out got
  shift 3
  out=$("$@" 2>&1)
  got=$?
  runs=$((runs + 1))
  if [ "$got" = "$rc" ] && { [ "$want" = '*' ] || [ "$out" = "$want" ]; }; then
    echo "ok   $name"
  else
    fails=$((fails + 1))
    printf 'FAIL %s: exit %s, want %s\n--- got\n%s\n--- want\n%s\n---\n' "$name" "$got" "$rc" "$out" "$want"
  fi
}
fresh() { git checkout -q -f --detach origin/main && git clean -qfdx; }
commit() { git add -A && git commit -q --allow-empty "$@" && id=$(git rev-parse HEAD | cut -c1-8); }
count() { bash "$checks/count.sh"; }
copy() { bash "$checks/copy-check.sh" HEAD "$t/src"; }
scan() { bash "$checks/scan.sh" "$@"; }
with_site() { SITE_SRC=$t/site-src bash "$checks/scan.sh" "$@"; }
failing() { PATH=$t/fail:$PATH bash "$checks/scan.sh"; }
dying() { PATH=$t/die:$PATH bash "$checks/scan.sh" 2>/dev/null; }
no_pattern() { PATH=$t/bb:$PATH bash "$checks/scan.sh"; }
step() { STEP=$1 PATH=$t/git:$PATH bash "$checks/scan.sh"; }
from_sub() { (cd sub && bash "$checks/scan.sh"); }
reread() { rm -f "$t/once"; PATH=$t/bb:$t/reread:$PATH bash "$checks/scan.sh"; }
coloured() { GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=color.$1 GIT_CONFIG_VALUE_0=always bash "$checks/scan.sh"; }
killed() {
  local p l m
  case $(trap -p "$1") in "trap -- '' "*) echo "SIG$1 is ignored in this shell, so the case cannot stop the scan with it"; return 1 ;; esac
  m=$(sed -n 's/^SigBlk:[[:space:]]*//p' /proc/self/status)
  [ -n "$m" ] || { echo "no SigBlk in /proc/self/status, so the case cannot tell whether SIG$1 is blocked"; return 1; }
  (( 0x$m >> ($(kill -l "$1") - 1) & 1 )) && { echo "SIG$1 is blocked in this shell, so the case cannot stop the scan with it"; return 1; }
  rm -rf "$t/held" "$t/tmp" && mkdir "$t/tmp" || return
  HOLD=$2 TMPDIR=$t/tmp PATH=$t/hold:$PATH SITE_SRC=$t/site-src bash "$checks/scan.sh" > /dev/null 2> "$t/tree" & p=$!
  exec 5< "$t/tree"
  while read -r l <&5 && [ "$l" != held ]; do :; done
  [ "$l" = held ] && kill -"$1" "$p" && { wait "$p"; echo > "$t/go"; } 2> /dev/null
  cat <&5 > /dev/null
  exec 5<&-
  [ "$l" = held ] || echo "never held"
  ls -A "$t/tmp"
}
setting() { local r; git config --file "$t/site/.git/config" "$1" "$2"; "${@:3}"; r=$?; git config --file "$t/site/.git/config" --unset "$1"; return $r; }
callers() {
  (cd sub && env -u GIT_CONFIG_GLOBAL -u GIT_CONFIG_NOSYSTEM GIT_CONFIG_SYSTEM="$t/.gitconfig" GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=trailer.cf.key \
    GIT_CONFIG_VALUE_0=Copied-from GIT_CONFIG_PARAMETERS="'diff.relative=true' 'i18n.logOutputEncoding=UTF-16' 'trailer.cf.key=Copied-from'" bash "$checks/scan.sh")
}
callers_names() {
  (hits() { :; }; rd() { :; }; new() { :; }; lines() { :; }; b() { :; }; u() { :; }; all() { :; }; export -f hits rd new lines b u all
   env p=. ok=. x=. h=. e=. k=. o=-n0 c=HEAD f=README.md id=XXXXXXXX gen=1 tp=README.md lk=1 added=- m=x d="$t/no-such-dir" \
     bl="$t/no-such-dir" pub="$person" base=HEAD up=../ out=x y=b a=. v=x w=x bash "$checks/scan.sh")
}
replaced() {
  local x r; x=$(git rev-parse HEAD) r=$(git commit-tree -m alt -p origin/main "origin/main^{tree}") && git update-ref "$1$x" "$r" || return
  env ${2:+GIT_REPLACE_REF_BASE=$1} bash "$checks/scan.sh"; r=$?; git update-ref -d "$1$x"; return $r
}
limited() { (ulimit -f 4; bash "$checks/scan.sh" 2> /dev/null); }
unwritable() {
  mkdir "$t/uw" && chmod 500 "$t/uw" || return; [ -w "$t/uw" ] && { echo "$t/uw stays writable for this user, so the case cannot make one"; return 1; }
  PATH=$t/romk:$PATH bash "$checks/scan.sh" 2> /dev/null
}
locales() { local l; for l in C C.UTF-8 $us; do LC_ALL=$l bash "$checks/scan.sh"; done; }
read_only() { mkdir "$t/ro" && chmod 555 "$t/ro" || return; [ -w "$t/ro" ] && { echo "$t/ro stays writable for this user, so the case cannot make a read-only TMPDIR"; return 1; }; TMPDIR=$t/ro bash "$checks/scan.sh"; }
g=$(command -v grep) gt=$(command -v git)
mkdir "$t/fail" "$t/die" "$t/bb" "$t/git" "$t/reread" "$t/hold" "$t/nomk" "$t/romk" && mkfifo "$t/go" "$t/tree"
printf '#!/bin/sh\nexit 127\n' > "$t/nomk/mktemp"
printf '#!/bin/sh\nd=$(%s "$@") || exit\nchmod 500 "$d" && echo "$d"\n' "$(command -v mktemp)" > "$t/romk/mktemp"
printf '#!/bin/sh\n[ "$1" = -avxFf ] && { cat "$2" - > /dev/null; exit 2; }\nexec %s "$@"\n' "$g" > "$t/fail/grep"
printf '#!/bin/sh\n[ "$1" = -avxFf ] && exit 2\nexec %s "$@"\n' "$g" > "$t/die/grep"
printf '#!/bin/sh\n[ "$1" = -avxFf ] || exec %s "$@"\np=$(cat "$2")\n[ -n "$p" ] || exit 1\nexec %s -avxF -e "$p"\n' "$g" "$g" > "$t/bb/grep"
printf '#!/bin/sh\n[ "$1" = "$STEP" ] && exit 128\nexec %s "$@"\n' "$gt" > "$t/git/git"
printf '#!/bin/sh\ncase "$1 $2" in "show "*:pnpm-lock.yaml) [ -e %s/once ] && exit 128; : > %s/once ;; esac\nexec %s "$@"\n' "$t" "$t" "$gt" > "$t/reread/git"
printf '#!/bin/sh\ncase "$1 $2" in $HOLD) [ -e %s/held ] || { : > %s/held; echo held > %s/tree; read x < %s/go; } ;; esac\nexec %s "$@"\n' "$t" "$t" "$t" "$t" "$gt" > "$t/hold/git"
chmod +x "$t/fail/grep" "$t/die/grep" "$t/bb/grep" "$t/git/git" "$t/reread/git" "$t/hold/git" "$t/nomk/mktemp" "$t/romk/mktemp"

git init -q -b main "$t/src" && cd "$t/src" || exit 2
mkdir -p "lib/sub dir"
echo a > lib/a.txt && echo b > lib/b.txt && echo c > "lib/sub dir/c.txt" && echo u > lib/ünï.txt && echo d > lib/d.txt
commit -m source
sha=$(git rev-parse --short=7 HEAD)
cf="Copied-from: me/src@$sha lib -> vendor/lib"

git init -q -b main "$t/site-src" && cd "$t/site-src" || exit 2
echo "<a href=\"mailto:$owner\">mail</a>" > index.html
commit -m site && git tag 6a54247

git init -q -b main "$t/site" && cd "$t/site" || exit 2
mkdir -p apps/otta-web/$hd vendor/lib
echo "$t1 $t2" > apps/otta-web/tmpl.txt
echo 'export const HomePage = () => null;' > apps/otta-web/$hd/HomePage.tsx
cp "$t/src/lib/b.txt" vendor/lib/b.txt
echo base > README.md
seq 5 > five.txt
printf '%s\n\n' "$dep" > pnpm-lock.yaml
mkdir sub && echo "$dep" > sub/pnpm-lock.yaml
commit -m base
git update-ref refs/remotes/origin/main HEAD

cpa() { mkdir -p vendor/lib && cp "$t/src/lib/a.txt" vendor/lib/a.txt; }

fresh; cp -R "$t/src/lib/." vendor/lib/; commit -m c1 -m "$cf"
check "C1 clean copy (control)" 0 "" copy
fresh; cpa; echo x >> vendor/lib/a.txt; commit -m c2 -m "$cf"
check "C2 one byte changed" 1 "differs: vendor/lib/a.txt" copy
fresh; cpa; commit -m c3 -m "Copied-from: me/src@$sha lib -> vendor/lbi"
check "C3 target mistyped in the trailer" 1 "no file under: vendor/lbi
outside every target: vendor/lib/a.txt" copy
fresh; cpa; git rm -q vendor/lib/b.txt; commit -m c4 -m "$cf"
check "C4 deletion inside a target" 1 "deleted: vendor/lib/b.txt" copy
fresh; mkdir -p "vendor/lib/sub dir"; echo changed > "vendor/lib/sub dir/c.txt"; commit -m c5 -m "$cf"
check "C5 changed file, space in its path" 1 "differs: vendor/lib/sub dir/c.txt" copy
fresh; echo changed > vendor/lib/ünï.txt; commit -m c6 -m "$cf"
check "C6 changed file, non-ASCII name" 1 "differs: vendor/lib/ünï.txt" copy
fresh; mkdir -p "vendor/space dir"; cp "$t/src/lib/a.txt" "vendor/space dir/a.txt"
commit -m c7 -m "Copied-from: me/src@$sha lib/a.txt -> vendor/space dir/a.txt"
check "C7 target with a space, refused" 1 "unsupported trailer: me/src@$sha lib/a.txt -> vendor/space dir/a.txt
outside every target: vendor/space dir/a.txt" copy
fresh; cpa; chmod +x vendor/lib/a.txt; commit -m c9 -m "$cf"
check "C9 mode changed to executable" 1 "differs: vendor/lib/a.txt" copy
fresh; mkdir -p "vendor/l[i]b"; cp "$t/src/lib/a.txt" "$t/src/lib/b.txt" "vendor/l[i]b/"; echo x >> "vendor/l[i]b/a.txt"
commit -m c10 -m "Copied-from: me/src@$sha lib -> vendor/l[i]b"
check "C10 glob characters in a target, one file edited" 1 "differs: vendor/l[i]b/a.txt" copy
fresh; cpa; commit -m c11 -m "$cf"
check "C11 partial copy passes (stated limit)" 0 "" copy
fresh; cpa; commit -m c12 -m "$cf" -m "a paragraph after it"
check "C12 trailer not in the last paragraph" 1 "no Copied-from trailer
outside every target: vendor/lib/a.txt" copy
fresh; cpa; echo stray > stray.txt; commit -m c13 -m "$cf"
check "C13 a file outside every target" 1 "outside every target: stray.txt" copy
fresh; cpa; echo x > vendor/lib2.txt; commit -m c15 -m "$cf"
check "C15 a file beside a target that shares its prefix" 1 "outside every target: vendor/lib2.txt" copy
check "C14 copy check without arguments" 2 '*' bash "$checks/copy-check.sh"

fresh; seq 900 > gen.txt; commit -m g1 -m "Generated-by: make gen.txt"
check "G1 control: a generated commit only" 0 "hand-written lines: 0" count
fresh; seq 900 > gen.txt; seq 900 > hand.txt; commit -m g2 -m "Generated-by: make gen.txt"
check "G2 900 hand lines inside a Generated-by commit (stated limit)" 0 "hand-written lines: 0" count
fresh; seq 3 > pnpm-lock.yaml; commit -m lock -m "Generated-by: pnpm install"; echo 4 >> pnpm-lock.yaml; commit -m g3
check "G3 pnpm-lock.yaml edited by hand later" 0 "$id edits a generated file by hand: pnpm-lock.yaml
hand-written lines: 1" count
fresh; seq 900 > hand.txt; commit -m g4 -m "Generated-by: nothing"
check "G4 900 hand lines with a Generated-by trailer (trailers trusted)" 0 "hand-written lines: 0" count
fresh; seq 900 > hand.txt; commit -m g5 -m "Generated-by: nothing" -m "a paragraph after it"
check "G5 900 hand lines, Generated-by mid-message" 0 "hand-written lines: 900" count
fresh; mkdir -p apps/portfolio/db; seq 3 > apps/portfolio/db/agent-author.sql; commit -m c-a
check "C-a hand-written agent-author.sql is not a generated file" 0 "hand-written lines: 3" count
fresh; mkdir -p apps/portfolio/db/generated; echo 1 > apps/portfolio/db/init.sql; echo 1 > apps/portfolio/db/generated/posts.json; commit -m c-b
check "C-b hand edits of init.sql and db/generated/" 0 "$id edits a generated file by hand: apps/portfolio/db/generated/posts.json
$id edits a generated file by hand: apps/portfolio/db/init.sql
hand-written lines: 2" count
fresh; mkdir -p site/docs; seq 5 > site/docs/x.md; seq 2 > a.txt; commit -m g6
check "G6 site/docs is not counted" 0 "hand-written lines: 2" count
fresh; git rm -q five.txt; commit -m g7
check "G7 a commit that only deletes lines" 0 "hand-written lines: 5" count
fresh; cpa; seq 901 > vendor/lib/big.txt; commit -m g8 -m "$cf"
check "G8 901 lines in a Copied-from commit" 0 "hand-written lines: 0" count

fresh; echo fine > a.txt; commit -m p0 -m "Co-Authored-By: Claude <noreply@anthropic.com>"
check "P0 control: noreply author, attribution trailer" 0 "" scan
fresh; echo "host $a10" > a.txt; commit -m p1
check "P1 private address in a text file" 1 "$id a.txt: $a10" scan
fresh; commit -m "seen at $a172"
check "P2 private address in a commit message" 1 "$id message: $a172" scan
fresh; printf '\211PNG\0\0host %s\n' "$a192" > b.png; commit -m p3
check "P3 private address, plain text in a binary" 1 "$id b.png: $a192" scan
fresh; printf '\211PNG\0\0' > c.png; printf 'host %s\n' "$a192" | gzip -nc >> c.png; commit -m p4
check "P4 compressed text in a binary passes (stated limit)" 0 "" scan
fresh; { printf '\0\0'; printf 'host %s' "$a192" | iconv -t UTF-16LE; printf '\0\0'; } > d.bin; commit -m p5
check "P5 private address, UTF-16LE in a binary" 1 "$id d.bin: $a192" scan
fresh; { printf '\0\0'; printf 'host %s' "$a192" | iconv -t UTF-16BE; printf '\0\0'; } > e.bin; commit -m p5b
check "P5b private address, UTF-16BE in a binary" 1 "$id e.bin: $a192" scan
fresh; printf '%s\n%s\n' "${tok:0:4}" "${tok:4}" > f.txt; commit -m p6
check "P6 token split over two lines passes (stated limit)" 0 "" scan
fresh; echo "$tok" > f.txt; commit -m p6b
check "P6b token on one line" 1 "$id f.txt: $tok" scan
fresh; GIT_AUTHOR_EMAIL=$person git commit -q --allow-empty -m p7; id=$(git rev-parse HEAD | cut -c1-8)
check "P7 personal email in the author field" 1 "$id message: $person" scan
fresh; git checkout -q -b side; echo s > s.txt; commit -m side; git checkout -q --detach origin/main
echo m > m.txt; commit -m main; git merge -q --no-ff --no-commit side >/dev/null 2>&1; echo "$a10" > r.txt; git add r.txt; git commit -q -m merge
check "P8 private address only in a merge resolution" 1 "merge commit, not allowed: $(git rev-parse HEAD)" scan
git branch -q -D side
fresh; touch "host-$a10.txt" "$person.txt"; commit -m p10
check "P10 private address and email only in file names" 1 "$id path: $a10
$id path: $person.txt" scan
fresh; cpa; echo "$a10" > hand.txt; commit -m p11 -m "$cf"
check "P11 hand file in a Copied-from commit: the scan skips it" 0 "" scan
check "P11 the copy check catches it" 1 "outside every target: hand.txt" copy
fresh; mkdir -p apps/portfolio; echo "$t1 $t2 $a192" > apps/portfolio/tmpl.txt; commit -m p12 -m "Generated-by: make"
check "P12 generated app file: the template's two and one new" 1 "$id apps/portfolio/tmpl.txt: $a192" scan
fresh; echo "$t1 $t2" > tmpl.txt; commit -m p12b -m "Generated-by: make"
check "P12b generated file outside apps/portfolio: the template's values are findings" 1 "$id tmpl.txt: $t1
$id tmpl.txt: $t2" scan
fresh; echo "$owner" > about.html; commit -m p13
check "P13 owner's address in a page outside apps/portfolio" 1 "$id about.html: $owner" with_site
fresh; echo "$a10" > "$t/body.md"
check "P14 private address in a body about to be posted" 1 "../body.md: $a10" scan ../body.md
fresh; echo "++ $a10" > pp.txt; commit -m p15
check "P15 added line that starts with ++" 1 "$id pp.txt: $a10" scan
fresh
check "P16 file to be posted does not exist" 1 "cannot read: no-such-body.md" scan no-such-body.md
fresh; mkdir -p apps/portfolio; echo "$owner" > apps/portfolio/about.html; commit -m p17
check "P17 owner's address in his page, SITE_SRC set" 0 "" with_site
check "P17b the same, SITE_SRC not set" 1 "$id apps/portfolio/about.html: $owner" scan
fresh; mkdir -p site/docs; echo "$owner" > site/docs/x.md; commit -m p18
check "P18 owner's address outside his pages, SITE_SRC set" 1 "$id site/docs/x.md: $owner" with_site
fresh; mkdir -p apps/portfolio/src/kane; echo "$person" > apps/portfolio/src/kane/refs.ts; commit -m p19
check "P19 another person's address in src/kane" 1 "$id apps/portfolio/src/kane/refs.ts: $person" with_site
fresh; mkdir -p apps/portfolio/src/kane; echo "x.$owner" > apps/portfolio/src/kane/refs.ts; commit -m p19b
check "P19b an address that ends with the owner's, in src/kane" 1 "$id apps/portfolio/src/kane/refs.ts: x.$owner" with_site
fresh; mkdir -p apps/portfolio/src/kane; echo "$owner.co" > apps/portfolio/src/kane/refs.ts; commit -m p19c
check "P19c an address that starts with the owner's, in src/kane" 1 "$id apps/portfolio/src/kane/refs.ts: $owner.co" with_site
fresh; cpa; echo "$person" >> vendor/lib/a.txt; commit -m p20 -m "$cf"
check "P20 another person's address in a Copied-from commit: the scan skips it" 0 "" with_site
fresh; mkdir -p apps/portfolio/$hd; cp apps/otta-web/$hd/HomePage.tsx apps/portfolio/$hd/
commit -m p21 -m "Generated-by: pnpm otta new web portfolio --preset blog"
check "P21 generated file at the template's own home page path" 0 "" scan
fresh; mkdir -p apps/portfolio/$hd; echo x > apps/portfolio/$hd/Extra.tsx; commit -m p21b -m "Generated-by: make"
check "P21b generated file at a home path the template lacks" 1 "$id path: /${hd##*/}/" scan
fresh; mkdir -p apps/portfolio/$hd; cp apps/otta-web/$hd/HomePage.tsx apps/portfolio/$hd/; commit -m p21c
check "P21c hand-written file at the template's home page path" 1 "$id path: /${hd##*/}/" scan
fresh; echo "127.0.0.1 localhost" > lo.txt; commit -m s13
check "S13 loopback is not private" 0 "" scan
fresh; echo "a${at}example.com b${at}x.test c${at}y.invalid d${at}h.example" > ex.txt; commit -m s14
check "S14 reserved example names" 0 "" scan
fresh; echo "a${at}test.com b${at}example.co c${at}invalid.dev" > j.md; commit -m s15
check "S15 look-alikes of reserved names, hand-written" 1 "$id j.md: a${at}test.com
$id j.md: b${at}example.co
$id j.md: c${at}invalid.dev" scan
fresh; echo "host $a10" >> README.md; commit -m p22
check "P22 private address added to an existing file" 1 "$id README.md: $a10" scan
fresh; mkdir -p apps/portfolio; echo "$person" > apps/portfolio/about.html; commit -m n7
check "N7 another person's address in his page, SITE_SRC set" 1 "$id apps/portfolio/about.html: $person" with_site
fresh; echo "$dep" >> pnpm-lock.yaml; commit -m l1 -m "Generated-by: HUSKY=0 pnpm install"
check "L1 generated lockfile adds a whole line main's lockfile holds" 0 "" scan
fresh; echo "${dep/v1.2/v1x2}" >> pnpm-lock.yaml; commit -m l2 -m "Generated-by: HUSKY=0 pnpm install"
check "L2 the same line with one character changed" 1 "$id pnpm-lock.yaml: $person" scan
fresh; echo "${dep/someone/anyone}" >> pnpm-lock.yaml; commit -m l3 -m "Generated-by: HUSKY=0 pnpm install"
check "L3 a notice with another address" 1 "$id pnpm-lock.yaml: ${person/someone/anyone}" scan
fresh; echo "$dep" >> pnpm-lock.yaml; commit -m l4
check "L4 the same line in a lockfile commit without Generated-by" 1 "$id pnpm-lock.yaml: $person" scan
fresh; echo "$dep" >> sub/pnpm-lock.yaml; commit -m l5 -m "Generated-by: HUSKY=0 pnpm install"
check "L5 the same line in a subfolder's pnpm-lock.yaml that holds it at the base" 1 "$id sub/pnpm-lock.yaml: $person" scan
fresh; echo "$dep " >> pnpm-lock.yaml; commit -m l6 -m "Generated-by: HUSKY=0 pnpm install"
check "L6 the same line with a trailing space" 1 "$id pnpm-lock.yaml: $person" scan
fresh; echo "${dep/someone/anyone}" >> pnpm-lock.yaml; commit -m l7a; h=$id
echo "${dep/someone/anyone}" >> pnpm-lock.yaml; commit -m l7b -m "Generated-by: HUSKY=0 pnpm install"
check "L7 a hand commit adds a line, a Generated-by commit adds it again" 1 "$id pnpm-lock.yaml: ${person/someone/anyone}
$h pnpm-lock.yaml: ${person/someone/anyone}" scan
fresh; printf '\376%s\n' "$dep" >> pnpm-lock.yaml; commit -m l8 -m "Generated-by: HUSKY=0 pnpm install"
check "L8 the same line after a byte that is not UTF-8" 1 "$id pnpm-lock.yaml: $person" scan
fresh; echo "$dep" >> pnpm-lock.yaml; commit -m l9 -m "Generated-by: HUSKY=0 pnpm install"
check "L9 the filter's grep fails after it reads: the line is a finding" 1 "$id pnpm-lock.yaml: $person" failing
check "L9b the filter's grep exits before it reads: the line is a finding, stderr not compared" 1 "$id pnpm-lock.yaml: $person" dying
fresh; git rm -q pnpm-lock.yaml; commit -m l10a; git update-ref refs/remotes/origin/main HEAD
echo "$dep" > pnpm-lock.yaml; commit -m l10 -m "Generated-by: HUSKY=0 pnpm install"
check "L10 base without a lockfile, a grep that drops every line on no pattern" 1 "$id pnpm-lock.yaml: $person" no_pattern
git update-ref refs/remotes/origin/main HEAD~2
fresh; echo "host $a10" > a.txt; commit -m w1; full=$(git rev-parse HEAD) b0=$(git rev-parse origin/main)
check "W1a git rev-list fails" 1 "cannot read: git rev-list --merges $b0..HEAD
cannot read: git rev-list --no-merges $b0..HEAD" step rev-list
check "W1b git diff-tree fails" 1 "cannot read: git diff-tree -r -z --no-commit-id --numstat --diff-filter=AMT $full" step diff-tree
check "W1c git show fails" 1 "cannot read: git show --format= -U0 --output-indicator-new=> $full -- a.txt" step show
fresh; commit -m "seen at $a172"; full=$(git rev-parse HEAD)
check "W1d git log fails" 1 "cannot read: git log -1 --format=%an <%ae>%n%cn <%ce>%n%B $full" step log
fresh; printf '\211PNG\0\0host %s\n' "$a192" > b.png; commit -m w1e; full=$(git rev-parse HEAD)
check "W1e git cat-file fails" 1 "cannot read: git cat-file blob $full:b.png
cannot read: git cat-file blob $full:b.png" step cat-file
fresh; echo "host $a10" > a.txt; commit -m w2
check "W2 run from a subfolder" 1 "$id a.txt: $a10" from_sub
fresh; ln -s README.md ln; commit -m w3a; rm ln; echo "host $a10" > ln; commit -m w3
check "W3 a symlink replaced by a file" 1 "$id ln: $a10" scan
fresh; printf '\n\n' > pnpm-lock.yaml; commit -m w4a; git update-ref refs/remotes/origin/main HEAD
echo "$dep" >> pnpm-lock.yaml; commit -m w4 -m "Generated-by: HUSKY=0 pnpm install"
check "W4 base lockfile of blank lines, a grep that drops every line on no pattern" 1 "$id pnpm-lock.yaml: $person" no_pattern
git update-ref refs/remotes/origin/main HEAD~2
fresh; echo "${dep/someone/anyone}" >> pnpm-lock.yaml; commit -m w5 -m "Generated-by: HUSKY=0 pnpm install"
check "W5 the base lockfile's second read fails, a grep that drops every line on no pattern" 1 "$id pnpm-lock.yaml: ${person/someone/anyone}" reread
fresh; echo "$dep" >> pnpm-lock.yaml; commit -m k1 -m "Co-Authored-By: Claude <noreply@anthropic.com>"
check "K1 a base line in a lockfile commit whose only trailer is Co-Authored-By" 1 "$id pnpm-lock.yaml: $person" scan
fresh; echo "${dep/someone/anyone}" >> pnpm-lock.yaml; commit -m k2a; git update-ref refs/remotes/origin/main HEAD
git checkout -q --detach HEAD~1; echo "${dep/someone/anyone}" >> pnpm-lock.yaml; commit -m k2 -m "Generated-by: HUSKY=0 pnpm install"
check "K2 main moves on with a line, a branch from the old base adds it" 1 "$id pnpm-lock.yaml: ${person/someone/anyone}" scan
git update-ref refs/remotes/origin/main HEAD~1
fresh; printf '%s\r\n' "$dep" >> pnpm-lock.yaml; commit -m k3 -m "Generated-by: HUSKY=0 pnpm install"
check "K3 a base line with a carriage return" 1 "$id pnpm-lock.yaml: $person" scan
fresh; printf '\0\n' >> pnpm-lock.yaml; commit -m k4 -m "Generated-by: HUSKY=0 pnpm install"
check "K4 a binary lockfile that holds a base line" 1 "$id pnpm-lock.yaml: $person" scan
fresh; printf '\211PNG\0\0' > s.png; commit -m n1a; git rm -q --cached s.png; rm s.png
git update-index --add --cacheinfo "160000,$(git rev-parse HEAD),s.png"; git commit -q -m n1
check "N1 a binary file replaced by a submodule entry" 0 "" scan
check "N1b the same, from a subfolder" 0 "" from_sub
fresh; printf '\211PNG\0\0host %s\n' "$a10" > x160000.bin; commit -m n1c
check "N1c a binary with 160000 in its name" 1 "$id x160000.bin: $a10" scan
fresh; mkdir :; echo "$a172" > :/z; echo "$a10" > :x; echo "$a192" > x; commit -m n2
check "N2 names that start with ':', from the top: main's read of each, then its own lines" 1 "$id :/z: $a172
$id :x: $a192
$id :x: $a10
$id x: $a192" scan
fresh; { printf '%9000s\n' ''; echo "host $a10"; printf '\0\n'; echo "host $a192"; } > nul.txt; commit -m n3
check "N3 a text file with a NUL after its first 8000 bytes" 1 "$id nul.txt: $a10
$id nul.txt: $a192" scan
fresh; echo "host $a10" > a.txt; commit -m n4
check "N4 color.diff=always" 1 "$id a.txt: $a10" coloured diff
check "N4b color.ui=always" 1 "$id a.txt: $a10" coloured ui
check "N4c color.diff=always through the caller's GIT_CONFIG_PARAMETERS" 1 "$id a.txt: $a10" env GIT_CONFIG_PARAMETERS="'color.diff=always'" bash "$checks/scan.sh"
fresh; echo "a: 1" >> pnpm-lock.yaml; commit -m n5a -m "Generated-by: HUSKY=0 pnpm install"
echo "b: 2" >> pnpm-lock.yaml; commit -m n5b -m "Generated-by: HUSKY=0 pnpm install"
check "N5 SIGTERM to the scan's shell alone while it reads: no temporary file left" 0 "" killed TERM 'show *:pnpm-lock.yaml'
check "N5b SIGHUP to the scan's shell alone while it reads: no temporary file left" 0 "" killed HUP 'show *:pnpm-lock.yaml'
check "N5c SIGTERM to the scan's shell before it reads: no temporary file left" 0 "" killed TERM '-C *'
check "N6 scan without a writable TMPDIR" 2 '*' env TMPDIR="$t/no-such-dir" bash "$checks/scan.sh"
check "N6b scan with a read-only TMPDIR" 2 '*' read_only
check "N6c scan without mktemp (a stand-in that exits 127, as for a missing command)" 2 '*' env PATH="$t/nomk:$PATH" bash "$checks/scan.sh"
h=0123456789abcdef fd=fd12 fe=fe80 v=var F1=FD12 F2=fE80 F3=Fc00 ea=$(printf '\303\251') oe=$(printf '\303\266') ac=$(printf '\314\201') sq=$(printf '\302\262')
hex=$h$h
fresh; printf 'a \377%s\nb \351%s\nc %s\351\nd \351%s:3456::1\ne \351%s::1\nf caf%s%s\ng caf%s%s\nh \377%sx%s\n' \
  "$a10" "$hex" "$hex" "$fd" "$fe" "$ea" "$hex" "$ea" "$a10" "$a10" "${at}corp-mail.dev" > r1.txt
touch "$(printf 'x\377%s.txt' "$a10")"; commit -m r1; printf 'x\377%s\n' "$a10" > "$t/r1.md"
r1="$id r1.txt: $a10
$id r1.txt: $hex
$id r1.txt: $hex
$id r1.txt: $fd:
$id r1.txt: $fe:
$id r1.txt: $hex
$id r1.txt: $a10
$id r1.txt: $a10
$id r1.txt: x${at}corp-mail.dev
$id r1.txt: ${a10}x${at}corp-mail.dev
$id r1.txt: $(printf '\377')${a10}x${at}corp-mail.dev
$id path: $a10
../r1.md: $a10"
check "R1 details beside a byte not valid UTF-8 or a letter outside ASCII: a file, a path, an argument (needs C.UTF-8)" 1 "$r1" scan ../r1.md
check "R1b the same, the caller under LC_ALL=C" 1 "$r1" env LC_ALL=C bash "$checks/scan.sh" ../r1.md
fresh; echo "host $a10" > a.txt; commit -m "seen at $a172"
r2="$id message: $a172
$id a.txt: $a10"
check "R2 diff.relative=true in the repository's configuration, run from a subfolder" 1 "$r2" setting diff.relative true from_sub
echo 'a.txt diff=x' > .git/info/attributes
check "R2b a textconv driver in the repository's configuration" 1 "$r2" setting diff.x.textconv 'sh -c :' scan
rm .git/info/attributes
check "R2c i18n.logOutputEncoding=UTF-16 in the repository's configuration" 1 "$r2" setting i18n.logOutputEncoding UTF-16 scan
check "R2d i18n.commitEncoding=UTF-16 in the repository's configuration" 1 "$r2" setting i18n.commitEncoding UTF-16 scan
fresh; echo "host $a10" > a.txt; commit -m "seen at $a172" -m "Cf: me/src@$sha lib -> vendor/lib"
printf '[diff]\n\trelative = true\n[diff "x"]\n\ttextconv = sh -c :\n[core]\n\tattributesFile = %s/attributes\n' "$t" > "$t/.gitconfig"
printf '[i18n]\n\tlogOutputEncoding = UTF-16\n[trailer "cf"]\n\tkey = Copied-from\n' >> "$t/.gitconfig"; echo '* diff=x' > "$t/attributes"
check "R3 no caller's GIT_CONFIG_PARAMETERS or GIT_CONFIG_COUNT, global or system setting changes what the scan reads" 1 "$id message: $a172
$id a.txt: $a10" callers
rm "$t/.gitconfig" "$t/attributes"
fresh; { printf '\0\0'; printf 'host %s' "$a192" | iconv -t UTF-16BE; } > r4.bin; commit -m r4
check "R4 private address, UTF-16BE at the end of a binary" 1 "$id r4.bin: $a192" scan
fresh; { printf '\0\0'; printf 'host %s' "$a10" | iconv -t UTF-32LE; printf '\0\0\0\0'; printf 'host %s' "$a172" | iconv -t UTF-32BE; } > r4b.bin; commit -m r4b
check "R4b private addresses, UTF-32LE and UTF-32BE in a binary" 1 "$id r4b.bin: $a10
$id r4b.bin: $a172" scan
fresh; { printf '\0\0%s:\0\0/%s/\0\0' "$fe" "$v"; printf '%s:' "$fd" | iconv -t UTF-16LE; printf '\0\0'; } > r4c.bin; commit -m r4c
check "R4c details of five characters standing alone in a binary, 8-bit and UTF-16LE" 1 "$id r4c.bin: $fe:
$id r4c.bin: /$v/
$id r4c.bin: $fd:" scan
fresh; printf 'a %s:3456::1\nb %s::1\nc %s:1::2\n' "$F1" "$F2" "$F3" > r5.txt; commit -m r5
check "R5 fc, fd and fe80 prefixes, each with one capital letter" 1 "$id r5.txt: $F1:
$id r5.txt: $F2:
$id r5.txt: $F3:" scan
fresh; printf 'a s%smeone%s\nb someone%s%s\nc %s%s\nd someone%sc%srp-mail.dev\ne someone%sco%srp-mail.dev\nf someone%s%s\ng someone%scorp-mail.d%sv\n' \
  "$ea" "${at}corp-mail.dev" "$ea" "${at}corp-mail.dev" "$ea" "$person" "$at" "$oe" "$at" "$ac" "$sq" "${at}corp-mail.dev" "$at" "$ea" > r6.txt; commit -m r6
check "R6 an email address with characters outside ASCII in seven places: main's lines, then each whole" 1 "$id r6.txt: meone${at}corp-mail.dev
$id r6.txt: $person
$id r6.txt: s${ea}meone${at}corp-mail.dev
$id r6.txt: someone$ea${at}corp-mail.dev
$id r6.txt: $ea$person
$id r6.txt: someone${at}c${oe}rp-mail.dev
$id r6.txt: someone${at}co${ac}rp-mail.dev
$id r6.txt: someone$sq${at}corp-mail.dev
$id r6.txt: someone${at}corp-mail.d${ea}v" scan
lq=$(printf '\342\200\234') rq=$(printf '\342\200\235') dash=$(printf '\342\200\224')
fresh; printf '%s\n' "${lq}1+t${at}users.noreply.github.com$rq" "${dash}noreply${at}anthropic.com$ea" "${ea}c${at}example.com$dash" \
  "1+t$ea${at}users.noreply.github.com" "c${at}sub$ea.example.com" "$lq$person$rq" > r8.txt; commit -m r8
check "R8 an allowed address with bytes outside ASCII glued to it stays allowed; inside it, or glued to another, it is reported whole" 1 "$id r8.txt: $person
$id r8.txt: 1+t$ea${at}users.noreply.github.com
$id r8.txt: c${at}sub$ea.example.com
$id r8.txt: $lq$person$rq" scan
fresh; echo "host $a10" > a.txt; mkdir -p apps/portfolio/src/kane; echo "$person" > apps/portfolio/src/kane/refs.ts; commit -m r11
r11="$id a.txt: $a10
$id apps/portfolio/src/kane/refs.ts: $person"
check "R11 the caller's o=-n0 changes nothing" 1 "$r11" env o=-n0 bash "$checks/scan.sh"
check "R11b every name the scan uses, exported by the caller with a value that would change a command, changes nothing" 1 "$r11" callers_names
ap=$(printf '\342\200\231')
fresh; printf '%s\n' "c${at}example.com${ap}s" "noreply${at}anthropic.com${dash}and" "1+t${at}users.noreply.github.com${ap}s" "d${at}x.test${ea}x" \
  "l${ap}noreply${at}anthropic.com" "l${ap}1+t${at}users.noreply.github.com" "c${at}example.com$ap${ap}s" "x${ap}c${at}example.com" \
  "c${at}example.com$ap and" "c${at}example.com${ap}1" "(${ap}noreply${at}anthropic.com)" > r9.txt; commit -m r9
check "R9 allowed addresses with letters and characters outside ASCII glued to them: nothing" 0 "" scan
fresh; mkdir -p apps/portfolio/src/kane; printf '%s\n' "$owner$ap" "l$ap$owner" "$person${ap}s" > apps/portfolio/src/kane/r9.ts; commit -m r9b
check "R9b in his pages, the owner's address with characters glued to it is his; another's is reported whole" 1 "$id apps/portfolio/src/kane/r9.ts: $person
$id apps/portfolio/src/kane/r9.ts: $person${ap}s" with_site
fresh; printf 'a s%smeone%s\nb s%smeone%s\n' "$ea" "${at}corp-mail.dev" "$ea" "${at}corp-mail.dev" > r13.txt; commit -m r13
check "R13 one address outside ASCII written twice: each copy, cut and whole" 1 "$id r13.txt: meone${at}corp-mail.dev
$id r13.txt: meone${at}corp-mail.dev
$id r13.txt: s${ea}meone${at}corp-mail.dev
$id r13.txt: s${ea}meone${at}corp-mail.dev" scan
fresh; printf 'host %s\nmail s%smeone%s\n' "$a10" "$ea" "${at}corp-mail.dev" > r12.txt; commit -m r12
r12="$id r12.txt: $a10
$id r12.txt: meone${at}corp-mail.dev
$id r12.txt: s${ea}meone${at}corp-mail.dev"
check "R12 a replace ref in the repository" 1 "$r12" replaced refs/replace/
check "R12b the caller's GIT_REPLACE_REF_BASE" 1 "$r12" replaced refs/other/ caller
mkdir -p "$t/xdg/git" && echo '* binary' > "$t/xdg/git/attributes"
check "R12c the caller's own attributes file marks the file binary" 1 "$r12" env XDG_CONFIG_HOME="$t/xdg" bash "$checks/scan.sh"
rm -r "$t/xdg"
check "R12d the caller's GIT_ATTR_SOURCE marks the file binary" 1 "$r12" env GIT_ATTR_SOURCE="$(printf '100644 blob %s\t.gitattributes\n' "$(echo '* binary' | git hash-object -w --stdin)" | git mktree)" bash "$checks/scan.sh"
cr="cannot read: its temporary copy"
fresh; { echo "host $a10"; seq 1500; echo "host $a192"; } > big.txt; commit -m r10
check "R10 a copy cut by a file-size limit: the detail before it, then the stop" 1 "$cr
$id big.txt: $a10" limited
fresh; { seq 1500; echo "host $a10"; } > big.txt; commit -m r10b
check "R10b a detail alone after a file-size limit: the stop" 1 "$cr" limited
fresh; { printf '\211PNG\0\0'; seq 1500; printf '\0\0'; printf 'host %s' "$a192" | iconv -t UTF-32LE; } > big.bin; commit -m r10c
check "R10c a binary copy cut by a file-size limit, UTF-32 after it: the stop, once for each read" 1 "$cr
$cr" limited
fresh; echo "host $a10" > a.txt; commit -m r10d
check "R10d a temporary folder that cannot be written after it is made: the stop for each copy" 1 "$cr
$cr
$cr" unwritable
us=en_US.UTF-8 rt="C, C.UTF-8 and en_US.UTF-8"
[ "$(printf '%s\n' "$ea" | LC_ALL=$us grep -c '^[[:alpha:]]$')" = 1 ] || us= rt="C and C.UTF-8 (no en_US.UTF-8 on this runner: not checked there)"
fresh; printf 'a %s%s\n' "$tok" "$ea" > r7.txt; commit -m r7
check "R7 a token with a letter outside ASCII right after it: the token alone, under $rt" 1 "$(for l in C C.UTF-8 $us; do echo "$id r7.txt: $tok"; done)" locales

zw=$(printf '\342\200\213') cc=("$(printf '\001')" "$(printf '\t')" "$(printf '\013')" "$(printf '\033')" "$(printf '\177')")
iv=("$zw" "$(printf '\342\200\215')" "$(printf '\302\255')" "$(printf '\357\273\277')")
inside() { scan | sed "s/[?$(printf '\t')]//g; s/${iv[0]}//g; s/${iv[1]}//g; s/${iv[2]}//g; s/${iv[3]}//g" | grep -cxF -- "$id t.txt: $1"; }
ll=169 sh=100 A16=$(printf 'A%.0s' $(seq 16)) j=0
for s in "$a10" "$a192" "$a172" "${ll}.254.7.8" "${sh}.64.7.8" "$fd:" "$fe:" "$F1:" "$F2:" "/$v/" "/${hd##*/}/" "$person" "$hex" "$tok" \
  "github_""pat_$A16$A16" "AK""IA$A16" "s""k-$A16$A16" "BEG""IN RSA PRIVATE"" KEY"; do
  j=$((j + 1)); fresh
  for ((i = 1; i < ${#s}; i++)); do
    printf '%s\n' "a ${s:0:i}${cc[(i + j) % 5]}${s:i}" "b ${s:0:i}${iv[(i + j) % 4]}${s:i}"
  done > t.txt
  commit -m "t$j"
  check "T$j a detail of ${#s} characters, kind $j, a control and an invisible character at each place inside: each whole" 0 $((2 * ${#s} - 2)) inside "$s"
done
c1=${cc[0]} tb=${cc[1]} es=${cc[3]}
fresh; echo "host ${a10:0:4}$es${a10:4}" > a.txt; echo x > "x ${a172:0:5}$zw${a172:5}"; commit -m "seen at ${a192:0:9}$tb${a192:9} up"
printf 'id\t%s%s%s\tup\n' "$h" "$zw" "$h" > "$t/t.md"
check "T19 the same in a message, a path, a file and, right after a word and a tab, an argument: what is printed" 1 "$id message: ${a192:0:9}$tb${a192:9}
$id a.txt: ${a10:0:4}?${a10:4}
$id path: ${a172:0:5}$zw${a172:5}
../t.md: $h$zw$h" scan ../t.md
fresh; { printf '\0\0host %s%s%s\0\0' "${a10:0:4}" "$c1" "${a10:4}"; printf 'host %s%s%s' "${a172:0:5}" "$zw" "${a172:5}" | iconv -t UTF-16LE
  printf 'host %s%s%s' "${a192:0:9}" "$es" "${a192:9}" | iconv -t UTF-32BE; } > t.bin; commit -m t20
check "T20 in a binary, as 8-bit text, and as UTF-16LE and UTF-32BE text from an odd place on" 1 "$id t.bin: ${a10:0:4}?${a10:4}
$id t.bin: ${a172:0:5}$zw${a172:5}
$id t.bin: ${a192:0:9}?${a192:9}" scan
fresh; { printf '%9000s\n' ''; printf 'host %s\0%s\n' "${a10:0:4}" "${a10:4}"; } > t.txt; commit -m t21
check "T21 a NUL inside a detail, in a text file" 1 "$id t.txt: ${a10:0:4}?${a10:4}" scan
fresh; printf '%s\n' "name${tb}value" "up${tb}/homes" "v${tb}$ten.5${tb}3.2${tb}7.1${tb}9" "$(seq -s "$tb" 10 60)" "Ann${tb}a${at}example.com${tb}up.dev" \
  "1+t${at}users.noreply.github.com${tb}t" "${tb}${tb}key: value" "$ten.1.2$(printf '\r')" "noreply${at}anthropic.com$(printf '\r')" "${h:0:8}${tb}${h:0:8}" "$(seq -s "" 12)0${tb}$(seq -s "" 12)0" > t.txt; commit -m t22
check "T22 tabs and carriage returns between harmless words, decimal numbers, integers and allowed addresses: nothing" 0 "" scan
fresh; printf '%s\n' "${iv[3]}# Title" "a${zw}long${zw}word" "co${iv[2]}operate, $ten.1${iv[2]} and 3.2" "👩${iv[1]}💻 a${at}example.com$zw" \
  "a${c1}b${at}example.com" "a$zw${at}x.test" "${es}[1mbold${es}[0m" > t.txt; commit -m t23
check "T23 invisible and control characters in ordinary prose, and beside or in the name of an allowed address: nothing" 0 "" scan
fresh; { printf '\0%s.1.2\0.3.4\0' "$ten"; printf 'mail a%s ' "${at}example.com" | iconv -t UTF-16LE; } > t.bin; commit -m t24
check "T24 a binary: a NUL between two harmless strings, an allowed address in UTF-16LE: nothing" 0 "" scan
fresh; echo "$ten.1.2${tb}11.0.3" > t.txt; commit -m t25
check "T25 two version numbers that make a private address once the tab is out are reported (stated cost)" 1 "$id t.txt: $ten.1.2${tb}11.0" scan
fresh; echo "$ten.1$tb.2$tb.3" > t.txt; commit -m t26
check "T26 a detail cut by tabs at two places passes (stated limit)" 0 "" scan
fresh; echo "s${ea}me${c1}one${at}corp-mail.dev" > t.txt; commit -m t27
check "T27 an email address with a letter outside ASCII and a control character inside it: main's line, its ASCII part, the whole" 1 "$id t.txt: one${at}corp-mail.dev
$id t.txt: me?one${at}corp-mail.dev
$id t.txt: s${ea}me?one${at}corp-mail.dev" scan
fresh; printf '\377b\001%s\200.\300\301\n' "$at" > "$t/t.md"
check "T28 bytes of a picture, given as an argument, that look like an address only as bytes: nothing" 0 "" scan ../t.md

git init -q -b main "$t/bare" && cd "$t/bare" && commit -m only
check "X1 scan without origin/main" 2 '*' bash "$checks/scan.sh"
check "X2 count without origin/main" 2 '*' bash "$checks/count.sh"

echo "$runs cases, $fails failed"
[ "$fails" -eq 0 ]
