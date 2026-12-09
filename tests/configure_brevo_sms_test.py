import importlib.util
import io
import urllib.error
from pathlib import Path
import stat
import tempfile
import unittest
from unittest.mock import MagicMock, patch

spec = importlib.util.spec_from_file_location('sms_setup', Path(__file__).resolve().parents[1] / 'scripts/configure-brevo-sms.py')
setup = importlib.util.module_from_spec(spec)
spec.loader.exec_module(setup)

class BrevoSetupTests(unittest.TestCase):
    def test_saves_credentials_privately_and_preserves_other_settings(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            env = root / '.env'
            env.write_text('MONGODB_URI="fixture-database"\nBREVO_API_KEY="old-fixture"\n')
            with patch.object(setup, 'ROOT', root), patch.object(setup, 'ENV', env):
                setup.save({'BREVO_API_KEY': 'new-fixture-key', 'BREVO_SMS_SENDER': 'PROPERTY25'})
            content = env.read_text()
            self.assertIn('MONGODB_URI="fixture-database"', content)
            self.assertIn('BREVO_API_KEY="new-fixture-key"', content)
            self.assertNotIn('old-fixture', content)
            self.assertIn('SMS_PROVIDER="BREVO"', content)
            self.assertEqual(stat.S_IMODE(env.stat().st_mode), 0o600)
            self.assertEqual(list(root.glob('.sms-env-*')), [])

    def test_api_validation_is_read_only(self):
        response = MagicMock()
        response.__enter__.return_value.status = 200
        opener = MagicMock()
        opener.open.return_value = response
        with patch.object(setup.urllib.request, 'build_opener', return_value=opener):
            setup.validate({'BREVO_API_KEY': 'fixture-key', 'BREVO_SMS_SENDER': 'PROPERTY25', 'AUTH_SECRET': 'x'*32})
        request = opener.open.call_args.args[0]
        self.assertEqual(request.get_method(), 'GET')
        self.assertEqual(request.full_url, 'https://api.brevo.com/v3/account')
        self.assertIsNone(request.data)

    def test_reports_blocked_ip_without_exposing_provider_body(self):
        error = urllib.error.HTTPError('https://api.brevo.com/v3/account', 401, 'Unauthorized', {}, io.BytesIO(b'{"message":"unrecognized IP address 103.245.170.53; private-provider-value"}'))
        opener = MagicMock()
        opener.open.side_effect = error
        with patch.object(setup.urllib.request, 'build_opener', return_value=opener):
            with self.assertRaises(ValueError) as caught:
                setup.validate({'BREVO_API_KEY':'fixture-key','BREVO_SMS_SENDER':'Property25','AUTH_SECRET':'x'*32})
        self.assertIn('103.245.170.53', str(caught.exception))
        self.assertIn('Authorized IPs', str(caught.exception))
        self.assertNotIn('private-provider-value', str(caught.exception))

    def test_invalid_sender_is_rejected_before_contacting_brevo(self):
        with patch.object(setup.urllib.request, 'build_opener') as opener:
            with self.assertRaises(ValueError):
                setup.validate({'BREVO_API_KEY': 'fixture-key', 'BREVO_SMS_SENDER': 'invalid sender name'})
            opener.assert_not_called()

if __name__ == '__main__':
    unittest.main()
