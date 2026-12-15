SwitchyItchy signing certificate
================================

File: SwitchyItchy.p12
Subject: CN=SwitchyItchy, O=SwitchyItchy, C=US
Validity: 2026-12-14 to 2036-12-11
Type: self-signed (not Adobe-trusted)

The password is stored next to this file in p12-password.txt.
Keep both files private. They are only needed to rebuild and re-sign the ZXP.

To generate a replacement certificate:

  tools/ZXPSignCmd -selfSignedCert US California "SwitchyItchy" "SwitchyItchy" \
    "<new-password>" certificate/SwitchyItchy.p12 -validityDays 3650

Then update certificate/p12-password.txt and rebuild with tools/build-zxp.sh.
