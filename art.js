// Original vector illustrations, using the token colours of the paper.
const headSVG = (content,box="0 0 24 24",extra="")=>'<svg '+extra+' viewBox="'+box+'" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+content+'</svg>';
const paths={
 code:'<path d="m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M15 5V4a2 2 0 0 0-2-2H5a3 3 0 0 0-3 3v8a2 2 0 0 0 2 2h1"/>',
 play:'<path d="M6.5 4.5Q6.5 2.6 8.5 3.7L20 11Q21.5 12 20 13L8.5 20.3Q6.5 21.4 6.5 19.5Z" stroke="none" fill="currentColor"/>',
 pause:'<path d="M6 4h4v16H6zm8 0h4v16h-4z" fill="currentColor" stroke="none"/>',
 skip:'<path d="M4 4l12 8-12 8zM20 5v14"/>',
 link:'<path d="M10 14a5 5 0 0 0 7 .4l4-4A5 5 0 0 0 14 3l-2 2M14 10a5 5 0 0 0-7-.4l-4 4A5 5 0 0 0 10 21l2-2"/>',
 file:'<path d="M6 2h8l5 5v13q0 2-2 2H6q-2 0-2-2V4q0-2 2-2ZM14 2v6h5M8 12h7m-7 4h5"/>',
 headphones:'<path d="M3 15v-3a9 9 0 0 1 18 0v3M3 14q0-2 2-2h2v9H5q-2 0-2-2zm18 0q0-2-2-2h-2v9h2q2 0 2-2z"/>',
 bubble:'<path d="M5 4h14q3 0 3 3v8q0 3-3 3h-8l-6 4v-4q-3 0-3-3V7q0-3 3-3Z"/><path d="M7 11h.25M12 11h.25M17 11h.25" stroke-width="2.6"/>',
 restart:'<path d="M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7"/>',
 wave:'<path d="M2 11v2m4-6v10m4-15v20m4-16v12m4-10v8m4-6v4"/>',
 table:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 9h20m-20 5h20M9 9v11"/>',
 download:'<path d="M12 2v13m-5-5 5 5 5-5M3 15v4q0 2 2 2h14q2 0 2-2v-4"/>'
}
const icon=k=>headSVG(paths[k])
document.querySelectorAll('[data-icon]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon)))
// Both resource links use the project name shown in the hero.
const projectName=encodeURIComponent(document.querySelector('.hero h1').textContent.trim())
const codeLink=document.getElementById('code-link')
const modelLink=document.getElementById('model-link')
if(codeLink && modelLink){
  codeLink.href=`https://anonymous.4open.science/r/${projectName}-${codeLink.dataset.repoId}/README.md`
  modelLink.href=`https://huggingface.co/${projectName}/${projectName}`
  codeLink.hidden=modelLink.hidden=false
}
const scheduleIcons=[
 '<path d="M9 7q0-5 5-5h12q4 0 4 5v9q0 5-5 5h-3" fill="white"/><path fill="#9dceff" d="M6 8h14q5 0 5 5v8q0 4-5 4h-7l-7 5 1-5q-5 0-5-5v-7q0-5 4-5Z"/><path stroke-width="3" d="M8 16h.2m5.5 0h.2m5.4 0h.2"/>',
 '<path fill="#86d7c6" d="M4 29 12 3h9l7 26Z"/><path d="M16 6v18M9 24h15M16 24 25 5"/><path fill="#ffc977" d="m20 9 6 3-2 5-6-3Z"/>',
 '<path d="M3 26C-1 16 5 6 16 6S33 16 29 26Z" fill="#c9bcf6"/><path fill="#fff" d="M7 23a9.5 9.5 0 1 1 18 0Z"/><path d="m16 21 8-10"/><circle cx="16" cy="21" r="2" fill="#4669be"/><path d="M10 14l1 1m5-4v1"/>',
 ...['#ffcb69','#ff987a'].map((col,i)=>'<rect x="12" y="1.5" width="8" height="3.5" rx="1" fill="'+col+'"/><path d="M16 5v2m9 2 2-2m-1-1 2 2"/><circle cx="16" cy="18.8" r="11.5" fill="#fff"/><path d="M16 18.8v-8.6a8.6 8.6 0 '+(i?'1 1-8.6':'0 1 8.6')+' 8.6Z" stroke="none" fill="'+col+'"/><path d="M16 11v8H'+(i?9:23)+'"/>')
].map(s=>headSVG('<g stroke="#213b58" stroke-width="2.1">'+s+'</g>','0 0 32 32'))
function star(x,y,r,c){return '<path transform="translate('+x+' '+y+') scale('+r/10+')" fill="'+c+'" stroke="'+c+'" d="M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10Z"/>'}
// The two conversation bubbles echo the navigation mark at illustration scale.
let paint=`
<g stroke="#588bc4" stroke-width="2.5">
  <path stroke-dasharray="4 7" d="M-19 201c20 26 49 45 82 43 27-2 27-22 12-21-24 1-6 47 65 26"/>
  <path stroke-dasharray="4 7" d="M165 92c26-2 58-27 39-35-20-8-17 35 34 13"/>
  <path d="m41 82-12-9m27 1-5-14M34 96l-14-2"/>
</g>
<g transform="translate(234 49) rotate(-11)" stroke="#9e652b" stroke-width="2.35">
  <path d="M0 12 54 0 31 44l-12-17Z" fill="#ffe1a2"/>
  <path d="m19 27-4 13 11-6 28-34Z" fill="#ffb461"/>
  <path d="M54 0 31 44 20 26Z" fill="#ffd28a"/>
</g>
<g transform="translate(39 94) rotate(-8)" stroke="#396da4" stroke-width="3">
  <path fill="#477bbc" opacity=".12" stroke="none" d="M4 29Q4 7 26 7h104q20 0 20 20v54q0 20-20 20H55l-30 22 4-22Q4 101 4 81Z"/>
  <path fill="#c5e2ff" d="M0 22Q0 1 22 1L126 0q20 0 20 20v53q0 20-20 20l-75 1-30 22 4-22Q0 94 0 74Z"/>
  <path stroke="#eff9ff" stroke-width="4" d="M8 32v-9Q8 9 23 9l43-1"/>
  <path stroke-width="6" d="M26 31h92M26 49h57M26 67h33"/>
</g>
<g transform="translate(125 131) rotate(7)" stroke="#237b79" stroke-width="3">
  <path fill="#228c82" opacity=".13" stroke="none" d="M3 26Q3 7 23 7h85q20 0 20 19v48q0 19-19 19l3 20-28-20H23Q3 93 3 74Z"/>
  <path fill="#a3ecda" d="M0 19Q0 0 20 0l85 1q20 0 20 18v48q0 19-19 19l3 20-28-20-61-1Q0 85 0 67Z"/>
  <path stroke="#e0fff4" stroke-width="4" d="M8 26v-6Q8 8 21 8h22"/>
  <path stroke-width="5.5" d="M22 39v8m10-17v26m10-17v8m10-23v38m10-45v52m10-36v20m10-26v32m10-23v14m10-11v8"/>
  <path stroke-width="2.6" d="M136 28q9 10 0 22m10-30q16 18 0 38"/>
</g>`+star(153,45,7,'#75a7e0')+star(37,216,6,'#46b6a5')+star(262,240,8,'#ffa35b')
document.getElementById('leftArt').innerHTML=headSVG(paint,'0 0 304 300')
let bands=''
for(let i=0;i<111;i++){
 const x=i*2.83-6,y=147+7*Math.sin(i/14)
 const peaks=[[14,6,29],[24,5,50],[35,4,23],[54,7,42],[65,6,56],[75,3,20],[88,6,32],[95,4,27]]
 const env=peaks.reduce((a,[b,w,h])=>a+h*Math.exp(-(((i-b)/w)**2)),0)
 const h=1.3+env*(.31+.69*Math.abs(Math.sin(i*83.4)))
 bands+='<path d="M'+x.toFixed(2)+' '+(y-h).toFixed(2)+'v'+(h*2).toFixed(2)+'"/>'
}
paint='<defs><linearGradient id="tones" gradientUnits="userSpaceOnUse" x1="0" x2="314"><stop stop-color="#4b94de"/><stop offset=".46" stop-color="#14b396"/><stop offset="1" stop-color="#078876"/></linearGradient></defs>'+
'<g transform="rotate(5 152 150)"><path stroke="#399e9a" opacity=".42" stroke-width="1.4" stroke-dasharray="4 7" d="M-5 147Q85 165 150 144t192 8"/><g stroke="url(#tones)" stroke-width="1.95">'+bands+'</g></g>'+
'<g stroke="#387c91" stroke-width="2.6"><path d="M63 85q31-41 87-27t83-5" stroke-dasharray="4 7"/><path d="M213 51q6 2 20 2l-10 14"/><path d="M41 210c-29 22-20 48 30 42s62-18 52-24-21 8-12 19 46 22 94 9" stroke-dasharray="5 7"/></g>'+
'<g transform="translate(233 208) rotate(10)" stroke="#29767c" stroke-width="3"><path d="M-27 9V-1a27 27 0 1 1 54 0V9"/><rect fill="#9ee7ce" x="-30" y="3" width="16" height="24" rx="6"/><rect fill="#9ee7ce" x="14" y="3" width="16" height="24" rx="6"/><path d="M37-9l10-6M39-1h12M34-17l5-9"/></g>'+
star(40,65,8,'#f5a354')+star(272,93,7,'#49b399')+star(156,225,6,'#7daae4')
document.getElementById('rightArt').innerHTML=headSVG(paint,'0 0 304 300')
