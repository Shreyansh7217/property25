"""Prompt privately for viewer credentials and run the Hercules sign-in case."""
import argparse
from getpass import getpass
import os
from pathlib import Path
import shutil
import subprocess
import sys


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--google", action="store_true", help="Complete Google authentication yourself in the browser")
    args = parser.parse_args()
    project = Path(__file__).resolve().parents[1]
    executable = shutil.which("hercules") or str(Path.home() / ".local/bin/hercules")
    phone = getpass("Mobile number with country code (hidden): ").strip()
    password = "" if args.google else getpass("App password (hidden): ")
    if not phone or (not args.google and not password):
        print("Mobile number and app password are required.", file=sys.stderr)
        return 2
    env = os.environ.copy()
    env.update(E2E_VIEWER_EMAIL="shaurya2k18@gmail.com", E2E_VIEWER_PHONE=phone, E2E_VIEWER_PASSWORD=password)
    case = "viewer-google-sign-in" if args.google else "viewer-sign-in"
    if args.google:
        print("Complete Google sign-in yourself in the Chromium popup. Hercules waits three minutes before checking the result.", flush=True)
    result = subprocess.run(
        [executable, "run", f".hercules/cases/{case}.json", "--base-url", "http://localhost:3000", "--headed", "--json"],
        cwd=project, env=env, capture_output=True, text=True,
    )
    output = result.stdout + "\n" + result.stderr
    for secret in (password, phone):
        if secret:
            output = output.replace(secret, "[REDACTED]")
    report = project / ".hercules/reports/viewer-signin.log"
    report.parent.mkdir(parents=True, exist_ok=True)
    report.write_text(output)
    print(output)
    print("Report: .hercules/reports/viewer-signin.log")
    return result.returncode


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (EOFError, KeyboardInterrupt):
        print("\nSign-in cancelled.", file=sys.stderr)
        sys.exit(130)
