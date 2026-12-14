import {existsSync,readFileSync} from 'node:fs'
import {parseEnv} from 'node:util'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'

export const heroes = JSON.parse(readFileSync('seeds.json','utf8'))
const envFile = existsSync('.local-env-path') ? readFileSync('.local-env-path','utf8').trim() : '.env'
const key = process.env.COINGECKO_PRO_API_KEY || (existsSync(envFile) && parseEnv(readFileSync(envFile,'utf8')).COINGECKO_PRO_API_KEY)
if (!key || !/^[\w-]+$/.test(key)) throw Error('Set COINGECKO_PRO_API_KEY')
export async function get(path,coin=false) {
  const url = 'https://pro-api.coingecko.com/api/v3/'+(coin?'coins/':'onchain/networks/solana/')+path
  // Supply authentication on stdin only, never on the command line.
  const request = promisify(execFile)('/usr/bin/curl',['-q','-sS','--max-time','30','--write-out','%{http_code}','-H','@-',url],{maxBuffer:16000000})
  request.child.stdin.on('error',()=>{})
  request.child.stdin.end('x-cg-pro-api-key: '+key+'\n')
  const {stdout} = await request.catch(()=>{throw Error('Network failure')})
  const status = stdout.slice(-3)
  if(status!=='200') throw Error('HTTP '+status)
  const result=JSON.parse(stdout.slice(0,-3))
  return coin || path.includes("include=top_pools") ? result : result.data
}
