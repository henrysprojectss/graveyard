import hashlib,json,glob
a='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
def dec(s):
 n=0
 for c in s:n=n*58+a.index(c)
 return n.to_bytes(32,'big')
def enc(b):
 n=int.from_bytes(b,'big');s=''
 while n:n,r=divmod(n,58);s=a[r]+s
 return s
p=2**255-19
prog=dec('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s')
def meta(m):
 for i in reversed(range(256)):
  h=hashlib.sha256(b'metadata'+prog+dec(m)+bytes([i])+prog+b'ProgramDerivedAddress').digest()
  y=int.from_bytes(h,'little')%(2**255)
  if pow((y*y-1)*(121666-121665*y*y), (p-1)//2,p)==p-1:return enc(h)

import base64, subprocess, re, concurrent.futures
from pathlib import Path
from urllib.parse import urlsplit

def load(url, redirects=3):
 if redirects<0:raise ValueError()
 if url.startswith('ipfs://'):url='https://gateway.pinata.cloud/ipfs/'+url[7:]
 host=urlsplit(url).hostname
 if not host:raise ValueError()
 if host.endswith('.ipfs.nftstorage.link'):
  url='https://gateway.pinata.cloud/ipfs/'+host.split('.')[0]
 elif (host.endswith('.quicknode-ipfs.com') or host in ['ipfs.io','cf-ipfs.com','gateway.pinata.cloud','nftstorage.link']) and '/ipfs/' in url:
  url='https://gateway.pinata.cloud/ipfs/'+url.split('/ipfs/')[1]
 elif host.endswith('.ipfs.w3s.link'):
  url='https://gateway.pinata.cloud/ipfs/'+host.split('.')[0]
 elif host not in ['gateway.irys.xyz','arweave.net','coin-images.coingecko.com','i.ibb.co','shdw-drive.genesysgo.net'] and not host.endswith('.arweave.net'):
  raise ValueError()
 if not re.fullmatch(r'https://[a-zA-Z0-9.-]+/[^\s]+',url):raise ValueError()
 output=subprocess.check_output(['curl','-q','-gfs','--max-time','10','--max-filesize','8000000','-w','\n%{redirect_url}',url])
 body,redirect=output.rsplit(b'\n',1)
 if redirect:return load(redirect.decode(),redirects-1)
 return body

def asset(url,mint):
 data=load(url)
 for sig,ext in [(b'\x89PNG','png'),(b'\xff\xd8\xff','jpg'),(b'RIFF','webp'),(b'GIF8','gif')]:
  if data.startswith(sig):
   name=mint+'.'+ext
   Path('tokens',name).write_bytes(data)
   return name
 raise ValueError()

def portrait(item):
 c,account=item
 mint=c['mint']
 try:
  buf=base64.b64decode(account['data'][0])
  if buf[33:65]!=dec(mint):raise ValueError()
  pos=65
  for _ in range(3):
   size=int.from_bytes(buf[pos:pos+4],'little')
   value=buf[pos+4:pos+4+size].rstrip(b'\0').decode()
   pos+=4+size
  url=json.loads(load(value))['image']
  return mint,dict(portrait=asset(url,mint),fallback=False)
 except Exception:
  if registry[mint].get('portrait'):return mint,{}
  try:return mint,dict(portrait=asset(c['image'],mint),fallback=True)
  except Exception:return mint,{}

registry=json.load(open('registry.json'))
pending=[c for c in json.load(open('screen.json')) if c['mint'] in registry and (not registry[c['mint']].get('portrait') or ('--retry' in __import__('sys').argv and registry[c['mint']].get('fallback')))]
for i in range(0,len(pending),60):
 batch=pending[i:i+60]
 req=dict(jsonrpc='2.0',id=1,method='getMultipleAccounts',params=[[meta(c['mint']) for c in batch],{'encoding':'base64'}])
 try:
  res=subprocess.check_output(['curl','-qfs','--max-time','20','https://api.mainnet-beta.solana.com','-H','Content-Type: application/json','-d','@-'],input=json.dumps(req).encode())
  accounts=json.loads(res)['result']['value']
 except Exception:accounts=[None]*len(batch)
 missing=[n for n,a in enumerate(accounts) if not a]
 if missing:
  req['params'][0]=[batch[n]['mint'] for n in missing]
  try:
   res=subprocess.check_output(['curl','-qfs','--max-time','20','https://api.mainnet-beta.solana.com','-H','Content-Type: application/json','-d','@-'],input=json.dumps(req).encode())
   for n,v in zip(missing,json.loads(res)['result']['value']):
    if not v:continue
    raw=base64.b64decode(v['data'][0])
    pos=166
    while pos+4<=len(raw):
     kind=int.from_bytes(raw[pos:pos+2],'little')
     length=int.from_bytes(raw[pos+2:pos+4],'little')
     if kind==19:
      accounts[n]={'data':[base64.b64encode(b'\0'+raw[pos+4:pos+4+length])]}
      break
     pos+=length+4
  except Exception:pass
 with concurrent.futures.ThreadPoolExecutor(6) as ex:
  for mint,info in ex.map(portrait,zip(batch,accounts)):registry[mint].update(info)
 Path('registry.tmp').write_text(json.dumps(registry))
 Path('registry.tmp').replace('registry.json')
 print('Portraits processed',i+len(batch),flush=True)
