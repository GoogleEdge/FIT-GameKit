"""Private, offline Capital signing. Never run in public CI. Requires cryptography >= 44."""
import base64
import io
import json
import os
import struct
import sys
import tempfile
import zipfile
from pathlib import Path, PurePosixPath
from cryptography.hazmat.primitives.serialization import pkcs7
from cryptography.hazmat.primitives import serialization, hashes

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'tools/sign'))
import fit4

BUNDLE = 'com.googleedge.capital'


def field(value, width=4):
    return len(value).to_bytes(width, 'big') + value


def payload(original):
    data = bytearray(b'\xbe' + field(BUNDLE.encode()))
    with zipfile.ZipFile(io.BytesIO(original)) as archive:
        cfg = json.loads(archive.read('config.json'))
        fit4.check(cfg['app']['bundleName'] == BUNDLE)
        fit4.check(cfg['module']['abilities'][0]['name'] == 'default')
        fit4.check(cfg['module']['js'][0]['name'] == 'default')
        fit4.check(cfg['app']['apiVersion']['target'] == 7 and 'pack.info' in archive.namelist())
        fit4.check(cfg['module']['deviceType'] == ['liteWearable'])
        for name in sorted(archive.namelist(), key=lambda x: (x.count('/'), x)):
            path = PurePosixPath(name)
            fit4.check(not path.is_absolute() and '..' not in path.parts)
            parent = '' if len(path.parts) == 1 else '/' + str(path.parent)
            data += field(path.name.encode()) + field(parent.encode()) + field(archive.read(name), 8)
    return data


def sign(original, profile, chain, store, password):
    fit4.BUNDLE = BUNDLE
    leaf = fit4.profile(profile, chain)
    key, cert, _ = serialization.pkcs12.load_key_and_certificates(store, password)
    fit4.check(cert == leaf and key.public_key() == leaf.public_key())
    data = payload(original)
    offset = len(data)
    data += struct.pack('>HHIHHI', 512, len(profile), offset + 16, 0, 0, offset + 16 + len(profile))
    data += profile
    digest = fit4.sha(b''.join(fit4.sha(data[i:i+4096]) for i in range(0,len(data),4096)))
    message = bytes.fromhex('31303030003000010088000600000020') + digest
    cms = pkcs7.PKCS7SignatureBuilder().set_data(message).add_signer(cert, key, hashes.SHA256())
    for ca in chain:
        if ca != cert:
            cms = cms.add_certificate(ca)
    data += cms.sign(serialization.Encoding.DER, [pkcs7.PKCS7Options.Binary, pkcs7.PKCS7Options.NoCapabilities])
    data += struct.pack('>16s4sIII', b'hw signed app   ', b'1000', len(data) - offset + 32, 2, 0)
    out = io.BytesIO()
    with zipfile.ZipFile(out,'w',zipfile.ZIP_STORED) as z:
        z.writestr('signed.bin',data)
    signed = out.getvalue()
    fit4.verify(signed,original,profile,leaf)
    return signed


def main():
    os.umask(0o077)
    source, profile, dest = [Path(x).resolve() for x in sys.argv[1:]]
    raw = source.read_bytes()
    chain = fit4.certs(base64.b64decode(os.environ['SIGN_CERT_BASE64']))
    store = base64.b64decode(os.environ['SIGN_KEYSTORE_BASE64'])
    password = os.environ['SIGN_STORE_PASSWORD'].encode()
    with tempfile.TemporaryDirectory() as work:
        os.chdir(work)
        result = sign(raw, profile.read_bytes(), chain, store, password)
        with dest.open('xb') as out:
            out.write(result)
    print('Verified signed HAP', fit4.sha(result).hex())


if __name__ == '__main__':
    main()
