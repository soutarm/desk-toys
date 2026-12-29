#!/bin/sh
# Run this once, on your own computer, from the desk-toys folder:   sh android/make-key.sh
# It makes the key that signs the Android app, and gives it to GitHub so that it can build the app. It needs the GitHub command line, gh.
# Android only installs an update that is signed with the same key, so keep the file it makes. It never goes into the repo.
set -e
REPO=soutarm/desk-toys
DIR="$HOME/desk-toys-key"
command -v gh > /dev/null || { echo "Install the GitHub command line first: brew install gh, then gh auth login"; exit 1; }
gh auth status > /dev/null 2>&1 || { echo "Sign in first: gh auth login"; exit 1; }
if [ -f "$DIR/key.p12" ]; then echo "Using the key already in $DIR"; else
  mkdir -p "$DIR" && chmod 700 "$DIR" && umask 077
  openssl rand -hex 24 > "$DIR/password.txt"
  openssl req -x509 -newkey rsa:3072 -sha256 -days 10950 -nodes -subj "/CN=Desk Toys" -keyout "$DIR/k.pem" -out "$DIR/c.pem" 2> /dev/null
  openssl pkcs12 -export -name desktoys -inkey "$DIR/k.pem" -in "$DIR/c.pem" -out "$DIR/key.p12" -passout "file:$DIR/password.txt"
  rm "$DIR/k.pem" "$DIR/c.pem"
fi
base64 < "$DIR/key.p12" | gh secret set ANDROID_KEY --repo $REPO
tr -d '\n' < "$DIR/password.txt" | gh secret set ANDROID_KEY_PASSWORD --repo $REPO
gh workflow run android.yml --repo $REPO
echo "Done. The app is being built and will be on the site in a few minutes. Back up $DIR somewhere safe."
