"""Sign a Lite Wearable FA binary and verify the embedded payload. No secret logging."""
import base64, hashlib, io, json, os, re, secrets, struct, subprocess, sys, tempfile, time, zipfile
from pathlib import Path
from cryptography import x509
from cryptography.hazmat.primitives.serialization import pkcs12
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

BUNDLE = "com.googleedge.pocketcity"
ROOT = "df21a3c09f7954579305f85c64f80cad86f79853ee3a887c1dec95d218df3a37"
SOURCE = "ed617b08dac8148271e26d9e507d6c79f2698c14deb253c9c003550ab78d92d4"
MAGIC = b"FIT4-AESGCM-1"
phase = "initialization"

def check(cond):
    if not cond:
        raise ValueError()

def stage(name):
    global phase
    phase = name

def run(*cmd):
    java=os.environ.get("JAVA_HOME_21_X64",os.environ.get("JAVA_HOME",""))
    if cmd[0] in ("java","keytool") and java:
        cmd=(str(Path(java)/"bin"/cmd[0]),)+cmd[1:]
    result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=90,
                            env={"PATH":"/usr/bin:/bin","HOME":os.getcwd(),"LANG":"C.UTF-8"})
    check(result.returncode == 0)
    return result.stdout

def sha(data):
    return hashlib.sha256(data).digest()

def key(store, salt):
    return HKDF(algorithm=hashes.SHA256(), length=32, salt=salt, info=MAGIC).derive(store)

def certs(data):
    return [x509.load_pem_x509_certificate(x) for x in re.findall(
        b"-----BEGIN CERTIFICATE-----.*?-----END CERTIFICATE-----", data, re.S)]

def pem(c):
    return c.public_bytes(serialization.Encoding.PEM)

def profile(data, chain):
    stage("Huawei G2 chain")
    root, = [c for c in chain if c.fingerprint(hashes.SHA256()).hex()==ROOT]
    Path("root.pem").write_bytes(pem(root))
    Path("debug.p7b").write_bytes(data)
    stage("profile CMS")
    content=run("openssl","cms","-verify","-binary","-inform","DER","-in","debug.p7b",
                "-CAfile","root.pem","-no-CApath","-no-CAstore","-purpose","any")
    p=json.loads(content)
    stage("profile validity / device binding")
    b=p["bundle-info"]
    check(p["type"]=="debug" and b["bundle-name"]==BUNDLE and any(p["debug-info"]["device-ids"]))
    check(p["validity"]["not-before"]<=time.time()<p["validity"]["not-after"])
    leaf=x509.load_pem_x509_certificate(b["development-certificate"].encode())
    stage("profile / signing certificate match")
    check(leaf in chain and leaf.issuer!=leaf.subject)
    ca,=[c for c in chain if c.subject==leaf.issuer]
    Path("leaf.pem").write_bytes(pem(leaf))
    Path("intermediate.pem").write_bytes(pem(ca))
    run("openssl","verify","-CAfile","root.pem","-no-CApath","-no-CAstore","-untrusted","intermediate.pem","leaf.pem")
    Path("chain.cer").write_bytes(pem(leaf)+pem(ca)+pem(root))
    return leaf

def verify(signed, original, provision, leaf):
    stage("HAP / Lite BIN structure")
    with zipfile.ZipFile(io.BytesIO(signed)) as z:
        check(z.namelist()==["signed.bin"])
        data=z.read("signed.bin")
    magic,version,length,count,flags=struct.unpack(">16s4sIII",data[-32:])
    check((magic,version,count,flags)==(b"hw signed app   ",b"1000",2,0))
    end=len(data)-length
    pt,pl,po,st,sl,so=struct.unpack(">HHIHHI",data[end:end+16])
    check((pt,pl,po,st,sl,so)==(512,len(provision),end+16,0,0,end+16+len(provision)))
    check(data[po:so]==provision)
    stage("embedded files / package ID")
    stream=io.BytesIO(data[:end])
    def field(size=4):
        n=int.from_bytes(stream.read(size),"big")
        check(n<=end)
        val=stream.read(n)
        check(len(val)==n)
        return val
    check(stream.read(1)==b"\xbe" and field().decode()==BUNDLE)
    with zipfile.ZipFile(io.BytesIO(original)) as z:
        expected=set(z.namelist())
        check(len(expected)==len(z.namelist()))
        while stream.tell()<end:
            name,folder=field().decode(),field().decode()
            path=(folder+"/"+name).lstrip("/")
            expected.remove(path)
            check(z.read(path)==field(8))
        check(not expected and stream.tell()==end)
    stage("Lite CMS signer / certificate")
    Path("signature.der").write_bytes(data[so:-32])
    payload=run("openssl","cms","-verify","-binary","-inform","DER","-in","signature.der",
                "-signer","actual.pem","-CAfile","root.pem","-no-CApath","-no-CAstore","-purpose","any")
    check(certs(Path("actual.pem").read_bytes())==[leaf])
    stage("Lite 4096-byte digest")
    digest=sha(b"".join(sha(data[i:min(i+4096,so)]) for i in range(0,so,4096)))
    check(payload==bytes.fromhex("31303030003000010088000600000020")+digest)

def process():
    os.umask(0o077)
    action,src,dst=sys.argv[1:]
    dest=Path(dst).resolve()
    sdk=Path("tools").resolve()
    original=Path(src).read_bytes()
    stage("required configuration")
    store=base64.b64decode(os.environ["SIGN_KEYSTORE_BASE64"])
    provision=base64.b64decode(os.environ["SIGN_PROFILE_BASE64"])
    chain=certs(base64.b64decode(os.environ["SIGN_CERT_BASE64"]))
    check(len(store)>512)
    with zipfile.ZipFile(io.BytesIO(original)) as z:
        cfg=json.loads(z.read("config.json"))
        check(cfg["app"]["bundleName"]==BUNDLE and cfg["module"]["deviceType"]==["liteWearable"])
        if cfg["app"]["version"]["name"]=="0.2.0":
            check(sha(original).hex()==SOURCE)
    with tempfile.TemporaryDirectory() as d:
        os.chdir(d)
        leaf=profile(provision,chain)
        if action=="open":
            stage("authenticated artifact decryption")
            blob=dest.with_suffix(".enc").read_bytes()
            check(blob.startswith(MAGIC))
            rest=blob[len(MAGIC):]
            signed=AESGCM(key(store,rest[:32])).decrypt(rest[32:44],rest[44:],MAGIC)
        else:
            check(action in ("seal","local"))
            stage("keystore password / PKCS12 integrity")
            password=os.environ["SIGN_STORE_PASSWORD"].strip()
            entry=pkcs12.load_pkcs12(store,password.encode())
            stage("P12 leaf and public key match")
            check(entry.cert and entry.cert.certificate==leaf and entry.cert.friendly_name)
            form=(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)
            check(entry.key.public_key().public_bytes(*form)==leaf.public_key().public_bytes(*form))
            stage("verified alias selection")
            alias=os.environ.get("SIGN_KEY_ALIAS","").strip()
            actual=entry.cert.friendly_name.decode()
            if alias!=actual:
                alias=actual
            kp=os.environ.get("SIGN_KEY_PASSWORD","").strip()
            # The P12 was just decrypted and its key matched with this password.
            if kp!=password:
                kp=password
            check(all(x and not re.search(r'[\r\n\0]',x) for x in (alias,password,kp)))
            Path("key.p12").write_bytes(store)
            stage("HAP to BIN")
            with zipfile.ZipFile(io.BytesIO(original)) as z:
                check(all(not n.startswith("/") and ".." not in Path(n).parts for n in z.namelist()))
                z.extractall("raw")
            def jar(tool,*args):
                run("java","-jar",str(sdk/(tool+".jar")),*args)
            jar("haptobin_tool","--project-path",d+"/raw","--bin-path",d+"/input.bin")
            src=io.BytesIO(Path("input.bin").read_bytes())
            def get(n=4):
                return src.read(int.from_bytes(src.read(n),"big"))
            check(src.read(1)==b"\xbe" and get().decode()==BUNDLE)
            raw=src.getvalue()
            head=raw[:src.tell()]
            parts=[]
            while src.tell()<len(raw):
                start=src.tell()
                name=get()
                folder=get()
                get(8)
                path=folder+b"/"+name
                parts.append((path.count(b"/"),path,raw[start:src.tell()]))
            data=head+b"".join(x[2] for x in sorted(parts))
            check(len(raw)==len(data))
            Path("input.bin").write_bytes(data)
            stage("SDK BIN signature")
            args=["-jar",str(sdk/"hap-sign-tool.jar"),"sign-app","-mode","localSign","-inForm","bin",
                  "-keyAlias",alias,"-keyPwd",kp,"-keystoreFile","key.p12","-keystorePwd",password,
                  "-appCertFile","chain.cer","-profileFile","debug.p7b","-profileSigned","1",
                  "-inFile","input.bin","-outFile","signed.bin","-signAlg","SHA256withECDSA"]
            Path("params").write_text("\n".join(json.dumps(a,ensure_ascii=False) for a in args))
            run("java","@params")
            stage("SDK Lite HAP packaging")
            jar("app_packing_tool","--mode","hap","--bin-path",d+"/signed.bin","--out-path",d+"/result.hap","--force","true")
            signed=Path("result.hap").read_bytes()
        verify(signed,original,provision,leaf)
        if action=="seal":
            salt,nonce=secrets.token_bytes(32),secrets.token_bytes(12)
            dest.write_bytes(MAGIC+salt+nonce+AESGCM(key(store,salt)).encrypt(nonce,signed,MAGIC))
        else:
            dest.write_bytes(signed)
        print("Verified Lite HAP, profile and certificate. SHA-256:",sha(signed).hex())

if __name__=="__main__":
    try:
        process()
    except Exception:
        sys.exit("Signing stopped at: "+phase)
