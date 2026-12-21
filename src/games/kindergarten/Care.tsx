import { useState } from 'react'
import { TapButton } from '../../TapButton'
import { activities, badges, foods, menu, names, pick, pupils, updatePupil, type Food, type Pupil } from './day'
import { Picture, Pupils, Room, Tool, type Lesson } from './Classroom'

export function Morning(lesson: Lesson) {
  const { day, change, visit } = lesson
  const [badge, setBadge] = useState<keyof typeof badges>()
  const all = pupils.every(id => day.children[id].here)
  function call(id: Pupil) {
    change({ children: updatePupil(day, id, { here: true }) }, {
      who: id, text: names[id] + '「はーい！」', sound: 'giggle',
    })
  }
  function pin(id: Pupil, item: keyof typeof badges) {
    setBadge(undefined)
    change({ children: updatePupil(day, id, { badge: item }) }, {
      who: id, text: names[id] + 'に ' + badges[item] + '！', sound: 'coin',
    })
  }
  return <Room lesson={lesson}
    hint={badge ? 'だれに つける？' : all ? 'せんせい、これ やりたい！' : 'せんせい、なまえを よんでね'}
    tools={<>
      <Tool item="hand" title="よぶ" selected={!badge} onTap={() => {
        setBadge(undefined)
        change({}, { text: 'ふたりの なまえを タッチ！', sound: 'press' })
      }}/>
      <Tool item="hello" title="あつまれ" onTap={() => {
        setBadge(undefined)
        change({ children: {
          purin: { ...day.children.purin, here: true }, muffin: { ...day.children.muffin, here: true },
        } }, { who: 'both', text: 'はーい！ おはようございます', sound: 'bell' })
      }}/>
      {(Object.keys(badges) as (keyof typeof badges)[]).map(item =>
        <Tool key={item} item={item} title={badges[item]} selected={badge === item}
          onTap={() => { setBadge(badge === item ? undefined : item); change({}) }}
          onGive={id => pin(id, item)}/>)}
      <TapButton className="kg-tool kg-count" onTap={() => change({ counting: true }, { text: 'せんせい、ならべてね！', sound: 'bell' })}>
        <b aria-hidden="true">123</b>かずあそび
      </TapButton>
    </>}>
    <Pupils lesson={lesson} label={() => badge ? badges[badge] + 'を つける' : 'を よぶ'}
      onTap={id => badge ? pin(id, badge) : call(id)}
      above={id => {
        const wish = day.children[id].wish
        return all && <TapButton className="kg-wish" onTap={() => visit(wish)}
          aria-label={names[id] + 'の おねがい ' + activities[wish]}>
          <Picture item={wish}/>{activities[wish]}
          {day.stickers.includes(wish) && <Picture item="heart" alt="できた"/>}
        </TapButton>
      }}/>
  </Room>
}

export function Lunch(lesson: Lesson) {
  const { day, change, reply } = lesson
  const [food, select] = useState<Food>()
  const [bite, setBite] = useState<Food>()
  function feed(id: Pupil, item: Food) {
    const favorite = day.children[id].request === item
    const request = favorite ? pick(menu, item) : day.children[id].request
    select(undefined)
    setBite(item)
    change({ children: updatePupil(day, id, { request, fed: true }) }, {
      who: id, text: favorite ? 'わあ！ だいすき！' : item === 'milk' ? 'ごくごく ごくん！' : 'もぐもぐ おいしい！',
      sound: favorite ? 'win' : item === 'milk' ? 'pour' : 'pat',
    })
  }
  return <Room lesson={lesson} hint={food ? foods[food] + 'を だれに あげる？' : 'せんせい、おなか すいたよ'}
    tools={menu.map(item => <Tool key={item} item={item} title={foods[item]} selected={food === item}
      onTap={() => { select(item === food ? undefined : item); change({}) }} onGive={id => feed(id, item)}/>)}>
    <Pupils lesson={lesson} label={id => food ? foods[food] + 'を わたす' : foods[day.children[id].request] + 'が たべたい'}
      onTap={id => {
        if (food) return feed(id, food)
        setBite(undefined)
        change({}, { text: foods[day.children[id].request] + ' ください！', who: id, sound: 'press' })
      }}
      above={id => <span className="kg-wish">
        <Picture item={day.children[id].request} fallback={foods[day.children[id].request]}/>
        {reply?.who === id && bite ? 'おかわり！' : 'ください'}
      </span>}
      overlay={id => reply?.who === id && bite && <Picture className="kg-bite" item={bite}/>}/>
  </Room>
}

export function Nap(lesson: Lesson) {
  const { day, change } = lesson
  const [tool, choose] = useState<'blanket' | 'bear'>()
  function tuck(id: Pupil, item?: 'blanket' | 'bear') {
    const kid = day.children[id]
    const sleeping = item ? item === 'blanket' || kid.sleeping : !kid.sleeping
    const patch = { sleeping, blanket: sleeping && (kid.blanket || item === 'blanket'), bear: kid.bear || item === 'bear' }
    choose(undefined)
    change({ children: updatePupil(day, id, patch) }, {
      text: item === 'bear' ? 'くまさんと いっしょ' : (sleeping ? 'おやすみ、' : 'おはよう、') + names[id],
      sound: sleeping ? 'breath' : 'giggle',
    })
  }
  return <Room lesson={lesson} hint={tool ? 'どっちの こに わたす？' : 'タッチで ねんね、おめざめ'}
    tools={<>
      {(['blanket', 'bear'] as const).map(item => <Tool key={item} item={item}
        title={item === 'bear' ? 'くまさん' : 'もうふ'} selected={tool === item}
        onTap={() => { choose(tool === item ? undefined : item); change({}) }} onGive={id => tuck(id, item)}/>)}
      <Tool item={day.dark ? 'star' : 'nap'} title={day.dark ? 'あかるく' : 'くらく'}
        onTap={() => change({ dark: !day.dark }, { text: day.dark ? 'あかるく なったね' : 'しーっ…', sound: 'pat' })}/>
      <Tool item="hello" title="おきて" onTap={() => {
        choose(undefined)
        change({ dark: false, children: {
          purin: { ...day.children.purin, sleeping: false, blanket: false },
          muffin: { ...day.children.muffin, sleeping: false, blanket: false },
        } }, { who: 'both', text: 'おはよう、せんせい！', sound: 'bell' })
      }}/>
    </>}>
    <Pupils lesson={lesson} onTap={id => tuck(id, tool)}
      label={id => tool ? 'に わたす' : day.children[id].sleeping ? 'を おこす' : 'を ねかせる'}
      overlay={id => <>
        {day.children[id].blanket && <Picture item="blanket" className="kg-blanket"/>}
        {day.children[id].bear && <Picture item="bear" className="kg-bear"/>}
        {day.children[id].sleeping && <span className="kg-sleep">すやすや</span>}
      </>}/>
  </Room>
}
