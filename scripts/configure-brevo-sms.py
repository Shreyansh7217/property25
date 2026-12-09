#!/usr/bin/env python3
"""Secure local Brevo setup; validates API access without sending SMS or printing secrets."""
import argparse
import getpass
import ipaddress
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
ENV = ROOT / '.env'

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def read_values():
    values = {}
    if ENV.exists():
        for line in ENV.read_text().splitlines():
            match = re.match(r'^([A-Z_][A-Z_0-9]*)=(.*)$', line.strip())
            if match:
                values[match[1]] = match[2].strip().strip('"\'')
    for key in ('BREVO_API_KEY', 'BREVO_SMS_SENDER', 'BREVO_SMS_TEMPLATE_ID', 'AUTH_SECRET'):
        if os.environ.get(key):
            values[key] = os.environ[key]
    return values

def validate(values):
    key = values.get('BREVO_API_KEY', '').strip()
    sender = values.get('BREVO_SMS_SENDER', '').strip()
    template = values.get('BREVO_SMS_TEMPLATE_ID', '').strip()
    if not key or not re.fullmatch(r'[!-~]+', key):
        raise ValueError('A Brevo API key is required. SMTP passwords are not API keys.')
    if not re.fullmatch(r'(?:[A-Za-z0-9]{1,11}|[0-9]{12,15})', sender):
        raise ValueError('Enter your approved Brevo sender: up to 11 letters/digits, or 12–15 digits.')
    if template and (not template.isdigit() or int(template) <= 0):
        raise ValueError('SMS template ID must be a positive integer or left empty.')
    if len(values.get('AUTH_SECRET', '').encode()) < 32:
        raise ValueError('Configure AUTH_SECRET with at least 32 random bytes before enabling OTP verification.')
    request = urllib.request.Request('https://api.brevo.com/v3/account', headers={'api-key': key, 'Accept': 'application/json'})
    try:
        with urllib.request.build_opener(NoRedirect).open(request, timeout=15) as response:
            if response.status != 200:
                raise ValueError('Brevo did not confirm API access. No settings were written.')
    except urllib.error.HTTPError as error:
        try:
            message = str(json.load(error).get('message', ''))
        except Exception:
            message = ''
        if 'ip' in message.lower() and any(term in message.lower() for term in ('address', 'recognis', 'recogniz')):
            addresses = []
            candidates = re.findall(r'\b(?:\d{1,3}\.){3}\d{1,3}\b', message) + re.findall(r'(?:[0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}', message)
            for candidate in candidates:
                try:
                    address = str(ipaddress.ip_address(candidate))
                    if address not in addresses:
                        addresses.append(address)
                except ValueError:
                    pass
            detail = ', '.join(addresses) if addresses else 'the blocked caller IP'
            raise ValueError(f'Brevo blocked an unrecognized IP. Authorize {detail} in Brevo Settings > Security > Authorized IPs, then retry. No settings were written.') from None
        raise ValueError(f'Brevo API validation failed (HTTP {error.code}). Check the key and account API access. No settings were written.') from None
    except (urllib.error.URLError, TimeoutError):
        raise ValueError('Unable to reach Brevo securely. No settings were written.') from None

def save(values):
    # Read immediately before atomic replacement to preserve unrelated settings.
    content = ENV.read_text() if ENV.exists() else ''
    for key in ('SMS_PROVIDER', 'BREVO_API_KEY', 'BREVO_SMS_SENDER', 'BREVO_SMS_TEMPLATE_ID'):
        value = 'BREVO' if key == 'SMS_PROVIDER' else values.get(key, '').strip()
        replacement = key + '=' + json.dumps(value)
        pattern = re.compile(r'^' + key + r'=.*$', re.MULTILINE)
        content = pattern.sub(lambda _: replacement, content) if pattern.search(content) else content.rstrip() + '\n' + replacement + '\n'
    fd, name = tempfile.mkstemp(prefix='.sms-env-', dir=ROOT)
    try:
        os.fchmod(fd, 0o600)
        with os.fdopen(fd, 'w') as handle:
            handle.write(content)
        os.replace(name, ENV)
    finally:
        if os.path.exists(name):
            os.unlink(name)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Validate saved configuration without prompts or writing files')
    args = parser.parse_args()
    values = read_values()
    if not args.check:
        if not sys.stdin.isatty():
            raise ValueError('Run npm run setup:sms in your own terminal to enter secrets privately.')
        print('Brevo SMS setup. The API key is hidden. No SMS will be sent.')
        values['BREVO_API_KEY'] = getpass.getpass('Brevo API key (Enter keeps existing): ').strip() or values.get('BREVO_API_KEY', '')
        values['BREVO_SMS_SENDER'] = input('Approved Brevo SMS sender (Enter keeps existing): ').strip() or values.get('BREVO_SMS_SENDER', '')
        values['BREVO_SMS_TEMPLATE_ID'] = input('Optional Brevo SMS template ID (blank uses direct OTP text): ').strip()
    validate(values)
    if not args.check:
        save(values)
        print('Brevo settings saved privately to .env (permissions 600). Restart the local server to load them.')
    print('Brevo API access validated. No SMS was sent. SMS sending must be enabled with credits and an approved sender in Brevo.')

if __name__ == '__main__':
    try:
        main()
    except (ValueError, EOFError, KeyboardInterrupt) as error:
        print(str(error) if str(error) else 'Setup cancelled; no settings were changed.', file=sys.stderr)
        sys.exit(1)
    except Exception:
        print('SMS setup could not be completed. No credential details have been printed; check local file/network access and retry.', file=sys.stderr)
        sys.exit(1)
