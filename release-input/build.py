from pathlib import Path
import base64, hashlib, json, subprocess, sys, io

def git_blob_hash(data):
    return hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()

base=subprocess.check_output(['git','show','5a61b470c5230ae68e1833d6f7ea782e26802039:index.html'])
assert git_blob_hash(base)=='5fd553caeedb9afd50ff839e962f96078b579df4', 'Wrong base build'
lines=base.splitlines(keepends=True)
patch=json.loads(Path('release-input/patch.json').read_text())
for start,end,replacement in reversed(patch):
    lines[start:end]=[replacement.encode('utf-8')]
result=b''.join(lines)
assert git_blob_hash(result)=='560ca6f52681cab1832c2d2ab8b6eaa8f0b378b0', 'Game build checksum mismatch'
Path('index.html').write_bytes(result)
for name,sha in [('manifest.webmanifest','4945eacc424d5066d361cf9d63ee11331cc45639'),('sw.js','e9f10630f6763f78ef7a74da61692721760cf209')]:
    data=Path('release-input',name).read_bytes()
    assert git_blob_hash(data)==sha, name+' checksum mismatch'
    Path(name).write_bytes(data)
icon=base64.b64decode(Path('release-input/icon.webp.base64').read_text(),validate=True)
assert hashlib.sha256(icon).hexdigest()=='d27a97d45a9c1601db1860fb9eeb554229680abed7f182e9a0e9e6e2594fe10c','Icon checksum mismatch'
try:
    from PIL import Image
except ImportError:
    subprocess.run([sys.executable,'-m','pip','install','--break-system-packages','Pillow'],check=True)
    import site
    site.addsitedir(site.getusersitepackages())
    from PIL import Image
im=Image.open(io.BytesIO(icon)).convert('RGB')
for size in [192,512]:
    im.resize((size,size),Image.Resampling.LANCZOS).save('icon-%d.png'%size)
print('Verified exact v0.4 game, manifest, service worker, and resized icon artwork.')
