import { useEffect, useId, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Aperture, ArrowUpRight, Check, CircleHelp, Copy, Gift, Hand, ImagePlus, Images,
  Loader2, Mouse, Music2, Pause, PenLine, Play, Settings2, Share2, Snowflake, Sparkles, Trash2,
  TreePine, Upload, X,
} from 'lucide-react'
import { dateCountdown, defaultPhotos, localRead, localWrite, photoStorage } from './data'
import { defaultTrack, useSound } from './sound'
import { HandController } from './hand'
import { Intro } from './intro'
import { loadGift, loadGiftAudio } from './share'
import { readWish, createWishLink } from './wish'
import './styles.css'

const sharedWish=readWish(location.hash)
const lite=new URLSearchParams(location.search).has('lite') || (matchMedia('(max-width: 640px)').matches && !new URLSearchParams(location.search).has('full'))
const initialSettings={
  particles:lite?1500:6000,boxes:lite?80:220,bells:lite?80:220,
  snow:1,meteors:true,fireworks:false,rotate:true,theme:'classic',primary:'#ffd98a',accent:'#ff5964',box1:'#a02a41',box2:'#2d7561',bellColor:'#f2c14e',
}
const emptyHand={x:.5,y:.5,present:false,gesture:'idle'}
const storageKeys={name:'aurora-noel:name',message:'aurora-noel:message',removed:'ct_removed_defaults'}
let sceneModule
const loadScene=()=>sceneModule??=import('./scene')

function Countdown() {
  const [now,setNow]=useState(()=>new Date())
  useEffect(()=>{
    const timer=setInterval(()=>setNow(new Date()),1000)
    return ()=>clearInterval(timer)
  },[])
  const {festive,values}=dateCountdown(now)
  return <div className="countdown" aria-label="圣诞倒计时">
    <div className="countdown-label"><span/>{festive?'今天是圣诞节':'距离圣诞节'}<span/></div>
    <div className="countdown-digits">
      {values.map((value,index)=><div className="countdown-unit" key={index}>
        <strong>{String(value).padStart(2,'0')}</strong><span>{['天','时','分','秒'][index]}</span>
      </div>)}
    </div>
  </div>
}

function FileButton({ accept, multiple, onFiles, children, className='' }) {
  const input=useRef(null)
  return <>
    <button type="button" className={'secondary '+className} onClick={()=>input.current?.click()}>{children}</button>
    <input tabIndex={-1} hidden type="file" ref={input} accept={accept} multiple={multiple} onChange={event=>{
      onFiles(Array.from(event.target.files??[]))
      event.target.value=''
    }}/>
  </>
}

function Color({label,value,onChange}) {
  return <label className="color-control">
    <span>{label}</span>
    <input type="color" aria-label={label} value={value} onChange={e=>onChange(e.target.value)}/>
  </label>
}
function Range({label,value,min,max,step,onChange}) {
  const id=useId()
  return <div className="range-control">
    <span><label htmlFor={id}>{label}</label><output htmlFor={id}>{value.toLocaleString('zh-CN')}</output></span>
    <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={e=>onChange(Number(e.target.value))}/>
  </div>
}

function Settings({settings,setSettings,mode,setMode,sound}) {
  const set=(key,value)=>setSettings(previous=>({...previous,[key]:value}))
  return <>
    <section className="panel-section">
      <h3>圣诞音乐</h3>
      <div className="track">
        <button type="button" className="track-play" data-sound-toggle aria-label={sound.playing?'暂停音乐':'播放音乐'} onClick={sound.toggle}>
          {sound.playing?<Pause size={17}/>:<Play size={17}/>}
        </button>
        <div className="track-meta"><span>当前曲目</span><strong title={sound.title}>{sound.title}</strong></div>
      </div>
      {sound.failed&&<p className="notice" role="status">曲目无法播放，请试试其他音频文件。</p>}
      <FileButton accept="audio/*" onFiles={files=>sound.upload(files[0])}><Upload size={15}/> 上传本地音乐</FileButton>
    </section>
    <section className="panel-section">
      <h3>冬夜配色</h3>
      <div className="theme-grid">{[
        ['classic','烛光圣诞','#ffd98a','#ff5964'],['ice','冰蓝极光','#a0ecff','#799bff'],
        ['rose','玫瑰星愿','#ffb5d4','#d599ff'],['mint','薄荷秘境','#9affd8','#fff3bc'],
      ].map(([id,label,primary,accent])=><button key={id} aria-pressed={settings.theme===id} onClick={()=>setSettings(s=>({...s,theme:id,primary,accent,bellColor:primary,box1:accent,box2:primary}))}><span style={{background:`linear-gradient(135deg,${primary},${accent})`}}/>{label}</button>)}</div>
    </section>
    <section className="panel-section">
      <h3>冬夜氛围</h3>
      <Range label="飘雪强度" min={0} max={2} step={0.5} value={settings.snow} onChange={v=>set('snow',v)}/>
      <div className="effect-options">{[['meteors','流星雨'],['fireworks','星愿烟花'],['rotate','自动旋转']].map(([key,label])=><label key={key}><input type="checkbox" checked={settings[key]} onChange={e=>set(key,e.target.checked)}/>{label}</label>)}</div>
    </section>
    <section className="panel-section">
      <h3>展示模式</h3>
      <div className="segmented" aria-label="展示模式">
        <button onClick={()=>setMode('tree')} aria-pressed={mode==='tree'}><TreePine size={15}/> 圣诞树</button>
        <button onClick={()=>setMode('float')} aria-pressed={mode==='float'}><Sparkles size={15}/> 星光漂浮</button>
        <button onClick={()=>setMode('heart')} aria-pressed={mode==='heart'}>♡ 星愿爱心</button>
        <button onClick={()=>setMode('galaxy')} aria-pressed={mode==='galaxy'}>✦ 旋转银河</button>
      </div>
    </section>
    <section className="panel-section">
      <h3>星光粒子</h3>
      <Range label="粒子数量" min={1000} max={10000} step={500} value={settings.particles} onChange={value=>set('particles',value)}/>
      <div className="colors">
        <Color label="主色" value={settings.primary} onChange={value=>set('primary',value)}/>
        <Color label="点缀色" value={settings.accent} onChange={value=>set('accent',value)}/>
      </div>
    </section>
    <section className="panel-section">
      <h3>礼物盒与彩球</h3>
      <Range label="礼物盒数量" min={0} max={600} step={1} value={settings.boxes} onChange={value=>set('boxes',value)}/>
      <Range label="彩球数量" min={0} max={600} step={1} value={settings.bells} onChange={value=>set('bells',value)}/>
      <div className="colors">
        <Color label="礼盒主色" value={settings.box1} onChange={value=>set('box1',value)}/>
        <Color label="礼盒点缀" value={settings.box2} onChange={value=>set('box2',value)}/>
        <Color label="彩球主色" value={settings.bellColor} onChange={value=>set('bellColor',value)}/>
      </div>
    </section>
  </>
}

const titles={settings:'圣诞布置',gallery:'回忆相册',name:'祝福与分享',help:'操作指南'}
function Panel({kind,close,children}) {
  const ref=useRef(null)
  useEffect(()=>{
    const dialog=ref.current
    if(!dialog.open)dialog.showModal()
    return ()=>{if(dialog.open)dialog.close()}
  },[])
  return <dialog className="panel" ref={ref} aria-labelledby="panel-title"
    onCancel={event=>{event.preventDefault();close()}}
    onClick={event=>{if(event.target===event.currentTarget)close()}}>
    <div className="panel-inner">
      <header className="panel-heading">
        <h2 id="panel-title">{titles[kind]}</h2>
        <button type="button" className="icon-button" aria-label="关闭面板" onClick={close}><X size={19}/></button>
      </header>
      <div className="panel-content">{children}</div>
    </div>
  </dialog>
}

function BlessingForm({name,message,photos,removed,audioFile,audioTitle,settings,mode,onSave,onClose}) {
  const [draftName,setDraftName]=useState(name)
  const [draftMessage,setDraftMessage]=useState(message)
  const [link,setLink]=useState('')
  const [sharedAudio,setSharedAudio]=useState(false)
  const [busy,setBusy]=useState(false)
  const [progress,setProgress]=useState('')
  const [notice,setNotice]=useState('')
  const [copied,setCopied]=useState(false)
  const field=useRef(null)
  useEffect(()=>{field.current?.focus()},[])
  const nextName=()=>draftName.trim().replace(/\s+/g,' ')
  const nextMessage=()=>draftMessage.trim().replace(/\s+/g,' ')||'愿今夜的星光，落在你身旁。'
  const preview=(nextName()?nextName()+'，':'')+nextMessage()
  async function generate() {
    setBusy(true); setNotice(''); setLink(''); setCopied(false)
    const payload={name:nextName(),message:nextMessage()}
    onSave(payload)
    try {
      setLink(createWishLink({...payload,settings,mode}))
      setSharedAudio(false)
      setProgress('')
    } catch(error) {
      const messages={
        unavailable:'分享服务未启用：请通过 Netlify 部署（需 Functions）后再试。',
        network:'网络连接失败，请稍后重试。',
        'photo-too-large':'有照片体积过大，请换一张再试。',
        'too-large':'照片总大小超出限制，请减少照片数量。',
        'audio-too-large':'音乐文件超过 5MB，无法同步。请换一首更小的文件。',
        'audio-failed':'音乐上传失败，链接未生成，请重试。',
        failed:'生成失败，请稍后重试。',
      }
      setNotice(messages[error.message]||'生成失败，请稍后重试。')
      setProgress('')
    } finally {
      setBusy(false)
    }
  }
  async function copyLink() {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(()=>setCopied(false),1800) }
    catch { setNotice('复制失败，请手动选中链接复制。') }
  }
  async function shareLink() {
    if(!navigator.share)return copyLink()
    try { await navigator.share({title:'我的圣诞树',text:preview,url:link}) } catch {}
  }
  return <div className="blessing-form">
    <section className="panel-section">
      <h3>祝福对象</h3>
      <input ref={field} className="text-field" value={draftName} maxLength={24}
        placeholder="输入名字（可留空）" autoComplete="off" onChange={event=>setDraftName(event.target.value)}/>
      <h3 className="field-title">祝福语</h3>
      <textarea className="text-field" value={draftMessage} maxLength={60} rows={3} aria-label="祝福语"
        placeholder="写下想对朋友说的话" onChange={event=>setDraftMessage(event.target.value)}/>
      <p className="name-preview">{preview}</p>
      <div className="name-actions">
        <button type="button" className="secondary" onClick={()=>{onSave({name:nextName(),message:nextMessage()});onClose()}}>
          保存祝福
        </button>
      </div>
    </section>
    <section className="panel-section">
      <h3>分享给朋友</h3>
      <p className="share-hint">把祝福、配色和场景效果放进链接，朋友点开就能看到专属冬夜。无需登录，不设到期时间。</p>
      <p className="share-hint">照片和本地音乐仅保存在当前设备，不包含在此链接中。朋友会看到默认相册并使用默认音乐。</p>
      <button type="button" className="primary share-generate" onClick={generate} disabled={busy}>
        {busy?<Loader2 className="share-spin" size={16}/>:<Share2 size={16}/>}{busy?'正在生成…':'生成分享链接'}
      </button>
      {progress&&<p className="notice">{progress}</p>}
      {link&&<div className="share-result">
        <input readOnly value={link} onFocus={event=>event.target.select()} aria-label="分享链接"/>
        <button type="button" className="secondary" onClick={copyLink}>
          {copied?<Check size={15}/>:<Copy size={15}/>}{copied?'已复制':'复制'}
        </button>
        {navigator.share&&<button type="button" className="secondary" onClick={shareLink}><Share2 size={15}/>分享</button>}
      </div>}
      {link&&<p className="notice">已包含祝福与当前场景设置，可直接复制给朋友。</p>}
      {notice&&<p className="notice">{notice}</p>}
      {!photos.length&&<p className="notice">可以先到圣诞布置选择配色与效果，再生成专属链接。</p>}
    </section>
  </div>
}

function Gallery({items,upload,remove,notice,readOnly}) {
  return <div className="gallery-panel">
    <p>{readOnly?'这是好友分享的相册，照片不会保存到你的浏览器。':'添加照片后，相框会出现在树旁。照片仅保存在当前浏览器。'}</p>
    {!readOnly&&<FileButton accept="image/jpeg,image/png,image/webp" multiple onFiles={upload}><ImagePlus size={16}/> 上传照片</FileButton>}
    {notice&&<p className="notice" role="status">{notice}</p>}
    <div className="gallery-grid">
      {items.map(item=><figure className="gallery-tile" key={item.id}>
        <img src={item.url} alt={item.name} loading="lazy"/>
        {!readOnly&&<button type="button" className="remove-photo" aria-label={'删除 '+item.name} onClick={()=>remove(item)}><Trash2 size={15}/></button>}
      </figure>)}
    </div>
    {!items.length&&<p className="gallery-empty">相册里还没有照片。</p>}
  </div>
}

function Help() {
  return <div className="help-list">
    <p><Mouse size={19}/><span><strong>旋转和缩放</strong>拖动画面旋转，滚轮或双指缩放。</span></p>
    <p><Sparkles size={19}/><span><strong>星光绽放</strong>按住画面让星光散开，松手后回到树上。</span></p>
    <p><Images size={19}/><span><strong>查看照片</strong>用食指、鼠标指向相框，或轻点相框即可展开。握拳、点击大图或按 Esc 收回。</span></p>
    <p><Hand size={19}/><span><strong>手势控制</strong>开启摄像头后，用食指移动光标，张开手掌或捏合绽放星光。</span></p>
  </div>
}

function App() {
  const [intro,setIntro]=useState(true)
  const [revealing,setRevealing]=useState(false)
  const [name,setName]=useState(()=>sharedWish?.name??localRead(storageKeys.name,''))
  const [message,setMessage]=useState(()=>sharedWish?.message??localRead(storageKeys.message,'愿今夜的星光，落在你身旁。'))
  const [panel,setPanel]=useState(null)
  const [mode,setMode]=useState(sharedWish?.mode||'tree')
  const [settings,setSettings]=useState(()=>({...initialSettings,...(sharedWish?.settings||localRead('aurora-noel:settings',{}))}))
  const [tracking,setTracking]=useState(false)
  const [cameraStatus,setCameraStatus]=useState('off')
  const [status,setStatus]=useState('idle')
  const [error,setError]=useState(false)
  const [defaults]=useState(defaultPhotos)
  const [removed,setRemoved]=useState(()=>localRead(storageKeys.removed,[]))
  const [uploads,setUploads]=useState([])
  const [notice,setNotice]=useState('')
  const [gift,setGift]=useState(null)
  const [giftState,setGiftState]=useState('idle')
  const view=useRef(null), world=useRef(null), hand=useRef(emptyHand), audio=useRef(0), photoUrls=useRef(new Set())
  const sound=useSound(audio)
  const giftActive=Boolean(gift)
  const displayName=giftActive?gift.name:name
  const displayMessage=giftActive?gift.message:message
  const activeRemoved=giftActive?gift.removed:removed
  const photos=[...defaults.filter(item=>!activeRemoved.includes(item.id)),...(giftActive?gift.photos:uploads)]
  const sceneSettings=useRef(null)
  sceneSettings.current={settings,photos,mode}

  useEffect(()=>{loadScene().catch(()=>{})},[])

  useEffect(()=>{
    let cancelled=false
    photoStorage('getAll').then(items=>{
      if(cancelled)return
      setUploads(items.map(item=>{
        const url=URL.createObjectURL(item.blob)
        photoUrls.current.add(url)
        return {...item,url}
      }))
    }).catch(()=>{})
    return ()=>{
      cancelled=true
      for(const url of photoUrls.current)URL.revokeObjectURL(url)
      photoUrls.current.clear()
    }
  },[])

  useEffect(()=>{
    if(!revealing)return
    let cancelled=false
    loadScene().then(({createWorld})=>{
      if(cancelled)return
      const latest=sceneSettings.current
      world.current=createWorld(view.current,{lite,config:latest.settings,hand,audio,onStatus:setStatus})
      world.current.photos(latest.photos)
      world.current.setMode(latest.mode)
    }).catch(error=>{
      if(cancelled)return
      console.error(error)
      setError(true)
    })
    return ()=>{cancelled=true;world.current?.dispose();world.current=null}
  },[revealing])
  useEffect(()=>{
    const id=new URLSearchParams(location.search).get('gift')
    if(!id)return
    let cancelled=false
    setGiftState('loading')
    loadGift(id).then(data=>{
      if(cancelled)return
      setGift({
        name:data.name||'',
        message:data.message||'愿今夜的星光，落在你身旁。',
        removed:Array.isArray(data.removed)?data.removed:[],
        photos:(data.photos||[]).map((photo,index)=>({
          id:'gift-'+index,name:photo.name||'照片',url:photo.data,gift:true,
        })),
      })
      setGiftState('ready')
      if(data.hasAudio) {
        loadGiftAudio(id).then(blob=>{
          if(cancelled)return
          const url=URL.createObjectURL(blob)
          sound.setSource(url,data.audioName||'好友分享的音乐')
        }).catch(()=>{})
      }
    }).catch(error=>{
      if(cancelled)return
      setGiftState(error.message==='expired'?'expired':'error')
    })
    return ()=>{cancelled=true}
  },[])
  useEffect(()=>{world.current?.config(settings);if(!sharedWish)localWrite('aurora-noel:settings',settings)},[settings])
  useEffect(()=>{world.current?.setMode(mode)},[mode])
  useEffect(()=>{world.current?.photos(photos)},[defaults,removed,uploads,gift])

  async function uploadPhotos(files) {
    const valid=files.filter(file=>['image/jpeg','image/png','image/webp'].includes(file.type)
      ||(!file.type&&/\.(jpe?g|png|webp)$/i.test(file.name)))
    if(!valid.length){if(files.length)setNotice('请选择 JPG、PNG 或 WEBP 格式的照片。');return}
    const results=await Promise.all(valid.map(async file=>{
      const preview=URL.createObjectURL(file)
      try{
        const image=new Image()
        image.src=preview
        await image.decode()
      }catch{
        URL.revokeObjectURL(preview)
        return null
      }
      const record={id:crypto.randomUUID?.()??Date.now()+'-'+Math.random().toString(36).slice(2),name:file.name,blob:file}
      let persisted=true
      try{await photoStorage('put',record)}catch{persisted=false}
      photoUrls.current.add(preview)
      return {...record,url:preview,persisted}
    }))
    const pictures=results.filter(Boolean)
    setUploads(current=>[...current,...pictures])
    setNotice(pictures.length!==files.length?'部分文件无法作为照片读取。':pictures.some(item=>!item.persisted)?'浏览器未能保存部分照片，刷新后可能丢失。':'')
  }
  async function deletePhoto(item) {
    if(item.default) {
      setRemoved(current=>{
        const next=[...current,item.id]
        localWrite(storageKeys.removed,next)
        return next
      })
      return
    }
    if(item.persisted!==false) {
      try{await photoStorage('delete',item.id)}
      catch{setNotice('照片未能删除，请重试。');return}
    }
    setUploads(current=>current.filter(photo=>photo.id!==item.id))
    photoUrls.current.delete(item.url)
    URL.revokeObjectURL(item.url)
  }
  function saveBlessing(next) {
    const value=(next.name||'').trim().replace(/\s+/g,' ')
    const wish=(next.message||'').trim().replace(/\s+/g,' ')||'愿今夜的星光，落在你身旁。'
    setName(value)
    setMessage(wish)
    localWrite(storageKeys.name,value)
    localWrite(storageKeys.message,wish)
  }
  function toggleHand() {
    setCameraStatus(tracking?'off':'loading')
    setTracking(!tracking)
  }
  const gestureLabel={idle:'静待星光',burst:'绽放',photo:tracking?'握拳收回':'点击收回'}[status]
  return <div className="app" data-lite={lite} onPointerDownCapture={event=>{
    if(!event.target.closest('[data-sound-toggle]'))sound.unlock()
  }}>
    <audio ref={sound.element} src={defaultTrack} crossOrigin="anonymous" preload="auto" loop/>
    <div className="world" ref={view}/>
    {revealing&&<>
      <div className="scene-shade" aria-hidden="true"/>
      <header className="topbar">
        <div className="brand"><div className="brand-icon"><Snowflake size={23} strokeWidth={1.35}/></div><span>xingyuan</span></div>
        <div className="header-actions">
          <div className="status" data-active={status!=='idle'} aria-live="polite">
            <span className="status-dot"/><span>{{tree:'圣诞树',float:'星光漂浮',heart:'星愿爱心',galaxy:'旋转银河'}[mode]}</span><i/><span>{gestureLabel}</span>{lite&&<small>LITE</small>}
          </div>
          <button type="button" className="icon-button music-toggle" data-sound-toggle aria-label={sound.playing?'暂停音乐':'播放音乐'}
            title={sound.playing?'暂停音乐':'播放音乐'} onClick={sound.toggle} aria-pressed={sound.playing}>
            {sound.playing?<Pause size={17}/>:<Music2 size={19}/>}
          </button>
        </div>
      </header>
      <main className="hero">
        <div className="hero-copy">
          {giftState==='loading'&&<p className="gift-badge">正在加载好友的祝福…</p>}
          {giftState==='error'&&<p className="gift-badge is-error">分享链接已失效或不存在</p>}
          {giftState==='expired'&&<p className="gift-badge is-error">这份分享已过期</p>}
          {sharedWish&&<p className="gift-badge"><Gift size={14}/>一份为你点亮的星光</p>}
          {giftActive&&<p className="gift-badge"><Gift size={13}/>来自 {gift.name||'朋友'} 的圣诞分享</p>}
          <h1 lang="en">Merry <em>Christmas</em></h1>
          <p className={'hero-wish'+(displayName?' is-personal':'')}>
            {displayName?<><strong>{displayName}</strong>，{displayMessage}</>:displayMessage}
          </p>
          <div className="hero-actions">
            <Countdown/>
            {giftActive
              ?<button type="button" className="name-button" onClick={()=>location.assign(location.pathname)}>
                <Gift size={13}/>我也要做一棵<ArrowUpRight size={12} className="name-arrow"/>
              </button>
              :<button type="button" className="name-button" onClick={()=>setPanel('name')}>
                <Share2 size={15}/>制作祝福链接
              </button>}
          </div>
        </div>
      </main>
      <nav className="dock" aria-label="场景工具">
        <button onClick={()=>setPanel('settings')}><Settings2 size={20}/><span>圣诞布置</span></button>
        <button onClick={()=>setPanel('gallery')}><Images size={20}/><span>回忆相册</span></button>
        <button onClick={toggleHand} aria-pressed={tracking} data-camera={cameraStatus}>
          <Hand size={20}/><span>手势控制</span>
        </button>
      </nav>
      <footer className="footer">
        <div className="quick-hints">
          <span><Mouse size={15}/><span className="mouse-text">拖动旋转 · 滚轮缩放</span><span className="touch-text">拖动旋转 · 双指缩放</span></span>
          <i/>
          <span><Sparkles size={15}/>按住绽放</span>
        </div>
        <button className="help-button" onClick={()=>setPanel('help')}><CircleHelp size={17}/><span>操作指南</span></button>
      </footer>
      {tracking&&<HandController currentHand={hand} onStatus={setCameraStatus}/>}
      {error&&<div className="world-error" role="alert"><Aperture size={21}/> 当前设备无法打开 3D 场景。请检查浏览器的 WebGL 支持。<a href="?lite">试用轻量模式</a></div>}
      {panel&&<Panel key={panel} kind={panel} close={()=>setPanel(null)}>
        {panel==='settings'&&<Settings settings={settings} setSettings={setSettings} mode={mode} setMode={setMode} sound={sound}/>}
        {panel==='gallery'&&<Gallery items={photos} upload={uploadPhotos} remove={deletePhoto} notice={notice} readOnly={giftActive}/>}
        {panel==='name'&&<BlessingForm name={name} message={message} photos={uploads} removed={removed} audioFile={sound.file} audioTitle={sound.title} settings={settings} mode={mode} onSave={saveBlessing} onClose={()=>setPanel(null)}/>}
        {panel==='help'&&<Help/>}
      </Panel>}
    </>}
    {intro&&<Intro name={displayName} message={displayMessage} blocked={sound.blocked} onUnlock={sound.unlock} onReveal={()=>setRevealing(true)} onFinish={()=>setIntro(false)}/>} 
  </div>
}
const root=import.meta.hot?.data.root??createRoot(document.getElementById('root'))
if(import.meta.hot)import.meta.hot.data.root=root
root.render(<App/>)
