#!/bin/zsh
# Build the content and encrypt it for both accounts. Passwords are typed, never shown,
# stored or put on a command line.
set -e
cd "${0:A:h}/.."
read -s "A?Mật khẩu cho khanhnguyen: "; echo
read -s "B?Mật khẩu cho thuydang: "; echo
[[ -n "$A" && -n "$B" ]] || { echo "Cần cả hai mật khẩu."; exit 1; }
(( ${#A} >= 16 && ${#B} >= 16 )) || echo "Lưu ý: mật khẩu dưới 16 ký tự có thể bị dò offline."
node tools/build.mjs
MK14MACRO_USERS=$(A="$A" B="$B" node -p 'JSON.stringify({khanhnguyen: process.env.A, thuydang: process.env.B})') node tools/encrypt.mjs
