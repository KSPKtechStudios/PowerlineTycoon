// Small, self-contained elevation drawings for the parts cabinet and inspector.
function structureArt(spec={},compact=false){
  const {kind='pole',pole='wood',arm='wood',tx='single',ins='white',
    guy='none',finish='normal',v=20}=spec;
  const transformer=kind==='tx',tower=transformer&&tx==='tower';
  const breaker=kind==='switch'||kind==='source',equipment=transformer||breaker;
  const pair=kind==='source'||(transformer?tx==='pair':kind!=='switch'&&pole==='pair');
  const aFrame=kind==='pole'&&pole==='a',lv=kind==='pole'&&+v===.23;
  const side=arm==='side',hook=arm==='hook',delta=arm==='delta'||arm==='kit',pas=arm==='pas';
  const head=spec.detail==='head'&&!equipment&&!lv;
  const vertical=arm==='vertical',suspension=arm==='suspension';
  const hub=vertical?32:side?pair?32:25:50;
  const legs=pair?[hub-17,hub+17]:aFrame?[hub-2.6,hub+2.6]:[hub];
  const xFeet=legs.map(x=>aFrame?hub+(x<hub?-17:17):x);
  const y=delta?34:arm==='double'?28:22;
  const ink='#294253',metal='#708995',shine='#c7d9de',light='#eff6f5',
    ochre='#d69725',lead='#45616f',rust='#945638',green='#638384';
  const [shaft,edge,glint]=pole==='concrete'&&kind==='pole'
    ?['#a6b1b2','#596f78','#e5ecee']:spec.mods?.wood==='kelo'||finish==='aged'
    ?['#918d81','#575952','#d3c9b9']:['#ac7f52','#664d3c','#e4bc81'];
  const w=compact?1.8:1.28;
  let svg='';
  function path(d,stroke=ink,weight=w,fill='none'){
    svg+='<path d="'+d+'" stroke="'+stroke+'" stroke-width="'+weight+'" fill="'+fill+'"/>';
  }
  function box(x,y,a,b,fill,stroke=ink,weight=1,r=.35){
    svg+='<rect x="'+x+'" y="'+y+'" width="'+a+'" height="'+b+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+weight+'"/>';
  }
  function disc(x,y,r,fill,stroke='none',weight=1){
    svg+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+weight+'"/>';
  }
  function bolt(x,y){
    disc(x,y,compact?1.2:.95,ink);if(!compact)disc(x-.2,y-.18,.43,shine);
  }
  function bushing(x,base,shade=ins,scale=1){
    const glass=shade==='glass',dark=shade==='brown',body=glass?'#59afa6':dark?'#90583d':'#fffdf3';
    const border=glass?'#226263':dark?'#4b3430':'#425d6b';
    svg+='<g transform="translate('+x+' '+base+') scale('+scale+')">';
    path('M0 0V-10.9',ink,compact?2.45:1.75);
    path('M-3.1-2.3 -1.6-6h3.2l1.5 3.7Z',border,1.05,body);
    path('M-3.8-5.8 -1.9-8.6Q0-10 1.9-8.6L3.8-5.8Z',border,1.1,body);
    if(!compact){
      path('M-1.6-6.7h2M-1.1-3.2H.6',dark?'#dca585':'#fff',.75);
      path('M-1.9-10.1h3.8',ink,1);
    }
    svg+='</g>';
  }
  function beam(left,right,Y,timber=false){
    const h=timber?4.7:compact?3.5:3.1;
    box(left,Y,right-left,h,timber?shaft:metal,timber?edge:ink,1.25);
    path('M'+(left+1)+' '+(Y+.9)+'H'+(right-1),timber?glint:shine,.8);
    if(!compact&&timber)path('M'+(left+2)+' '+(Y+2.7)+'h12m4 0h8M'+(right-14)+' '+(Y+2.7)+'h8',edge,.5);
  }
  function chain(x,y,angle,count,scale=1){
    const body=ins==='glass'?'#65b6aa':ins==='brown'?'#906148':'#f9f8ee';
    svg+='<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+scale+')">';
    path('M0 0v'+(count*4.4+6),ink,2.1);
    for(let i=0;i<count;i++){
      const dy=1.5+4.4*i;
      path('M-1 '+dy+'h2l2.4 2.8h-6.8Z',ink,.87,body);
    }
    box(-1.9,count*4.4+2,3.8,2.1,metal,ink,.88);
    svg+='</g>';
  }
  function guyWire(fx,tx0,ty){
    const dx=tx0-fx,dy=ty-100;
    const q=t=>(fx+t*dx)+' '+(100+t*dy);
    path('M'+q(0)+'L'+q(1),lead,compact?1.5:1);
    path('M'+q(.03)+'L'+q(.26),ink,3.8);
    path('M'+q(.04)+'L'+q(.25),ochre,2.4);
    path('M'+q(.55)+'L'+q(.62),ink,3.4);
    path('M'+q(.56)+'L'+q(.61),shine,1.6);
  }
  if(!head){
    path('M14 101H86','#99abb0',1.25);
    path('M26 104H62m4 0h7','#afc0c3',1);
  }
  if(tower){
    box(29,38,42,61,'#b56b4a',ink,1.45);
    box(60,39,11,58,'#995039','none',0);
    for(let i=0;i<8;i++){
      const yy=43+i*7;
      path('M31 '+yy+'h5 M52 '+yy+'h6M62 '+(yy+3)+'h7','#d5926a',.91);
      if(!compact)path('M'+(i%2===0?36:33)+' '+yy+'v3h4m19-2v3h3','#db9472',.66);
    }
    box(26,95,48,5,'#8e9da2');
    box(38,68,20,30,'#d7c6a9');
    box(40,70,16,28,'#436363');
    box(36,66,24,3,metal);
    box(38,46,16,11,'#edd5b3');
    box(40,47,12,9,ink);
    path('M41 49h10m-10 2h10m-10 2h10',metal,1);
    disc(53,88,1.2,shine);
    path('M27 37 50 22 73 37v2H27Z',ink,1.4,metal);
    path('M50 22 64 37H38Z',ink,.9,lead);
    path('M24 38h52',ink,3);
    path('M34 33V17M66 33V17',ink,2.2);
    beam(26,74,16);
    for(const x of [30,50,70])bushing(x,16,ins,.86);
  }else{
    const capY=lv?16:hook?16:delta?14:suspension?11:side||pair?y-2:y-5;
    if(guy!=='none'){
      const first=side?96:5;
      guyWire(first,side?legs.at(-1):legs[0],y+12);
      if(guy==='double')guyWire(side?3:95,side?legs[0]:legs.at(-1),y+12);
    }
    legs.forEach((x,i)=>{
      const foot=xFeet[i],top=aFrame?2:2.55,base=top+1.1;
      path('M'+(x-top)+' '+capY+'h'+(2*top)+'L'+(foot+base)+' 100h-'+(2*base)+'Z',edge,1.2,shaft);
      path('M'+(x-top+.95)+' '+(capY+2)+'L'+(foot-base+1.25)+' 98',glint,1.05);
      path('M'+(x-top)+' '+capY+'h'+(2*top),ink,1.75);
      if(!compact){
        const k=(foot-x)/(100-capY);
        for(const z of [44,68,83]){
          const xx=x+(z-capY)*k;
          path('M'+(xx+.6)+' '+z+'l'+(k*7)+' 7',edge,.57);
        }
        box(foot-1.4,89,2.4,3.6,'#f8ce62',edge,.54);
      }
    });
    const pins=[];
    if(lv){
      const x=legs.at(-1);
      path('M'+x+' 33l12-10H'+x,ink,2.1);
      path('M7 25Q29 36 '+(x+10)+' 24Q80 28 93 23',ink,3.8);
      path('M7 24Q29 35 '+(x+10)+' 23Q80 27 93 22',metal,1);
      box(x+7,20,8,7,lead,ink,1,1.5);
      path('M'+(x+10)+' 21v5',shine,1.3);
    }else if(suspension){
      path('M23 15L33 32M77 15L67 32M33 16L67 42M67 16L33 42',lead,2.1);
      beam(8,92,13);
      for(const x of legs){bolt(x,14.4);bolt(x,32);bolt(x,42)}
      for(const x of [14,50,86]){
        chain(x,16,0,4);
        path('M'+(x-3)+' 38.5h6',ink,2.2);
      }
    }else if(vertical){
      for(let i=0;i<3;i++){
        const x=60+i*2,h=50-i*17;
        path('M32 '+(h+9)+'L'+(x-3)+' '+(h+1),lead,2);
        beam(30,x+4,h);
        bushing(x,h,ins,1.02);
        bolt(32,h+1.6);bolt(32,h+9);
      }
    }else if(arm==='strain'){
      path('M32 22L50 40L68 22M50 23V15',lead,1.85);
      beam(18,82,20);
      beam(15,79,25);
      for(const x of [25,50,75]){
        chain(x+2,20,-154,3,.75);
        chain(x,28,26,3,.88);
        if(x!==50)path('M'+(x+8.3)+' 7Q'+(x+17)+' 48 '+(x-7)+' 42',ink,1.5);
      }
      bushing(50,17,ins,.96);
      path('M56 7Q48 3 48 13L43 42',ink,1.1);
    }else if(hook){
      // Staggered bell insulators on separate swept hooks, no crossarm.
      path('M51 25C58 25 57 34 64 34Q70 34 70 29M48 39C40 39 40 49 34 49Q28 49 28 44',ink,2.5);
      path('M50 16V13',ink,2.2);
      pins.push([28,44],[50,15],[70,29]);
      for(const [x,z] of pins)bushing(x,z,ins,1.16);
    }else{
      const left=pas?28:side?(pair?12:19):14,right=pas?72:side?91:86;
      const pitch=pas?16:+v===45?33:29;
      const xs=side?[hub+9,(hub+9+right-6)/2,right-6]:[hub-pitch,hub,hub+pitch];
      if(pair&&!equipment){
        path('M'+legs[0]+' '+(y+3)+'L'+legs[1]+' '+(y+23)+'M'+legs[1]+' '+(y+3)+'L'+legs[0]+' '+(y+23),lead,1.75);
        beam(legs[0]-4,legs[1]+4,y+22);
      }else if(!pair){
        const base=y+(side?24:pas?13:18),bracket=arm==='wood'?rust:lead,span=pas?14:20;
        if(side)path('M'+hub+' '+base+' 76 '+(y+2)+'M'+hub+' '+(base-10)+' 56 '+(y+2),bracket,w+.7);
        else path('M'+(hub-span)+' '+(y+2)+'L'+hub+' '+base+' '+(hub+span)+' '+(y+2),bracket,w+.58);
        box(hub-3.7,base-1.4,7.4,2.9,bracket,ink,.5);
      }
      if(arm==='double'){
        beam(left+3,right+3,y-9);
        for(const x of xs)bushing(x+3,y-9,ins,.85);
        for(const x of [left+9,right-10])path('M'+x+' '+y+'l3-7',ink,2);
      }
      if(pair&&delta)beam(hub-20,hub+20,capY);
      beam(left,right,y,arm==='wood');
      for(const x of legs)bolt(x,y+1.9);
      xs.forEach((x,i)=>{
        const centre=i===1&&!side&&!pas&&delta;
        const base=centre?capY:y;
        pins.push([x,base]);
        bushing(x,base,ins,+v===45?1.15:1);
        if(pas)disc(x,base-10.5,2.1,ink);
        if(!centre)bolt(x,y+2);
      });
      if(arm==='branch'){
        path('M28 34L50 53L72 45',lead,1.72);
        path('M24 33L77 44',ink,4.2);
        path('M24 33L77 44',metal,2.25);
        for(let i=0;i<3;i++){
          const x=29+i*20,h=34+i*4;
          chain(x,h,-48,3,.82);
          const [sx,sy]=pins[i];
          path('M'+sx+' '+(sy-10)+'C'+(sx-5)+' '+(h-10)+' '+(x+17)+' '+(h-11)+' '+(x+11)+' '+(h+10),ink,compact?1.56:1.04);
        }
      }
    }
    if(equipment){
      const barY=delta?50:arm==='double'?47:43;
      const xs=[33,50,67];
      xs.forEach((x,i)=>{
        const [px,py]=pins[i]||[x,y];
        const dx=(i-1)*8;
        path('M'+px+' '+(py-10)+'C'+(px+dx-5)+' '+(py-4)+' '+(x+dx-6)+' '+(barY-13)+' '+x+' '+(barY-7),ink,compact?1.35:1.02);
        bushing(x,barY,'brown',.69);
        if(transformer)path('M'+x+' '+(barY+1)+'Q'+x+' '+(barY+11)+' '+(50+(i-1)*8)+' '+(barY+14),ink,1.65);
        else{
          path('M'+(x-2)+' '+(barY-7)+'l6-6',lead,2.55);
          disc(x+4,barY-13,1.7,'#c8643d');
        }
      });
      beam(26,74,barY);
      if(transformer){
        const lid=barY+19,dx=pair?13.5:12.5;
        for(const x of [42,50,58])bushing(x,lid,'brown',.66);
        box(50-dx,lid,dx*2,16,green,ink,1.4,1.3);
        for(let x=50-dx+3;x<50+dx-1;x+=3.5)path('M'+x+' '+(lid+2)+'v11',lead,1.44);
        beam(49-dx,51+dx,lid-1);
        if(!pair){
          path('M62 '+(lid+1)+'h7v-4',ink,1.8);
          disc(69,lid-4,4,metal,ink,1.5);
          path('M40 '+(lid+16)+'H60',ink,2);
        }else beam(29,71,lid+16);
      }else{
        path('M31 '+(barY+2)+'L45 '+(barY+9)+'v27M69 '+(barY+2)+'L55 '+(barY+9)+'v27',lead,1.8);
        box(43,78,14,10,green,ink,1.4);
        box(46,80,7,2,shine,'none',0);
        disc(53,85,1.25,ochre);
      }
    }
  }
  const view=head?(hook?'16 0 68 64':vertical?'13 0 68 64':side?'6 1 92 64':suspension?'4 0 92 64':'7 0 86 64'):'0 0 100 108';
  return '<svg class="structure-art" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'" preserveAspectRatio="xMidYMid meet"><g fill="none" stroke="none" stroke-linecap="round" stroke-linejoin="round">'+svg+'</g></svg>';
}
