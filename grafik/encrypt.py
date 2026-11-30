import argparse, base64, getpass, json, os, re
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

def encrypt(data, password):
    salt, iv = os.urandom(16), os.urandom(12)
    key = PBKDF2HMAC(algorithm=hashes.SHA256(),length=32,salt=salt,iterations=600000).derive(password.encode('utf-8'))
    enc = AESGCM(key).encrypt(iv,json.dumps(data,ensure_ascii=False).encode('utf-8'),None)
    b64 = lambda b: base64.b64encode(b).decode('ascii')
    return dict(version=1,iterations=600000,salt=b64(salt),iv=b64(iv),ciphertext=b64(enc))

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('source',type=Path)
    args = parser.parse_args()
    text = args.source.read_text(encoding='utf-8-sig')
    text = re.sub(r'^\s*(?:const|let|var)\s+days\s*=\s*','',text).strip().removesuffix(';')
    data = json.loads(text)
    if not isinstance(data,list) or not all(isinstance(d,dict) and all(isinstance(d.get(k),str) for k in ('date','weekday','duty')) and isinstance(d.get('team'),list) and all(isinstance(x,str) for x in d['team']) for d in data):
        raise SystemExit('Invalid schedule format')
    password = getpass.getpass('New password (minimum 16 characters): ')
    if len(password)<16 or len(password)>128: raise SystemExit('Use 16–128 characters')
    if password != getpass.getpass('Repeat password: '): raise SystemExit('Passwords differ')
    output = Path(__file__).resolve().parent/'site'/'schedule.enc.json'
    output.write_text(json.dumps(encrypt(data,password)),encoding='utf-8')
    print('Created:',output)

if __name__=='__main__': main()
