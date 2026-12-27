import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { newKey, publishableKey, supabaseUrl } from './store'
import { gifts, type Gift } from './model'
import type { Mail } from './life'
import './parent.css'

const actions = {
  letter:'手紙', gift:'プレゼント', speech:'キャラクターのセリフ',
  treasure:'宝物を隠す', party:'サプライズパーティー', birthday:'誕生日のお祝い',
}

export default function Parent() {
  const connection = useRef<SupabaseClient | null>(null)
  const [players, list] = useState<string[]>([])
  const [kind, select] = useState<Mail['kind']>('letter')
  const [busy, lock] = useState(false)
  const [notice, say] = useState('')
  const request = useRef<{ body:string, id:string } | null>(null)
  function logout() {
    const client = connection.current
    connection.current = null
    list([])
    request.current = null
    say('')
    if (client) void client.auth.signOut({scope:'local'})
  }
  useEffect(() => {
    window.addEventListener('pagehide',logout)
    return () => { window.removeEventListener('pagehide',logout); logout() }
  }, [])
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const form = e.currentTarget
    const data = new FormData(form)
    const read = (key: string) => String(data.get(key) ?? '')
    lock(true)
    say('')
    try {
      if (!players.length) {
        const client = createClient(supabaseUrl, publishableKey, {
          auth:{ persistSession:false, autoRefreshToken:false, detectSessionInUrl:false }
        })
        connection.current = client
        const auth = await client.auth.signInWithPassword({email:read('email').trim(),password:read('password')})
        if (auth.error) throw auth.error
        const result = await client.rpc('tomori_parent',{ p_kind:'list' })
        if (result.error || !result.data?.length) throw new Error('Unassigned')
        if (connection.current === client) list(result.data)
        return
      }
      const payload = {
        p_name:read('player'), p_kind:kind, p_text:read('text').trim(), p_who:read('who'),
        p_item:read('item') || null, p_due:read('due') ? new Date(read('due')).toISOString() : null,
      }
      const body = JSON.stringify(payload)
      if (request.current?.body !== body) request.current = { body,id:newKey() }
      const result = await connection.current!.rpc('tomori_parent',{ ...payload, p_request:request.current.id })
      if (result.error || !result.data?.sent) throw new Error('Send failed')
      request.current = null
      say(payload.p_name + ' に' + (payload.p_due ? '予約しました。' : '送りました。'))
      for (const field of ['text','due']) (form.elements.namedItem(field) as HTMLInputElement).value = ''
    } catch {
      if (!players.length) logout()
      say(players.length ? '送れませんでした。通信と入力を確認し、必要なら再ログインしてください。'
        : 'ログインできません。認証情報と保護者登録を確認してください。')
    } finally { lock(false) }
  }
  const sending = players.length > 0
  return <main className="parent" tabIndex={-1}>
    <section>
      <header><a href="#/">もどる</a><h1>保護者の方へ</h1>
        {sending && <button onClick={logout} disabled={busy}>ログアウト</button>}</header>
      <p>子どもの画面は名前だけで開けます。手紙に個人情報を書かないでください。</p>
      <form key={String(sending)} onSubmit={submit}>
        <fieldset disabled={busy}>
          {sending ? <>
            <label>届ける相手<select name="player">{players.map(name => <option key={name}>{name}</option>)}</select></label>
            <label>届けるもの<select name="kind" value={kind} onChange={e => { select(e.target.value as Mail['kind']); say('') }}>
              {Object.entries(actions).map(([k,label]) => <option value={k} key={k}>{label}</option>)}</select></label>
            <label>伝えるキャラクター<select name="who"><option value="purin">プリン</option><option value="muffin">マフィン</option></select></label>
            {(kind === 'gift' || kind === 'treasure') && <label>品物<select name="item">
              {(Object.keys(gifts) as Gift[]).map(k => <option key={k} value={k}>{gifts[k].name}</option>)}</select></label>}
            <label>メッセージ<textarea name="text" key={kind} rows={3} maxLength={kind === 'speech' ? 60 : 200}
              required={kind === 'letter' || kind === 'speech'} placeholder="きょうも よく がんばったね！"/></label>
            <label>予約日時（この端末の時刻で2年以内、空欄ですぐ送信）
              <input type="datetime-local" name="due"/></label>
          </> : <>
            <label>メールアドレス<input type="email" name="email" autoComplete="username" required/></label>
            <label>パスワード<input type="password" name="password" autoComplete="current-password" required/></label>
          </>}
          <button type="submit">{busy ? '通信中' : sending ? '送信する' : '保護者ログイン'}</button>
        </fieldset>
      </form>
      <p role="status">{notice}</p>
    </section>
  </main>
}
