'use strict'
const $=id=>document.getElementById(id)
const {cases,summary,seed,references}=window.PACE
const audio=$('audio')
const refAudio=$('ref-audio'),refPosition=$('ref-position')
const modelNames={pace:'PaceTTS',minicpm:'MiniCPM-o 4.5 Talker',cosyvoice2:'CosyVoice 2',cosyvoice3:'CosyVoice 3',moss:'MOSS-TTS-Realtime',keless:'Qwen3-TTS + KELESS',x2_idle360:'X2Streaming-TTS',voxtream:'VoXtream 2.1',kyutai:'Kyutai TTS 1.6B'}
const families=['Real','Uniform','Alternating','Short Pause','Long Pause']
const hints=[
 'Text arrives at the original times recorded from MiniCPM-o 4.5.',
 'Text fragments arrive at evenly spaced intervals.',
 'The input alternates between faster and slower bursts.',
 'A brief break in the input tests whether the voice can keep speaking.',
 'A longer break tests how speech pauses and resumes when new text arrives.'
]
const labels=['err','sim','dns','utmos','ttfa','sr','stall']
const metrics=['Error','SIM','DNSMOS','UTMOSv2','TTFA','SR','Stall']
const longLabels=['Transcription error','Speaker similarity','Overall sound quality','Predicted naturalness','Time to first audio','Stall ratio','Total playback stall time']
const higher=[false,true,true,true,false,false,false],digits=[2,3,3,3,3,2,2]
const tick=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const pressed=(el,on)=>el.setAttribute('aria-pressed',String(on))
const mark=(group,key,n)=>$(group).querySelectorAll('button').forEach(e=>pressed(e,e.dataset[key]===String(n)))
const number=(v,d)=>v==null?'—':v>0&&v<10**-d?'<'+(10**-d).toFixed(d):v.toFixed(d)
let lang='en',group=0,index=0,example,choice,clockMax=0,playing=false,raf=0,epoch=0,parts=[],lineNodes=[],prior='',shown=-1
let toastTimer
function notify(message){
  $('toast').textContent=message
  $('toast').classList.add('open')
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('open'),2400)
}
function setHash(){
 const url=new URL(location.href)
 url.searchParams.set('demo',example.id);url.searchParams.set('voice',choice.model)
 url.hash='demos'
 try{history.replaceState(null,'',url)}catch(e){
   if(e.name!=='SecurityError')throw e
 }
 return url.href
}
function seconds(){return Number.isFinite(audio.currentTime)?audio.currentTime:0}
function controls(){
  $('play').innerHTML=icon(playing?'pause':'play')
  $('play').setAttribute('aria-label',(playing?'Pause ':'Play ')+modelNames[choice.model])
  $('now-name').textContent=modelNames[choice.model]
  for(const {row,tr} of lineNodes){
    const current=tr===choice
    row.classList.toggle('active',current)
    const toggle=row.querySelector('.track-toggle'),name=row.querySelector('.select-track')
    pressed(toggle,current);pressed(name,current)
    toggle.innerHTML=icon(playing&&current?'pause':'play')
    toggle.setAttribute('aria-label',(playing&&current?'Pause ':'Play ')+modelNames[tr.model])
  }
}
function stop(){
  playing=false
  cancelAnimationFrame(raf)
  audio.pause()
}
function start(){
  refAudio.pause()
  if(audio.error)audio.load()
  if(audio.ended||seconds()*1000>=choice.ms-2)audio.currentTime=0
  const current=epoch
  playing=true;controls()
  audio.play().catch(error=>{
    if(current!==epoch||error.name==='AbortError')return
    stop();controls();notify('Playback paused. Press play to try again.')
  })
  cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)
}
function seek(ms){
  audio.currentTime=clamp(ms,0,choice.ms)/1000
  render()
}
function toggle(){
  if(!playing)return start()
  stop();controls();render()
}
// The prompt has its own clock. Listening to it preserves the comparison time.
function renderReference(){
  const duration=Number(refPosition.max)
  const t=clamp(refAudio.currentTime,0,duration)
  const active=!refAudio.paused&&!refAudio.ended&&!refAudio.error
  const label=(active?'Pause':'Play')+' reference speech'
  if($('ref-play').getAttribute('aria-label')!==label){
    $('ref-play').setAttribute('aria-label',label)
    $('ref-icon').innerHTML=icon(active?'pause':'play')
  }
  refPosition.value=t
  refPosition.setAttribute('aria-valuetext',tick(t*1000)+' of '+tick(duration*1000))
  $('ref-progress').style.setProperty('--unplayed',(100-100*t/duration)+'%')
  $('ref-time').textContent=refAudio.error?'Retry':active&&refAudio.readyState<3?'Loading…':tick(t*1000)+' / '+tick(duration*1000)
}
function loadReference(){
  const {file,peaks}=references[example.id]
  refAudio.pause()
  refAudio.src='assets/reference/'+file
  refAudio.volume=audio.volume
  refAudio.load()
  $('ref-bars').setAttribute('d',peaks.map((p,i)=>'M'+(3*i+1.5)+' '+(13-p/2)+'v'+p).join(''))
  renderReference()
}
$('ref-play').onclick=async()=>{
  if(!refAudio.paused&&!refAudio.error){refAudio.pause();return}
  stop();controls();render()
  if(refAudio.error)refAudio.load()
  if(refAudio.ended||refAudio.currentTime>=Number(refPosition.max))refAudio.currentTime=0
  const selected=example
  try{await refAudio.play()}
  catch(error){
    if(selected!==example||error.name==='AbortError')return
    refAudio.pause()
    notify('Could not play the reference. Press play to retry.')
    renderReference()
  }
}
refPosition.oninput=()=>{
  refAudio.currentTime=Number(refPosition.value)
  renderReference()
}
for(const event of ['play','pause','playing','waiting','timeupdate','loadedmetadata','seeked','ended','error']){
  refAudio.addEventListener(event,renderReference)
}
function choose(tr,ms=0,play=false){
  const switched=choice!==tr
  if(switched){
    epoch++
    stop();choice=tr
    audio.src='assets/audio/'+tr.file
    audio.volume=.76
    audio.playbackRate=Number($('speed').value)
    $('position').max=tr.ms/1000
    prior='';shown=-1
  }
  if(!play&&playing)stop()
  seek(ms);controls()
  if(play)start()
}
function loop(){
  if(!playing)return
  render();raf=requestAnimationFrame(loop)
}
function upperBound(list,value,selector=x=>x){
  let lo=0,hi=list.length
  while(lo<hi){
    const mid=Math.floor((lo+hi)/2)
    if(selector(list[mid])<=value)lo=mid+1;else hi=mid
  }
  return lo
}
function buildText(){
  const cuts=new Set([0,example.text.length])
  for(const [a,b] of example.words){cuts.add(a);cuts.add(b)}
  example.arrival.forEach((ms,i)=>{if(ms!==example.arrival[i-1])cuts.add(i)})
  const points=[...cuts].sort((a,b)=>a-b)
  parts=points.slice(1).map((end,i)=>{
    const start=points[i],node=document.createElement('span')
    node.textContent=example.text.slice(start,end)
    return {start,end,node}
  })
  const el=$('transcript')
  el.lang=lang==='en'?'en':'zh-CN';el.replaceChildren(...parts.map(v=>v.node))
  el.scrollTop=0
  prior='';shown=-1
}
function showText(ms){
  const available=upperBound(example.arrival,ms)
  const spoken=choice.model==='pace'?upperBound(example.words,ms,w=>w[2]):-1
  const word=example.words[spoken-1],active=word&&ms<word[3]
  const idle=!playing&&ms<1
  const key=[idle,available,spoken,!!active,$('preview').checked].join('-')
  if(key===prior)return
  prior=key
  const remain=example.text.length-available
  $('input-count').textContent=idle?'Preview':upperBound(example.times,ms)+' / '+example.times.length+' fragments'
  $('text-fill').style.transform='scaleX('+(available/example.text.length)+')'
  let focus=null
  for(const bit of parts){
    let mode=''
    if(!idle){
      if(bit.end>available)mode=$('preview').checked?'future':'veil'
      else if(word&&active&&bit.start>=word[0]&&bit.end<=word[1])mode='nowword'
      else if(word&&(bit.end<=word[1]||spoken===example.words.length))mode='said'
      else mode='new'
    }
    bit.node.className=mode
    if(mode==='nowword'||(!word&&bit.end===available))focus=bit.node
  }
  const block=$('transcript')
  if(idle||available===0)block.scrollTop=0
  else if(focus&&focus!==shown){
    const box=block.getBoundingClientRect(),b=focus.getBoundingClientRect()
    if(b.bottom>box.bottom-2||b.top<box.top-1)block.scrollTop+=b.top-box.top-box.height*.28
    shown=focus
  }
  const next=example.arrival[available]
  for(const tick of $('arrivals').children)tick.classList.toggle('in',ms>=Number(tick.dataset.ms))
  $('input-note').textContent=idle?'Press play to reveal the response as each fragment arrives.':
    !remain?'All text received at '+(example.times.at(-1)/1000).toFixed(2)+' s':
    (available?'Next fragment in ':'First text in ')+Math.max(0,(next-ms)/1000).toFixed(1)+' s'
}
function paintWave(item,ms){
  const {canvas,tr}=item
  const width=canvas.clientWidth,height=canvas.clientHeight
  if(!width||!height)return
  const dpr=Math.min(devicePixelRatio||1,2)
  const w=Math.round(width*dpr),h=Math.round(height*dpr)
  const current=choice===tr
  const j=upperBound(tr.events,ms,v=>v[0])
  const buffered=j?tr.events[j-1][1]:0
  const x=ms*width/clockMax
  if(!item.cache||canvas.width!==w||canvas.height!==h||item.current!==current){
    canvas.width=w;canvas.height=h;item.current=current
    const n=Math.max(1,Math.floor(width*tr.ms/clockMax/2.25))
    const amps=Array.from({length:n},(_,i)=>{
      const sub=tr.wave.slice(Math.floor(i*tr.wave.length/n),Math.ceil((i+1)*tr.wave.length/n))
      return Math.max(0,...sub)/99
    })
    item.cache=(current?['#a7dacc','#63c8ae','#00856a']:['#c0cfde','#8ad4c7','#238f83']).map((color,layer)=>{
      const el=document.createElement('canvas');el.width=w;el.height=h
      const c=el.getContext('2d')
      c.scale(dpr,dpr)
      c.fillStyle=color
      const step=width*tr.ms/clockMax/n
      if(!layer){
        c.fillStyle=current?'#b1dfd2':'#dce6ee';c.fillRect(0,height/2,width*tr.ms/clockMax,1)
        c.fillStyle='#ffdbbc'
        for(const [a,b] of tr.gaps)c.fillRect(width*a/clockMax,5,Math.max(1,width*(b-a)/clockMax),height-10)
      }
      c.fillStyle=color
      amps.forEach((amp,i)=>{
        if(amp===0)return
        const bh=Math.max(2,(height-4)*amp)
        c.fillRect(i*step,(height-bh)/2,Math.max(1.4,step*.67),bh)
      })
      return el
    })
  }
  const c=canvas.getContext('2d')
  c.clearRect(0,0,w,h);c.drawImage(item.cache[0],0,0)
  for(const [edge,i] of [[buffered,1],[ms,2]]){
    const extent=Math.min(w,Math.round(w*edge/clockMax))
    if(extent>0)c.drawImage(item.cache[i],0,0,extent,h,0,0,extent,h)
  }
  if(ms>0){
    c.fillStyle=current?'#006e59':'#5c7693';c.fillRect(Math.floor(x*dpr),0,1.5*dpr,h)
  }
}
function render(){
  if(!choice)return
  const ms=clamp(seconds()*1000,0,choice.ms)
  const ended=audio.ended||ms>=choice.ms-.1
  const stamp=tick(ms)+' / '+tick(choice.ms)
  if($('clock').textContent!==stamp)$('clock').textContent=stamp
  $('position').value=ms/1000
  $('position').style.setProperty('--progress',(100*ms/choice.ms)+'%')
  const stall=choice.gaps.find(([a,b])=>a<=ms&&ms<b)
  const status=ended?'Finished':!playing?(ms>0?'Paused':'Ready'):audio.readyState<3?'Loading audio…':ms<choice.first?'First audio in '+((choice.first-ms)/1000).toFixed(1)+' s':stall?'Playback stall':'Playing'
  if($('now-state').textContent!==status)$('now-state').textContent=status
  showText(ms)
  if(playing&&ms<example.arrival.at(-1)){
    const n=upperBound(example.arrival,ms)
    $('input-note').textContent=(n?'Next fragment in ':'First text in ')+((example.arrival[n]-ms)/1000).toFixed(1)+' s'
  }
  if(!$('player').classList.contains('metrics-only')){
    $('arrivals').style.setProperty('--head',ms/clockMax*100+'%')
    lineNodes.forEach(item=>paintWave(item,ms))
  }
}
function buildRows(){
  const ts=example.tracks
  clockMax=Math.ceil(Math.max(...ts.map(t=>t.ms))/5000)*5000
  if(clockMax>50000)clockMax=Math.ceil(clockMax/10000)*10000
  const count=clockMax/5000<=10 ? clockMax/5000 : clockMax/10000
  const ticks=example.times.map((ms,i)=>{
    const el=document.createElement('i')
    el.dataset.ms=ms
    el.style.left=100*ms/clockMax+'%'
    const begin=example.arrival.indexOf(ms)
    const end=upperBound(example.arrival,ms)
    el.title=(ms/1000).toFixed(2)+' s · '+example.text.slice(begin,end).trim()
    el.onclick=()=>seek(ms)
    return el
  })
  $('arrivals').replaceChildren(...ticks)
  $('axis').innerHTML=Array.from({length:count+1},(_,i)=>'<span style="left:'+i/count*100+'%">'+Number((i*clockMax/count/1000).toFixed(1))+'s</span>').join('')
  $('metrics-head').innerHTML=metrics.map((m,i)=>'<span title="'+longLabels[i]+'">'+(i?m:(lang==='en'?'WER':'CER'))+'<small>'+(['%','','','','s','%','s'][i])+(higher[i]?' ↑':' ↓')+'</small></span>').join('')
  const bests=labels.map((key,i)=>Math[higher[i]?'max':'min'](...ts.map(t=>t[key]).filter(v=>v!=null)))
  lineNodes=ts.map(tr=>{
    const name=modelNames[tr.model]
    const row=document.createElement('div');row.className='track'
    row.innerHTML='<div class="name"><button class="track-toggle"></button><button class="select-track" title="Switch to '+name+' at this time">'+name+(tr.model==='pace'?'<span class="ours">Ours</span>':'')+'</button></div><canvas class="wave" role="img" aria-label="'+name+' audio timeline"></canvas><div class="metrics"></div>'
    const cells=row.querySelector('.metrics')
    labels.forEach((key,i)=>{
      const cell=document.createElement('span')
      cell.className=tr[key]==null?'missing':tr[key]===bests[i]?'topval':''
      cell.textContent=number(tr[key],digits[i])
      cell.title=tr[key]==null?'Preset voice':longLabels[i]
      cell.setAttribute('aria-label',cell.title+' '+cell.textContent)
      cells.append(cell)
    })
    const select=(time,play)=>{choose(tr,time,play);setHash()}
    row.querySelector('.track-toggle').onclick=()=>{if(tr===choice)toggle();else select(0,true)}
    row.querySelector('.select-track').onclick=()=>select(seconds()*1000>=tr.ms-1?0:seconds()*1000,playing)
    const canvas=row.querySelector('canvas')
    function time(event){const box=canvas.getBoundingClientRect();return clamp((event.clientX-box.left)/box.width*clockMax,0,tr.ms)}
    canvas.onpointermove=ev=>{canvas.title='Seek to '+(time(ev)/1000).toFixed(2)+' s · '+name}
    canvas.onclick=ev=>select(time(ev),playing)
    return {tr,row,canvas}
  })
  $('tracks').replaceChildren(...lineNodes.map(it=>it.row))
}
function loadDemo(update=true,voice='pace'){
  stop()
  const pair=cases.slice((lang==='en'?0:10)+group*2,(lang==='en'?0:10)+group*2+2)
  example=pair[index]
  example.times=[...new Set(example.arrival)]
  $('example').replaceChildren(...pair.map((obj,j)=>{
    const btn=document.createElement('button')
    const order=document.createElement('span');order.textContent='0'+(j+1)
    btn.append(order,document.createTextNode(obj.title))
    btn.lang=lang==='zh'?'zh-CN':'en'
    pressed(btn,j===index)
    btn.onclick=()=>{if(index!==j){index=j;loadDemo(true,choice.model)}}
    return btn
  }))
  mark('language','lang',lang);mark('schedules','group',group)
  $('schedule-note').textContent=hints[group]+(group>=3?' Longest input gap '+(Math.max(...example.times.slice(1).map((x,i)=>x-example.times[i]))/1000).toFixed(2)+' s.':'')
  buildText();buildRows();choose(example.tracks.find(t=>t.model===voice)||example.tracks[0])
  loadReference()
  if(update)setHash()
}
$('schedules').innerHTML=families.map((k,i)=>'<button data-group="'+i+'" title="'+hints[i]+'">'+scheduleIcons[i]+k+'</button>').join('')
$('schedules').onclick=ev=>{
  const b=ev.target.closest('button')
  if(b&&+b.dataset.group!==group){group=+b.dataset.group;index=0;loadDemo(true,choice.model)}
}
$('language').onclick=ev=>{
  const b=ev.target.closest('button')
  if(b&&b.dataset.lang!==lang){lang=b.dataset.lang;loadDemo(true,choice.model);showResults(lang)}
}
$('preview').onchange=render
$('play').onclick=toggle
$('restart').onclick=()=>seek(0)
$('jump').onclick=()=>{seek(choice.first);if(!playing)start()}
$('position').oninput=ev=>seek(+ev.target.value*1000)
$('speed').onchange=ev=>{audio.playbackRate=+ev.target.value}
$('view').onclick=ev=>{
  const b=ev.target.closest('button')
  if(b){mark('view','mode',b.dataset.mode);$('player').classList.toggle('metrics-only',b.dataset.mode==='numbers');render()}
}
$('share').onclick=async()=>{
  const demoURL=setHash()
  try{await navigator.clipboard.writeText(demoURL);notify('Demo link copied')}
  catch{window.prompt('Copy this demo link',demoURL)}
}
audio.onended=()=>{stop();controls();render()}
audio.onloadedmetadata=()=>{audio.playbackRate=+$('speed').value;render()}
audio.onseeked=render
audio.onerror=()=>{if(choice&&audio.error){stop();controls();notify('Could not load this recording.')}}
audio.onpause=()=>{if(playing&&audio.paused){stop();controls();render()}}
audio.onplay=()=>{if(!audio.paused)refAudio.pause();if(!playing&&!audio.paused){playing=true;controls();raf=requestAnimationFrame(loop)}}
window.addEventListener('keydown',ev=>{
  if(ev.target!==document.body||ev.altKey||ev.ctrlKey||ev.metaKey)return
  const b=$('player').getBoundingClientRect()
  if(b.top>=innerHeight||b.bottom<70)return
  if(ev.code==='Space'){ev.preventDefault();toggle()}
  if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();seek(seconds()*1000+(ev.key==='ArrowRight'?3000:-3000))}
})
new ResizeObserver(render).observe($('race'))
const figs=[
  ['Interleaved, synchronized and asynchronous text and speech streams','PaceTTS reads ahead when text is available and continues speaking while the existing context is sufficient.'],
  ['PaceTTS architecture, text consumption, and StreamOPSD','The horizon gate controls when to wait for text. StreamOPSD combines counterfactual decisions with progress-aligned acoustic distillation.'],
  ['Five arrival schedules applied to the same sequence of words','StreamTTS-Eval replays 1,000 responses across five text arrival schedules, yielding 5,086 Chinese and 5,476 English trials.']
]
function showFig(n){
  mark('methods','fig',n)
  $('methodfig').src=$('figlink').href='assets/figures/figure'+n+'.png'
  $('methodfig').alt=figs[n-1][0];$('figcaption').textContent=figs[n-1][1]
  $('methodfig').classList.toggle('compact',n===3)
}
$('methods').onclick=e=>{if(e.target.dataset.fig)showFig(+e.target.dataset.fig)}
function showResults(which){
  mark('bench','table',which)
  const seedTable=which==='seed',zh=which==='zh'
  const headings=seedTable?['Model','ZH CER ↓','SIM ↑','EN WER ↓','SIM ↑','ZH-Hard CER ↓','SIM ↑']:['Model',zh?'CER ↓':'WER ↓','SIM ↑','DNSMOS ↑','TTFA (s) ↓','SR ↓','UTMOSv2 ↑','Pref. ↑']
  const rows=seedTable?seed:Object.keys(modelNames).filter(k=>summary[which][k]).map(k=>[modelNames[k],...summary[which][k]])
  const perc=seedTable?[0,2,4]:[0,4,6],lower=seedTable?[0,2,4]:[0,3,4]
  const best=headings.slice(1).map((_,i)=>Math[lower.includes(i)?'min':'max'](...rows.slice(seedTable?3:0).map(row=>row[i+1]).filter(x=>x!=null)))
  const head='<thead><tr>'+headings.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead>'
  const body=rows.map(([label,...values],j)=>{
    const title=seedTable&&[0,3].includes(j)?'<tr class="group-row"><th colspan="7">'+(!j?'Full text':'Streaming')+'</th></tr>':''
    return title+'<tr class="'+(label==='PaceTTS'?'pace':'')+'"><td>'+label+'</td>'+values.map((v,i)=>'<td class="'+((!seedTable||j>=3)&&v===best[i]?'best':'')+'">'+number(v,perc.includes(i)?2:3)+(perc.includes(i)?'%':'')+'</td>').join('')+'</tr>'
  }).join('')
  $('table').innerHTML='<table aria-label="'+(seedTable?'SeedTTS-Eval':'StreamTTS-Eval '+(zh?'Chinese':'English'))+' results">'+head+'<tbody>'+body+'</tbody></table>'
  $('result-note').textContent=seedTable?'Zero-shot synthesis on Chinese, English and challenging Chinese utterances.':'StreamTTS-Eval covers 1,000 bilingual responses and 10,562 streaming trials across five arrival schedules.'
  $('table-foot').textContent=seedTable?'Scores are averaged per utterance. Best scores are highlighted among streaming systems.':(zh?'5,086 Chinese':'5,476 English')+' playback trials. Each trial has equal weight. Preference scores use the paper’s full SpeechJudge comparison pool. A dash indicates a preset voice.'
  $('radar').hidden=which!=='en'
}
$('bench').onclick=e=>{if(e.target.dataset.table)showResults(e.target.dataset.table)}
const params=new URLSearchParams(location.search)
const init=cases.findIndex(c=>c.id===params.get('demo'))
if(init>=0){lang=cases[init].lang;group=Math.floor((init%10)/2);index=init%2}
loadDemo(false,params.get('voice')||'pace');showFig(1);showResults(lang)
const sections=[...document.querySelectorAll('main>section')]
const nav=[...document.querySelectorAll('.top nav a')]
function activeSection(){
  let current=sections.filter(section=>section.getBoundingClientRect().top<innerHeight*.27).at(-1)||sections[0]
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-3)current=sections.at(-1)
  for(const a of nav){
    if(a.hash==='#'+current.id)a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  }
}
addEventListener('scroll',activeSection,{passive:true})
activeSection()
