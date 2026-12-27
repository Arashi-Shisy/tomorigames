// Ephemeral loopback-only preview. All DB functions are the same migrations used in tests.
import { readFileSync, readdirSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { createServer } from 'vite'
import { PGlite } from '@electric-sql/pglite'

const host = '127.0.0.1'
const port = 5183
const origin = 'http://' + host + ':' + port
const scope = '/preview-' + randomUUID()
const db = new PGlite()
await db.exec(`create role anon; create role authenticated; create schema auth;
  create table auth.users(id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
  $$;`)
for (const file of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort()) {
  await db.exec(readFileSync('supabase/migrations/' + file,'utf8'))
}
// Legacy migrations populate the sample child's room before the empty starter change.
await db.exec("update tomori.rooms set bag=default, furniture=default")
const user = { id: randomUUID(), email:'preview@example.invalid' }
const password = randomUUID()
const sessions = new Set()
await db.query('insert into auth.users values ($1)',[user.id])
await db.query("insert into tomori.guardians select $1,room_id from tomori.players where name='ともり'",[user.id])

async function handle(req,res,next) {
  if (!req.url.startsWith(scope + '/')) return next()
  function reply(status, data) {
    res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'})
    res.end(JSON.stringify(data))
  }
  if (req.method !== 'POST' || req.headers.origin !== origin || req.headers.host !== host + ':' + port) {
    return reply(403,{message:'Local preview only'})
  }
  try {
    let body = ''
    req.setEncoding('utf8')
    for await (const chunk of req) {
      body += chunk
      if (body.length > 150000) return reply(413,{message:'Request too large'})
    }
    const d = JSON.parse(body || '{}')
    const route = req.url.slice(scope.length).split('?')[0]
    const token = req.headers.authorization?.slice(7)
    if (route === '/auth/v1/token' && d.email === user.email && d.password === password) {
      const access_token = randomUUID()
      sessions.add(access_token)
      return reply(200,{ user,access_token,token_type:'bearer',expires_in:3600,refresh_token:randomUUID() })
    }
    if (route === '/auth/v1/logout') {
      sessions.delete(token)
      return reply(204,null)
    }
    const parent = route === '/rest/v1/rpc/tomori_parent' && sessions.has(token)
    if (!parent && route !== '/rest/v1/rpc/tomori_sync') return reply(403,{message:'Forbidden'})
    const result = await db.transaction(async tx => {
      if (parent) {
        await tx.exec('set local role authenticated')
        await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[user.id])
        return tx.query('select public.tomori_parent($1,$2,$3,$4,$5,$6,$7) as value',
          [d.p_name,d.p_kind,d.p_text,d.p_who,d.p_item,d.p_due,d.p_request].map(v => v ?? null))
      }
      await tx.exec('set local role anon')
      return tx.query('select public.tomori_sync($1,$2,$3,$4,$5,$6) as value',
        [d.p_name,d.p_device,d.p_seq,d.p_action,d.p_item ?? null,d.p_target ?? null])
    })
    reply(200,result.rows[0].value)
  } catch {
    reply(400,{message:'Local preview request rejected'})
  }
}

// Unique URL also isolates the browser cache from any other project and from earlier previews.
process.env.VITE_SUPABASE_URL = origin + scope
process.env.VITE_SUPABASE_KEY = 'local-preview'
const server = await createServer({
  server:{host,port,strictPort:true,cors:false},
  plugins:[{ name:'local-world',configureServer(server) { server.middlewares.use(handle) } }],
})
await server.listen()
server.printUrls()
console.log('ローカル確認用です。終了するとデータは消えます。')
console.log('保護者用のテストアカウント', user.email, password)
