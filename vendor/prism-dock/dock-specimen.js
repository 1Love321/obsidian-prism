// Obsidian Prism Dock -- v2 Swiss Optical Specimen, Viewfinder, Status Header & Dialkit Slider Helper
// Pure DOM (0 HTML-sink writes), loaded before tab modules in Ch20 Prism Dock.
(function(r,f){'use strict';const a=f(r);if(r)r.__agPrismDockSpecimen=a;if(typeof globalThis!=='undefined'&&globalThis&&globalThis!==r)globalThis.__agPrismDockSpecimen=a;if(typeof window!=='undefined'&&window&&window!==r)window.__agPrismDockSpecimen=a;if(typeof module==='object'&&module.exports)module.exports=a;})(typeof globalThis!=='undefined'?globalThis:(typeof window!=='undefined'?window:this),function(G){'use strict';
  const VERSION='2.0.0';
  const Fn=(v)=>typeof v==='function',O=(v)=>!!(v&&typeof v==='object'&&!Array.isArray(v));
  const gK=(x)=>x?.uiKit||G?.__agPrismDockUiKit||(typeof window!=='undefined'?window.__agPrismDockUiKit:null)||null;
  const gB=(x)=>x?.bridges||G?.__agPrismDockBridges||(typeof window!=='undefined'?window.__agPrismDockBridges:null)||null;
  const tx=(x,k,fb)=>{const f=gB(x)?.tx;if(Fn(f))return f(x,k,fb);if(Fn(x?.t)){try{const r=x.t(k,fb);if(typeof r==='string'&&r.trim()&&r!==k)return r;}catch{}}return typeof fb==='string'?fb:String(k??'');};
  const mk=(x,tg,o,ch)=>{
    const k=gK(x);
    if(Fn(k?.mk))return k.mk(x,tg,o,ch);
    const d=x?.doc||x?.win?.document||(typeof document!=='undefined'?document:null);
    const n=d?.createElement?.(tg);if(!n)return null;
    if(O(o)){
      if(o.class)n.className=o.class;
      if(o.text!=null&&o.text!=='')n.textContent=String(o.text);
      if(o.style&&n.style){if(typeof o.style==='string')n.style.cssText=o.style;else if(O(o.style))for(const[sk,sv]of Object.entries(o.style)){if(sk.startsWith('--'))n.style.setProperty?.(sk,String(sv??''));else n.style[sk]=sv;}}
      if(O(o.attrs))for(const[ak,av]of Object.entries(o.attrs))if(av!=null&&av!==false)n.setAttribute?.(ak,av===true?'':String(av));
    }
    if(Array.isArray(ch))for(const c of ch)if(c&&typeof c==='object')n.appendChild(c);
    return n;
  };
  const ACC_MAP={
    follow:{d:'#8ab4f8',l:'#42403a',g:'rgba(138,180,248,0.24)'},
    cobalt:{d:'#4f8ef7',l:'#2563eb',g:'rgba(79,142,247,0.28)'},
    iris:{d:'#9a7cf7',l:'#6d4aff',g:'rgba(154,124,247,0.26)'},
    amber:{d:'#e09a3c',l:'#b4690e',g:'rgba(224,154,60,0.26)'},
    mono:{d:'#b4bac8',l:'#181816',g:'rgba(180,186,200,0.16)'},
  };
  const RAD_MAP={sharp:'2px',balanced:'5px',soft:'9px'};
  const STR_MAP={subtle:'0.52',balanced:'0.88',vivid:'1'};

  function renderAppearanceSpecimen(ctx,opts={}){
    const o=O(opts)?opts:{},isL=o.resolvedTheme==='light';
    const pal=String(o.palette||'obsidian'),gs=String(o.glowStyle||'prism'),gStr=String(o.glowStrength||'subtle');
    const accKey=String(o.accentTone||'follow'),acc=ACC_MAP[accKey]||ACC_MAP.follow;
    const ambNum=Math.max(0,Math.min(100,Number(o.ambientIntensity??70)||0));
    const rad=RAD_MAP[String(o.cornerStyle||'balanced')]||'5px';
    const vaOn=!!o.visualAccents;
    const palLbl=isL?(o.lightPreset==='crystal'?tx(ctx,'ao.crys','Crystal'):tx(ctx,'ao.alab','Alabaster')):(pal==='host'?tx(ctx,'ao.host','Native'):(pal==='warm'?tx(ctx,'ao.warm','Warm'):tx(ctx,'ao.obs','Obsidian')));
    const glowLbl=gs==='neon'?tx(ctx,'ao.neon','Neon'):tx(ctx,'ao.prism','Prism');
    const rimGrad=gs==='neon'
      ?'linear-gradient(90deg,transparent,#38bdf8 24%,#a855f7 52%,#f472b6 78%,transparent)'
      :(pal==='warm'&&!isL?'linear-gradient(90deg,transparent,#e08a58 22%,#eab34d 54%,#d97757 82%,transparent)':'var(--prism-top-sheen)');
    const stObj={
      '--spec-radius':rad,
      '--spec-accent':isL?acc.l:acc.d,
      '--spec-accent-glow':acc.g,
      '--spec-bg-glow':((ambNum/100)*0.72).toFixed(2),
      '--spec-rim-gradient':rimGrad,
      '--spec-rim-opacity':STR_MAP[gStr]||'0.78',
    };
    if(vaOn){
      stObj['--spec-bubble-bg']=isL?`color-mix(in srgb,${acc.l} 10%,#fbf9f4)`:`color-mix(in srgb,${acc.d} 16%,#2e313d)`;
      stObj['--spec-bubble-border']=isL?`color-mix(in srgb,${acc.l} 26%,transparent)`:`color-mix(in srgb,${acc.d} 34%,transparent)`;
    }
    const spec=mk(ctx,'div',{class:'swiss-specimen',style:stObj,attrs:{'data-testid':'prism-appearance-specimen','aria-hidden':'true'}},[
      mk(ctx,'div',{class:'swiss-spec-ambient'}),
      mk(ctx,'div',{class:'swiss-spec-top'},[
        mk(ctx,'span',{class:'swiss-spec-label'},[
          mk(ctx,'span',{text:tx(ctx,'swSpecimenTag','Live Optical Specimen')}),
          mk(ctx,'span',{class:'swiss-spec-meta',text:`${palLbl} \u00b7 ${glowLbl}`}),
        ]),
        mk(ctx,'span',{class:'swiss-signal-dot'}),
      ]),
      mk(ctx,'div',{class:'swiss-spec-ide'},[
        mk(ctx,'div',{class:'swiss-spec-side'},[
          mk(ctx,'div',{class:'swiss-spec-dots'},[mk(ctx,'span',{}),mk(ctx,'span',{}),mk(ctx,'span',{})]),
          mk(ctx,'div',{class:'swiss-spec-line is-active'}),
          mk(ctx,'div',{class:'swiss-spec-line w64'}),
          mk(ctx,'div',{class:'swiss-spec-line w52'}),
          mk(ctx,'div',{class:'swiss-spec-line w64'}),
        ]),
        mk(ctx,'div',{class:'swiss-spec-chat'},[
          mk(ctx,'div',{class:'swiss-spec-msgs'},[
            mk(ctx,'div',{class:'swiss-spec-ai'},[mk(ctx,'div',{class:'swiss-spec-line w92'}),mk(ctx,'div',{class:'swiss-spec-line w66'})]),
            mk(ctx,'div',{class:'swiss-spec-user'},[mk(ctx,'div',{class:'swiss-spec-line w92'}),mk(ctx,'div',{class:'swiss-spec-line w66'})]),
          ]),
          mk(ctx,'div',{class:'swiss-spec-comp'},[mk(ctx,'span',{class:'swiss-spec-comp-bar'}),mk(ctx,'span',{class:'swiss-spec-comp-send'})]),
        ]),
      ]),
    ]);
    return mk(ctx,'div',{class:'swiss-hero-band',attrs:{'data-dock-section':'appearance-specimen'}},[spec]);
  }

  function renderWallpaperViewfinder(ctx,opts={}){
    const o=O(opts)?opts:{},eff=String(o.slotKey||'dark'),en=!!o.enabled;
    const dot=mk(ctx,'span',{class:'swiss-signal-dot'+(en?'':' is-off'),attrs:{'data-role':'vf-signal-dot','aria-hidden':'true'}});
    const nameEl=mk(ctx,'span',{class:'wp-strip-name'});
    const hudLeft=mk(ctx,'div',{class:'wp-strip-top'},[
      mk(ctx,'div',{class:'wp-strip-titles wp-strip-info'},[dot,nameEl]),
      o.lightBadge||null,
    ].filter(Boolean));
    const hudRight=mk(ctx,'div',{class:'swiss-vf-hud-actions'},[o.masterToggle||null].filter(Boolean));
    return mk(ctx,'div',{class:'wp-current-strip swiss-viewfinder',attrs:{'data-testid':'prism-wp-current-strip','data-slot':eff}},[
      mk(ctx,'div',{class:'wp-thumb-mini',attrs:{'aria-hidden':'true'}}),
      mk(ctx,'div',{class:'swiss-vf-vignette',attrs:{'aria-hidden':'true'}}),
      mk(ctx,'span',{class:'swiss-vf-bracket tl',attrs:{'aria-hidden':'true'}}),
      mk(ctx,'span',{class:'swiss-vf-bracket tr',attrs:{'aria-hidden':'true'}}),
      mk(ctx,'span',{class:'swiss-vf-bracket bl',attrs:{'aria-hidden':'true'}}),
      mk(ctx,'span',{class:'swiss-vf-bracket br',attrs:{'aria-hidden':'true'}}),
      mk(ctx,'div',{class:'wp-strip-meta swiss-vf-hud'},[hudLeft,hudRight]),
    ]);
  }

  function renderSwissStatusHeader(ctx,opts={}){
    const o=O(opts)?opts:{},tone=o.tone==='amber'?' is-amber':(o.active===false?' is-off':'');
    const dot=mk(ctx,'span',{class:'swiss-signal-dot'+tone,attrs:{'aria-hidden':'true'}});
    const txt=mk(ctx,'span',{class:'swiss-status-text',text:String(o.text||'')});
    const meta=mk(ctx,'span',{class:'swiss-status-meta',text:String(o.meta||'')});
    const bar=mk(ctx,'div',{class:'swiss-status-bar',attrs:{'data-testid':o.testId||null,'data-swiss-status':'1'}},[
      mk(ctx,'div',{class:'swiss-status-left'},[dot,txt]),
      meta,
    ]);
    if(bar){
      bar.updateStatus=(nx={})=>{
        if(nx.text!==undefined)txt.textContent=String(nx.text||'');
        if(nx.meta!==undefined)meta.textContent=String(nx.meta||'');
        if(nx.active!==undefined||nx.tone!==undefined){
          dot.className='swiss-signal-dot'+(nx.tone==='amber'?' is-amber':(nx.active===false?' is-off':''));
        }
      };
    }
    return bar;
  }

  function enhanceDialkitSlider(rowEl,opts={}){
    if(!rowEl)return null;
    const re=rowEl.querySelector?.('.prism-range');
    if(!re||re.parentElement?.classList?.contains?.('swiss-dial-wrap'))return rowEl;
    const ctx=O(opts)?opts.ctx||opts:null;
    const ticks=[];
    for(let i=0;i<21;i++)ticks.push(mk(ctx||{doc:rowEl.ownerDocument},'span',{class:'swiss-dial-tick'+(i%5===0?' is-major':'')}));
    const fill=mk(ctx||{doc:rowEl.ownerDocument},'span',{class:'swiss-dial-fill'});
    const axis=mk(ctx||{doc:rowEl.ownerDocument},'div',{class:'swiss-dial-axis',attrs:{'aria-hidden':'true'}},[
      mk(ctx||{doc:rowEl.ownerDocument},'div',{class:'swiss-dial-ticks'},ticks),
      fill,
    ]);
    const needle=mk(ctx||{doc:rowEl.ownerDocument},'span',{class:'swiss-dial-needle',attrs:{'aria-hidden':'true'}});
    const focusRing=mk(ctx||{doc:rowEl.ownerDocument},'span',{class:'swiss-dial-focus',attrs:{'aria-hidden':'true'}});
    const wrap=mk(ctx||{doc:rowEl.ownerDocument},'div',{class:'swiss-dial-wrap'},[axis,needle]);
    if(!wrap)return rowEl;
    const parent=re.parentNode;
    if(parent){
      parent.insertBefore?.(wrap,re);
      wrap.appendChild(re);
      wrap.appendChild(focusRing);
    }
    const sync=()=>{
      const mn=Number(re.min||0),mx=Number(re.max||100),v=Number(re.value||0);
      const pct=mx>mn?Math.max(0,Math.min(100,((v-mn)/(mx-mn))*100)):0;
      const pStr=`${pct.toFixed(1)}%`;
      if(wrap.style?.setProperty)wrap.style.setProperty('--dial-pct',pStr);
      if(fill?.style)fill.style.width=pStr;
      if(needle?.style)needle.style.left=pStr;
    };
    re.addEventListener?.('input',sync);
    re.addEventListener?.('change',sync);
    re.addEventListener?.('pointerdown',()=>wrap.classList?.add?.('is-dragging'));
    re.addEventListener?.('pointerup',()=>wrap.classList?.remove?.('is-dragging'));
    re.addEventListener?.('pointercancel',()=>wrap.classList?.remove?.('is-dragging'));
    sync();
    rowEl.__agSyncDial=sync;
    return rowEl;
  }

  function renderValueRow(rowEl){
    if(!rowEl||rowEl.__agSwissKv)return rowEl||null;
    rowEl.__agSwissKv=true;
    rowEl.classList?.add?.('swiss-kv-row');
    const getBtns=()=>Array.from(rowEl.querySelectorAll?.('.seg-btn,.prism-seg-btn,.dock-seg-btn')||[]);
    const cycle=(ev)=>{
      const bs=getBtns().filter((b)=>!b.disabled);
      if(bs.length<2)return;
      const idx=bs.findIndex((b)=>b.classList?.contains?.('is-active')||b.getAttribute?.('aria-pressed')==='true'||b.getAttribute?.('aria-checked')==='true');
      const nx=bs[(idx>=0?idx+1:0)%bs.length];
      if(nx){ev?.preventDefault?.();ev?.stopPropagation?.();nx.click?.();}
    };
    rowEl.addEventListener?.('click',(ev)=>{
      const tg=ev?.target;
      if(!tg)return;
      if(tg.closest?.('.dock-reset-btn,.reset-dot-btn,.dock-reset-dot'))return;
      const hitBtn=tg.closest?.('.seg-btn,.prism-seg-btn,.dock-seg-btn');
      if(hitBtn){
        const isAct=hitBtn.classList?.contains?.('is-active')||hitBtn.getAttribute?.('aria-pressed')==='true'||hitBtn.getAttribute?.('aria-checked')==='true';
        if(isAct)cycle(ev);
        return;
      }
      cycle(ev);
    });
    return rowEl;
  }

  function renderDrawer(ctx,opts={}){
    const o=O(opts)?opts:{};
    const sum=mk(ctx,'summary',{class:'prism-fold-summary'},[
      mk(ctx,'span',{class:'swiss-drawer-title'},[
        o.num?mk(ctx,'span',{class:'swiss-idx-num',text:String(o.num)}):null,
        mk(ctx,'span',{text:`/ ${String(o.title||'')}`}),
      ].filter(Boolean)),
      mk(ctx,'span',{class:'swiss-drawer-right'},[
        o.summary?mk(ctx,'span',{class:'swiss-drawer-sum',text:String(o.summary)}):null,
        mk(ctx,'span',{class:'prism-fold-chevron',text:'\u25b8',attrs:{'aria-hidden':'true'}}),
      ].filter(Boolean)),
    ]);
    const body=mk(ctx,'div',{class:'prism-fold-body'},(o.children||[]).filter(Boolean));
    const attrs={'data-dock-fold':o.foldId||o.id||null,'data-dock-section':o.sectionId||o.id||null,...(O(o.attrs)?o.attrs:null)};
    if(o.testId)attrs['data-testid']=o.testId;
    const det=mk(ctx,'details',{class:'prism-fold swiss-drawer',attrs},[sum,body]);
    if(o.open&&det){det.open=true;det.setAttribute?.('open','');}
    return det;
  }

  function renderTypeSpecimen(ctx,opts={}){
    const o=O(opts)?opts:{},sz=String(o.uiFontSize||'default'),lig=!!o.ligatures;
    const px=sz==='12px'?'12px':(sz==='16px'?'16px':'14px');
    return mk(ctx,'div',{class:'swiss-type-plate',style:{'--swiss-type-sz':px},attrs:{'data-testid':'prism-type-specimen'}},[
      mk(ctx,'span',{class:'swiss-type-sample',text:`${tx(ctx,'swTypeSample','Type Specimen')} \u00b7 ${px}`}),
      mk(ctx,'span',{class:'swiss-type-code',text:'!== => 01:28',style:{fontVariantLigatures:lig?'common-ligatures contextual':'none'}}),
    ]);
  }

  return Object.freeze({
    version:VERSION,
    renderAppearanceSpecimen,
    renderWallpaperViewfinder,
    renderSwissStatusHeader,
    enhanceDialkitSlider,
    renderValueRow,
    renderDrawer,
    renderTypeSpecimen,
  });
});
