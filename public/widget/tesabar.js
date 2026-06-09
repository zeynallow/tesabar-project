var Tesabar=(function(e){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var t=class extends Error{constructor(e,t,n){super(`Tesabar API ${e}: ${t}`),this.status=e,this.code=t,this.body=n}},n=class{constructor(e,t){this.key=e,this.baseUrl=t}bootstrap(e){return this.post(`/widget/bootstrap`,e)}spin(e,t){return this.post(`/widget/spin`,{campaign_id:e,participant_token:t})}claim(e,t,n){return this.post(`/widget/claim`,{grant_id:e,participant_token:t,email:n})}trackBatch(e){return e.length===0?Promise.resolve():this.post(`/widget/track`,{events:e}).then(()=>void 0)}sendBeacon(e){if(e.length===0)return!0;if(typeof navigator>`u`||typeof navigator.sendBeacon!=`function`)return!1;let t=new Blob([JSON.stringify({events:e,snippet_key:this.key})],{type:`application/json`});return navigator.sendBeacon(this.baseUrl+`/widget/track`,t)}async post(e,n){let r=await fetch(this.baseUrl+e,{method:`POST`,mode:`cors`,credentials:`omit`,headers:{"Content-Type":`application/json`,"X-Tesabar-Key":this.key},body:JSON.stringify({...n,snippet_key:this.key})});if(!r.ok){let e={};try{e=await r.json()}catch(t){e={}}let n=typeof e.error==`string`?e.error:`http_error`;throw new t(r.status,n,e)}return await r.json()}},r=`tesabar_fp`;function i(){try{let e=localStorage.getItem(r);if(e&&e.length>=16)return e;let t=a();return localStorage.setItem(r,t),t}catch(e){return a()}}function a(){let e=[navigator.userAgent||``,navigator.language||``,String(screen.width)+`x`+String(screen.height),String(screen.colorDepth||24),String(new Date().getTimezoneOffset()),String(navigator.hardwareConcurrency||0),String(navigator.maxTouchPoints||0)].join(`|`)+`|`+o();return s(e)+s(e.split(``).reverse().join(``))}function o(){let e=new Uint32Array(2);return typeof crypto<`u`&&crypto.getRandomValues?crypto.getRandomValues(e):(e[0]=Math.floor(Math.random()*4294967295),e[1]=Math.floor(Math.random()*4294967295)),e[0].toString(36)+e[1].toString(36)}function s(e){let t=2166136261;for(let n=0;n<e.length;n++)t^=e.charCodeAt(n),t=Math.imul(t,16777619);return(t>>>0).toString(36).padStart(7,`0`)}function c(){let e=navigator.userAgent.toLowerCase();return/ipad|tablet/.test(e)?`tablet`:/mobi|iphone|ipod|android.+mobile/.test(e)?`mobile`:`desktop`}var l={claim_label:`Email me the code so I don't lose it`,email_placeholder:`you@example.com`,send:`Send`,sent:`Sent ✓`,copy:`Copy`,copied:`Copied`,error_blocked:`Access denied.`,error_global:`This campaign is closed for the day.`,error_per_user:`You've already played this. Come back later!`,error_plan_quota:`This campaign is paused for the month.`,error_rate_limited:`Too many tries. Please wait a moment.`,error_rate_limited_seconds:`Please try again in {s}s.`,error_generic:`Something went wrong. Please try again.`},u={en:l,az:{claim_label:`Kodu mənə email ilə göndər ki, itirməyim`,email_placeholder:`siz@example.com`,send:`Göndər`,sent:`Göndərildi ✓`,copy:`Kopyala`,copied:`Kopyalandı`,error_blocked:`Giriş qadağandır.`,error_global:`Bu kampaniya bu gün üçün bağlıdır.`,error_per_user:`Bunu artıq oynamısınız. Sonra qayıdın!`,error_plan_quota:`Bu kampaniya bu ay üçün dayandırılıb.`,error_rate_limited:`Çox cəhd. Bir az gözləyin.`,error_rate_limited_seconds:`{s} saniyə sonra yenidən cəhd edin.`,error_generic:`Xəta baş verdi. Yenidən cəhd edin.`},ru:{claim_label:`Отправьте мне код на email, чтобы не потерять`,email_placeholder:`вы@example.com`,send:`Отправить`,sent:`Отправлено ✓`,copy:`Копировать`,copied:`Скопировано`,error_blocked:`Доступ запрещён.`,error_global:`Кампания закрыта на сегодня.`,error_per_user:`Вы уже играли. Возвращайтесь позже!`,error_plan_quota:`Кампания приостановлена в этом месяце.`,error_rate_limited:`Слишком много попыток. Подождите.`,error_rate_limited_seconds:`Попробуйте снова через {s} сек.`,error_generic:`Что-то пошло не так. Попробуйте ещё раз.`},tr:{claim_label:`Kodu kaybetmemek için bana e-posta ile gönder`,email_placeholder:`siz@example.com`,send:`Gönder`,sent:`Gönderildi ✓`,copy:`Kopyala`,copied:`Kopyalandı`,error_blocked:`Erişim reddedildi.`,error_global:`Bu kampanya bugünlük kapalıdır.`,error_per_user:`Bunu zaten oynadınız. Daha sonra tekrar gelin!`,error_plan_quota:`Bu kampanya bu ay için durduruldu.`,error_rate_limited:`Çok fazla deneme. Lütfen bekleyin.`,error_rate_limited_seconds:`Lütfen {s} saniye sonra tekrar deneyin.`,error_generic:`Bir şeyler ters gitti. Tekrar deneyin.`}};function d(e){let t=(e||typeof document<`u`&&document.documentElement.lang||typeof navigator<`u`&&navigator.language||`en`).toLowerCase().split(`-`)[0];return t in u?t:`en`}function f(e){var t;let n=(t=u[e])==null?l:t;return(e,t)=>{var r;let i=(r=n[e])==null?l[e]:r;return t?i.replace(/\{(\w+)\}/g,(e,n)=>{var r;return String((r=t[n])==null?`{${n}}`:r)}):i}}var p=300,m=180,h=22;function g(e){let t=document.createElement(`div`);t.className=`scratch-wrap`,t.style.width=`300px`,t.style.height=`180px`;let n=document.createElement(`div`);n.className=`scratch-prize`,n.style.background=`#6366f1`,n.innerHTML=`<span class="scratch-prize-label">?</span>`,t.appendChild(n);let r=document.createElement(`canvas`);return r.className=`scratch-canvas`,b(r,e.cover_color,e.cover_label),t.appendChild(r),{container:t,canvas:r,prizeEl:n}}function _(e,t,n){e.style.background=n,e.innerHTML=``;let r=document.createElement(`span`);r.className=`scratch-prize-label`,r.textContent=t,e.appendChild(r)}function v(e,t,n){let r=e.getContext(`2d`);if(!r)return()=>{};let i=!1,a=!1,o=0,s=t=>{let n=e.getBoundingClientRect();return{x:(t.clientX-n.left)/n.width*p,y:(t.clientY-n.top)/n.height*m}},c=e=>{if(!i||a)return;let{x:c,y:l}=s(e);r.globalCompositeOperation=`destination-out`,r.beginPath(),r.arc(c,l,h,0,Math.PI*2),r.fill(),o++,o%4==0&&x(r)>=t/100&&(a=!0,n())},l=t=>{i=!0,e.setPointerCapture(t.pointerId),c(t)},u=e=>c(e),d=t=>{i=!1;try{e.releasePointerCapture(t.pointerId)}catch(e){}};return e.addEventListener(`pointerdown`,l),e.addEventListener(`pointermove`,u),e.addEventListener(`pointerup`,d),e.addEventListener(`pointercancel`,d),()=>{e.removeEventListener(`pointerdown`,l),e.removeEventListener(`pointermove`,u),e.removeEventListener(`pointerup`,d),e.removeEventListener(`pointercancel`,d)}}function y(e){return new Promise(t=>{e.style.transition=`opacity 400ms ease-out`,e.style.opacity=`0`,window.setTimeout(()=>{e.style.pointerEvents=`none`,t()},420)})}function b(e,t,n){let r=Math.min(window.devicePixelRatio||1,2);e.width=p*r,e.height=m*r,e.style.width=`300px`,e.style.height=`180px`;let i=e.getContext(`2d`);if(!i)return;i.setTransform(r,0,0,r,0,0);let a=i.createLinearGradient(0,0,p,m);a.addColorStop(0,t),a.addColorStop(1,S(t,-22)),i.fillStyle=a,i.fillRect(0,0,p,m),i.fillStyle=`rgba(255,255,255,0.88)`,i.font=`600 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`,i.textAlign=`center`,i.textBaseline=`middle`,i.fillText(n,p/2,m/2)}function x(e){let t=e.getImageData(0,0,e.canvas.width,e.canvas.height).data,n=Math.max(1,Math.floor(e.canvas.width/40)),r=Math.max(1,Math.floor(e.canvas.height/24)),i=0,a=0;for(let o=0;o<e.canvas.height;o+=r)for(let r=0;r<e.canvas.width;r+=n){let n=(o*e.canvas.width+r)*4+3;i++,t[n]<32&&a++}return i===0?0:a/i}function S(e,t){let n=/^#?([0-9a-f]{6})$/i.exec(e);if(!n)return e;let r=parseInt(n[1],16),i=r>>16&255,a=r>>8&255,o=r&255,s=t<0?0:255,c=Math.abs(t)/100;return i=Math.round((s-i)*c+i),a=Math.round((s-a)*c+a),o=Math.round((s-o)*c+o),`#`+((1<<24)+(i<<16)+(a<<8)+o).toString(16).slice(1)}var C=`
:host { all: initial; }
* { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }

.overlay {
    position: fixed; inset: 0; z-index: 2147483647;
    background: rgba(15, 23, 42, 0.72);
    display: flex; align-items: center; justify-content: center;
    padding: 16px; backdrop-filter: blur(4px);
    animation: tb-fade 200ms ease-out;
}

.modal {
    background: #0f172a; color: #f8fafc;
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 16px; padding: 24px;
    max-width: 440px; width: 100%;
    box-shadow: 0 20px 60px rgba(0,0,0,0.6);
    text-align: center;
    animation: tb-pop 220ms ease-out;
}

.close {
    position: absolute; top: 12px; right: 12px;
    width: 28px; height: 28px; border-radius: 50%;
    border: none; background: rgba(255,255,255,0.08);
    color: #cbd5e1; cursor: pointer; font-size: 16px;
    display: flex; align-items: center; justify-content: center;
}
.close:hover { background: rgba(255,255,255,0.14); }

.modal-wrap { position: relative; }

.title { font-size: 20px; font-weight: 600; margin: 0 0 4px; letter-spacing: -0.01em; }
.subtitle { font-size: 13px; color: #94a3b8; margin: 0 0 18px; line-height: 1.5; }

.wheel-wrap {
    position: relative; width: 280px; height: 280px;
    margin: 0 auto 18px;
}
.wheel-svg { width: 100%; height: 100%; transition: transform 4s cubic-bezier(0.17, 0.67, 0.21, 0.99); }
.pointer {
    position: absolute; top: -2px; left: 50%; transform: translateX(-50%);
    width: 0; height: 0;
    border-left: 10px solid transparent;
    border-right: 10px solid transparent;
    border-top: 16px solid #f8fafc;
    filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4));
}
.hub {
    position: absolute; top: 50%; left: 50%;
    width: 36px; height: 36px; margin: -18px 0 0 -18px;
    background: #0f172a; border: 3px solid #f8fafc;
    border-radius: 50%;
}

.btn {
    appearance: none; border: none; cursor: pointer;
    background: #6366f1; color: white;
    padding: 10px 22px; border-radius: 10px;
    font-size: 14px; font-weight: 600;
    transition: opacity 150ms, transform 80ms;
}
.btn:hover { opacity: 0.92; }
.btn:active { transform: translateY(1px); }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }

.result {
    margin-top: 14px; padding: 14px;
    border-radius: 10px; background: rgba(99, 102, 241, 0.12);
    border: 1px solid rgba(99, 102, 241, 0.3);
}
.result.lose { background: rgba(148, 163, 184, 0.08); border-color: rgba(148, 163, 184, 0.2); }
.result-label { font-size: 16px; font-weight: 600; margin: 0 0 6px; }
.result-detail { font-size: 13px; color: #cbd5e1; margin: 0 0 10px; }

.code {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 8px 14px; border-radius: 8px;
    background: rgba(255,255,255,0.06);
    border: 1px dashed rgba(255,255,255,0.2);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 14px; letter-spacing: 0.04em;
}
.copy {
    appearance: none; border: none; cursor: pointer;
    background: transparent; color: #818cf8;
    font-size: 12px; padding: 4px 6px; border-radius: 4px;
}
.copy:hover { background: rgba(255,255,255,0.06); }

.scratch-wrap {
    position: relative; margin: 0 auto 18px;
    border-radius: 14px; overflow: hidden;
    box-shadow: 0 10px 30px rgba(0,0,0,0.35);
    user-select: none; -webkit-user-select: none; touch-action: none;
}
.scratch-prize {
    position: absolute; inset: 0;
    display: flex; align-items: center; justify-content: center;
    text-align: center; padding: 16px;
}
.scratch-prize-label {
    font-size: 22px; font-weight: 700; color: #fff;
    letter-spacing: -0.01em; text-shadow: 0 1px 2px rgba(0,0,0,0.25);
}
.scratch-canvas {
    position: absolute; inset: 0;
    cursor: grab; display: block;
}
.scratch-canvas:active { cursor: grabbing; }
.scratch-hint {
    margin: 0 0 14px; font-size: 12px; color: #94a3b8;
}

.claim-form { margin-top: 16px; text-align: left; }
.claim-label {
    margin: 0 0 8px; font-size: 12px; color: #94a3b8;
}
.claim-row { display: flex; gap: 6px; }
.claim-input {
    flex: 1; appearance: none; outline: none;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.12);
    color: #f8fafc; font-size: 13px;
    padding: 8px 10px; border-radius: 8px;
}
.claim-input:focus { border-color: rgba(129,140,248,0.6); }
.claim-input:disabled { opacity: 0.6; }
.claim-btn {
    appearance: none; border: none; cursor: pointer;
    background: #6366f1; color: #fff;
    font-size: 13px; font-weight: 500;
    padding: 8px 14px; border-radius: 8px;
}
.claim-btn:hover { background: #4f46e5; }
.claim-btn:disabled { opacity: 0.6; cursor: default; }
.claim-status {
    margin: 8px 0 0; font-size: 12px; color: #94a3b8;
    min-height: 16px;
}
.claim-status.claim-ok { color: #34d399; }
.claim-status.claim-error { color: #f87171; }

@keyframes tb-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes tb-pop {
    from { transform: scale(0.92); opacity: 0 }
    to { transform: scale(1); opacity: 1 }
}
`,w=4e3,T=20,E=class{constructor(e){this.api=e,this.buffer=[],this.timer=null,this.participantToken=null,this.campaignId=null,this.bound=!1,this.sessionId=D()}setContext(e,t){this.participantToken=e,this.campaignId=t,this.bindUnloadHandlers()}push(e,t={}){if(this.buffer.push({event:e,payload:t,participant_token:this.participantToken,campaign_id:this.campaignId,session_id:this.sessionId,occurred_at:new Date().toISOString()}),this.buffer.length>=T){this.flush();return}this.scheduleFlush()}async flush(){if(this.timer!==null&&(window.clearTimeout(this.timer),this.timer=null),this.buffer.length===0)return;let e=this.buffer;this.buffer=[];try{await this.api.trackBatch(e)}catch(e){}}scheduleFlush(){this.timer===null&&(this.timer=window.setTimeout(()=>{this.timer=null,this.flush()},w))}bindUnloadHandlers(){if(this.bound||typeof window>`u`)return;this.bound=!0;let e=()=>{this.buffer.length!==0&&this.api.sendBeacon(this.buffer)&&(this.buffer=[])};window.addEventListener(`pagehide`,e),document.addEventListener(`visibilitychange`,()=>{document.visibilityState===`hidden`&&e()})}};function D(){return typeof crypto<`u`&&typeof crypto.randomUUID==`function`?crypto.randomUUID():`sid_`+Math.random().toString(36).slice(2)+Date.now().toString(36)}var O=class{constructor(e,t){this.triggers=e,this.onFire=t,this.fired=new Set,this.cleanups=[]}start(){this.triggers.forEach(e=>this.bind(e))}stop(){this.cleanups.forEach(e=>e()),this.cleanups=[]}fire(e){this.fired.has(e.type)||(this.fired.add(e.type),this.onFire(e))}bind(e){switch(e.type){case`page_load`:this.cleanups.push(this.bindPageLoad(e));break;case`delay`:this.cleanups.push(this.bindDelay(e));break;case`scroll_50`:this.cleanups.push(this.bindScroll(e));break;case`exit_intent`:this.cleanups.push(this.bindExitIntent(e));break}}bindPageLoad(e){let t=window.setTimeout(()=>this.fire(e),300);return()=>window.clearTimeout(t)}bindDelay(e){var t;let n=Number((t=e.config.seconds)==null?10:t),r=window.setTimeout(()=>this.fire(e),Math.max(1,n)*1e3);return()=>window.clearTimeout(r)}bindScroll(e){let t=()=>{let t=document.documentElement,n=Math.max(1,t.scrollHeight-window.innerHeight);window.scrollY/n>=.5&&this.fire(e)};return window.addEventListener(`scroll`,t,{passive:!0}),()=>window.removeEventListener(`scroll`,t)}bindExitIntent(e){let t=t=>{t.clientY<=0&&this.fire(e)};return document.addEventListener(`mouseout`,t),()=>document.removeEventListener(`mouseout`,t)}},k=`http://www.w3.org/2000/svg`;function A(e){let t=360/e.length,n=document.createElementNS(k,`svg`);n.setAttribute(`viewBox`,`0 0 280 280`),n.setAttribute(`class`,`wheel-svg`);let r=document.createElementNS(k,`g`);return r.setAttribute(`transform`,`translate(140 140)`),n.appendChild(r),e.forEach((e,n)=>{let i=n*t-90-t/2,a=M(138,i,i+t),o=document.createElementNS(k,`path`);o.setAttribute(`d`,a),o.setAttribute(`fill`,e.color),o.setAttribute(`stroke`,`rgba(0,0,0,0.18)`),o.setAttribute(`stroke-width`,`1`),r.appendChild(o);let s=i+t/2,c=140*.62,l=Math.cos(s*Math.PI/180)*c,u=Math.sin(s*Math.PI/180)*c,d=document.createElementNS(k,`text`);d.setAttribute(`x`,String(l)),d.setAttribute(`y`,String(u)),d.setAttribute(`fill`,F(e.color)),d.setAttribute(`font-size`,`12`),d.setAttribute(`font-weight`,`600`),d.setAttribute(`text-anchor`,`middle`),d.setAttribute(`dominant-baseline`,`middle`),d.setAttribute(`transform`,`rotate(${s+90} ${l} ${u})`),d.textContent=P(e.label,14),r.appendChild(d)}),n}function j(e,t,n){let r=360/t,i=(Math.random()-.5)*(r*.6),a=5*360+(360-n*r)+i;return new Promise(t=>{requestAnimationFrame(()=>{e.style.transform=`rotate(${a}deg)`}),window.setTimeout(()=>t(),4100)})}function M(e,t,n){let r=N(e,t),i=N(e,n),a=n-t<=180?0:1;return[`M 0 0`,`L ${r.x} ${r.y}`,`A ${e} ${e} 0 ${a} 1 ${i.x} ${i.y}`,`Z`].join(` `)}function N(e,t){let n=t*Math.PI/180;return{x:Math.cos(n)*e,y:Math.sin(n)*e}}function P(e,t){return e.length<=t?e:e.slice(0,t-1)+`…`}function F(e){let t=/^#?([0-9a-f]{6})$/i.exec(e);if(!t)return`#0f172a`;let n=parseInt(t[1].slice(0,2),16),r=parseInt(t[1].slice(2,4),16),i=parseInt(t[1].slice(4,6),16);return(.2126*n+.7152*r+.0722*i)/255>.6?`#0f172a`:`#ffffff`}var I=class{constructor(e){var t,r;this.participantToken=null,this.campaign=null,this.shown=!1,this.spinning=!1,this.triggers=null,this.hostElement=null,this.root=null;let i=((t=e.apiUrl)==null?R():t).replace(/\/$/,``);this.api=new n(e.key,i+`/api`),this.tracker=new E(this.api),this.debug=!!e.debug,this.locale=d((r=e.locale)==null?null:r),this.t=f(this.locale)}async init(){try{let e=await this.api.bootstrap(this.bootstrapPayload());this.consumeBootstrap(e)}catch(e){this.log(`bootstrap failed`,e)}}bootstrapPayload(){return{fingerprint:i(),url:location.href,device:c(),country:null,cart_value:0}}consumeBootstrap(e){var t,n;if(this.participantToken=e.participant_token,this.campaign=e.campaign,this.tracker.setContext(this.participantToken,(t=(n=this.campaign)==null?void 0:n.id)==null?null:t),this.tracker.push(`widget_loaded`,{url:location.href}),!this.campaign||!this.campaign.game){this.log(`no campaign matched`);return}this.triggers=new O(this.campaign.triggers,()=>this.show()),this.triggers.start()}show(){if(this.shown||!this.campaign||!this.campaign.game)return;this.shown=!0,this.hostElement=document.createElement(`div`),this.hostElement.setAttribute(`data-tesabar`,``),document.body.appendChild(this.hostElement),this.root=this.hostElement.attachShadow({mode:`closed`});let e=document.createElement(`style`);e.textContent=C,this.root.appendChild(e),this.renderIntro(),this.tracker.push(`widget_shown`,{url:location.href})}close(){this.hostElement&&(this.hostElement.remove(),this.hostElement=null,this.root=null),this.tracker.push(`widget_closed`,{}),this.tracker.flush()}renderIntro(){if(!this.root||!this.campaign||!this.campaign.game)return;let e=this.campaign.game,t=document.createElement(`div`);t.className=`overlay`;let n=document.createElement(`div`);n.className=`modal-wrap`;let r=document.createElement(`div`);r.className=`modal`;let i=document.createElement(`button`);i.className=`close`,i.textContent=`×`,i.addEventListener(`click`,()=>this.close());let a=document.createElement(`h2`);a.className=`title`,a.textContent=e.config.intro_title;let o=document.createElement(`p`);o.className=`subtitle`,o.textContent=e.config.intro_description,r.appendChild(a),r.appendChild(o),e.type===`scratch_card`?this.renderScratch(r,e.config):this.renderWheel(r,e.config),n.appendChild(i),n.appendChild(r),t.appendChild(n),this.root.appendChild(t)}renderWheel(e,t){let n=document.createElement(`div`);n.className=`wheel-wrap`;let r=A(t.slices),i=document.createElement(`div`);i.className=`pointer`;let a=document.createElement(`div`);a.className=`hub`,n.appendChild(r),n.appendChild(i),n.appendChild(a);let o=document.createElement(`button`);o.className=`btn`,o.textContent=t.spin_button_label,o.addEventListener(`click`,()=>this.handleSpinWheel(r,o,e,t.slices.length)),e.appendChild(n),e.appendChild(o)}renderScratch(e,t){let{container:n,canvas:r,prizeEl:i}=g(t),a=document.createElement(`p`);a.className=`scratch-hint`,a.textContent=`Drag to scratch the foil.`;let o=document.createElement(`button`);o.className=`btn`,o.textContent=t.reveal_button_label,o.style.display=`none`,o.addEventListener(`click`,()=>this.close()),e.appendChild(n),e.appendChild(a),e.appendChild(o);let s=!1;r.addEventListener(`pointerdown`,async()=>{if(!(s||!this.campaign||!this.participantToken)){s=!0;try{let n=await this.api.spin(this.campaign.id,this.participantToken);_(i,n.slice.label,n.slice.color),v(r,t.reveal_threshold,async()=>{await y(r),o.style.display=``,this.renderResult(e,n)})}catch(t){this.log(`scratch spin failed`,t),s=!1,this.renderApiError(e,t),o.style.display=``}}},{once:!0})}async handleSpinWheel(e,t,n,r){if(!(this.spinning||!this.campaign||!this.participantToken)){this.spinning=!0,t.disabled=!0;try{let t=await this.api.spin(this.campaign.id,this.participantToken);await j(e,r,t.index),this.renderResult(n,t)}catch(e){this.log(`spin failed`,e),this.renderApiError(n,e),t.disabled=!1,this.spinning=!1}}}renderApiError(e,t){let n=L(t,this.t),r=document.createElement(`div`);r.className=`result lose`;let i=document.createElement(`p`);i.className=`result-label`,i.textContent=n,r.appendChild(i),e.appendChild(r)}renderResult(e,t){let n=document.createElement(`div`);n.className=`result`+(t.is_winning?``:` lose`);let r=document.createElement(`p`);if(r.className=`result-label`,r.textContent=t.is_winning?`🎉 You won: ${t.slice.label}`:`Better luck next time!`,n.appendChild(r),t.is_winning&&t.reward){var i,a;let e=document.createElement(`p`);e.className=`result-detail`,e.textContent=t.reward.name,n.appendChild(e),this.tracker.push(`reward_won`,{reward_id:t.reward.id}),(i=t.grant)!=null&&i.code&&n.appendChild(this.codeBlock(t.grant.code)),(a=t.grant)!=null&&a.id&&n.appendChild(this.emailCaptureForm(t.grant.id))}e.appendChild(n)}emailCaptureForm(e){let t=document.createElement(`div`);t.className=`claim-form`;let n=document.createElement(`p`);n.className=`claim-label`,n.textContent=this.t(`claim_label`),t.appendChild(n);let r=document.createElement(`div`);r.className=`claim-row`;let i=document.createElement(`input`);i.type=`email`,i.placeholder=this.t(`email_placeholder`),i.className=`claim-input`;let a=document.createElement(`button`);a.type=`button`,a.className=`claim-btn`,a.textContent=this.t(`send`);let o=document.createElement(`p`);return o.className=`claim-status`,a.addEventListener(`click`,async()=>{let t=i.value.trim();if(!t||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)){o.textContent=this.t(`error_generic`),o.className=`claim-status claim-error`;return}if(this.participantToken){a.disabled=!0,i.disabled=!0,o.textContent=`…`,o.className=`claim-status`;try{await this.api.claim(e,this.participantToken,t),o.textContent=this.t(`sent`),o.className=`claim-status claim-ok`,r.style.display=`none`}catch(e){o.textContent=this.t(`error_generic`),o.className=`claim-status claim-error`,a.disabled=!1,i.disabled=!1}}}),r.appendChild(i),r.appendChild(a),t.appendChild(r),t.appendChild(o),t}codeBlock(e){let t=document.createElement(`div`);t.className=`code`;let n=document.createElement(`span`);n.textContent=e;let r=document.createElement(`button`);return r.className=`copy`,r.textContent=this.t(`copy`),r.addEventListener(`click`,()=>{var t;(t=navigator.clipboard)==null||t.writeText(e).then(()=>{r.textContent=this.t(`copied`),this.tracker.push(`coupon_copied`,{code:e}),window.setTimeout(()=>r.textContent=this.t(`copy`),1500)})}),t.appendChild(n),t.appendChild(r),t}log(...e){this.debug&&console.warn(`[tesabar]`,...e)}};function L(e,n){if(e instanceof t){if(e.code===`rate_limited`){let t=typeof e.body.retry_after==`number`?e.body.retry_after:0;return t>0?n(`error_rate_limited_seconds`,{s:t}):n(`error_rate_limited`)}if(e.code===`limit_exceeded`){let t=e.body.scope;return n(t===`blocked`?`error_blocked`:t===`global`?`error_global`:t===`plan_quota`?`error_plan_quota`:`error_per_user`)}}return n(`error_generic`)}function R(){if(typeof location<`u`){let e=document.currentScript;if(e!=null&&e.src)try{return new URL(e.src).origin}catch(e){}}return``}var z=null,B={init(e){if(z)return;if(!e||typeof e.key!=`string`||e.key===``){console.warn(`[tesabar] init() requires a valid key`);return}z=new I(e);let t=()=>z==null?void 0:z.init();document.readyState===`loading`?document.addEventListener(`DOMContentLoaded`,t,{once:!0}):t()}};typeof window<`u`&&(window.Tesabar=B,V());function V(){var e,t,n;let r=document.currentScript,i=r==null||(e=r.dataset)==null?void 0:e.key;if(!i)return;let a=r==null||(t=r.dataset)==null?void 0:t.apiUrl;B.init({key:i,apiUrl:a,debug:(r==null||(n=r.dataset)==null?void 0:n.debug)===`true`})}return e.Tesabar=B,e})({});
//# sourceMappingURL=tesabar.js.map