    (() => {
      'use strict';
      const root=document.documentElement,track=document.getElementById('track'),stage=document.getElementById('stage');
      const scenes=[...document.querySelectorAll('.scene')],photos=[...document.querySelectorAll('.photo')],links=[...document.querySelectorAll('[data-chapter]')];
      const motion=matchMedia('(prefers-reduced-motion: reduce)'),layout=matchMedia('(min-width: 701px) and (min-height: 580px)');
      const scrub=document.getElementById('scrub'),number=document.getElementById('number'),label=document.getElementById('dock-label'),watermark=document.getElementById('watermark');
      const curtain=document.querySelector('.curtain');
      const names=['THE ZAYRA','MOMENTS','THE ROOMS','ARRIVAL'];
      // Photo positions are percentages of the stage, interpolated continuously between scenes.
      const poses=[
        [[25,-14,1.12,-6,1],[39,8,.78,9,1],[18,26,.66,-10,1],[42,-29,.58,11,1]],
        [[-35,-22,.68,-9,1],[35,-22,.68,8,1],[-34,22,.68,7,1],[34,22,.68,-8,1]],
        [[-37,-10,.72,-13,1],[-25,27,.56,7,1],[37,-10,.72,13,1],[25,27,.56,-7,1]],
        [[-46,-26,.65,-15,.35],[46,-26,.65,15,.35],[-44,27,.58,9,.35],[44,27,.58,-9,.35]]
      ];
      let active=-1,frame=0,preloaderTimers=[],failsafeTimer=0;
      const animated=()=>!motion.matches&&layout.matches;
      const clamp=x=>Math.max(0,Math.min(1,x));
      const lockScroll=()=>{root.classList.add('is-preloading');document.body.classList.add('is-preloading')};
      const unlockScroll=()=>{root.classList.remove('is-preloading');document.body.classList.remove('is-preloading')};
      function finishPreloader(){
        curtain.classList.remove('is-closed','is-opening');
        curtain.setAttribute('aria-hidden','true');
        unlockScroll();
      }
      function runOpeningPreloader(){
        preloaderTimers.forEach(clearTimeout);
        preloaderTimers=[];
        if(failsafeTimer){clearTimeout(failsafeTimer);failsafeTimer=0}
        if(!curtain)return;

        const emblem=curtain.querySelector('.z-pre-emblem');
        const mainPath=curtain.querySelector('.z-mono-main');
        const echoPaths=Array.from(curtain.querySelectorAll('.z-mono-echo'));
        const sheenPath=curtain.querySelector('.z-mono-sheen');
        const ruleEl=curtain.querySelector('.z-pre-rule');
        const titleEl=curtain.querySelector('.z-pre-title');
        const subEl=curtain.querySelector('.z-pre-sub');
        const drawPaths=Array.from(curtain.querySelectorAll('.z-pre-draw'));

        const panel=curtain.querySelector('.curtain-panel');
        curtain.classList.remove('is-closed','is-opening');
        curtain.setAttribute('aria-hidden','true');
        if(panel){
          panel.style.transition='none';
          panel.style.transform='translateY(0)';
        }

        if(motion.matches){
          if(panel){
            curtain.getBoundingClientRect();
            panel.style.transition='';
            panel.style.transform='';
          }
          if(emblem)emblem.classList.add('is-glowing');
          if(ruleEl)ruleEl.classList.add('is-shown');
          if(titleEl)titleEl.classList.add('is-shown');
          if(subEl)subEl.classList.add('is-shown');
          drawPaths.forEach(p=>{p.style.transition='none';p.style.strokeDashoffset='0'});
          if(sheenPath)sheenPath.classList.remove('is-sweeping');
          curtain.classList.add('is-closed');
          lockScroll();
          preloaderTimers.push(setTimeout(()=>{
            curtain.classList.add('is-opening');
            curtain.classList.remove('is-closed');
            unlockScroll();
          },320));
          preloaderTimers.push(setTimeout(finishPreloader,600));
          failsafeTimer=setTimeout(finishPreloader,900);
          return;
        }

        if(emblem)emblem.classList.remove('is-glowing');
        if(ruleEl)ruleEl.classList.remove('is-shown');
        if(titleEl)titleEl.classList.remove('is-shown');
        if(subEl)subEl.classList.remove('is-shown');
        if(sheenPath){
          sheenPath.classList.remove('is-sweeping');
          if(typeof sheenPath.getTotalLength==='function'){
            sheenPath.style.setProperty('--z-sheen-len',String(Math.ceil(sheenPath.getTotalLength())));
          }
        }

        drawPaths.forEach(p=>{
          if(typeof p.getTotalLength!=='function')return;
          const len=Math.ceil(p.getTotalLength());
          p.style.transition='none';
          p.style.strokeDasharray=String(len);
          p.style.strokeDashoffset=String(len);
        });

        curtain.classList.add('is-closed');
        lockScroll();
        curtain.getBoundingClientRect();
        if(panel){
          requestAnimationFrame(()=>{
            panel.style.transition='';
            panel.style.transform='';
          });
        }

        preloaderTimers.push(setTimeout(()=>{
          if(mainPath){
            mainPath.style.transition='stroke-dashoffset 780ms cubic-bezier(0.22, 1, 0.36, 1)';
            mainPath.style.strokeDashoffset='0';
          }
        },40));

        preloaderTimers.push(setTimeout(()=>{
          echoPaths.forEach(p=>{
            p.style.transition='stroke-dashoffset 580ms cubic-bezier(0.22, 1, 0.36, 1)';
            p.style.strokeDashoffset='0';
          });
        },280));

        preloaderTimers.push(setTimeout(()=>{
          if(ruleEl)ruleEl.classList.add('is-shown');
        },320));

        preloaderTimers.push(setTimeout(()=>{
          if(titleEl)titleEl.classList.add('is-shown');
        },460));

        preloaderTimers.push(setTimeout(()=>{
          if(subEl)subEl.classList.add('is-shown');
          if(emblem)emblem.classList.add('is-glowing');
        },620));

        preloaderTimers.push(setTimeout(()=>{
          if(sheenPath){
            sheenPath.classList.remove('is-sweeping');
            void curtain.offsetWidth;
            sheenPath.classList.add('is-sweeping');
          }
        },900));

        preloaderTimers.push(setTimeout(()=>{
          curtain.classList.add('is-opening');
          curtain.classList.remove('is-closed');
          unlockScroll();
        },1780));

        preloaderTimers.push(setTimeout(finishPreloader,2700));
        failsafeTimer=setTimeout(finishPreloader,3400);
      }
      function show(index){
        if(index===active)return;
        const focusedScene=scenes.find(scene=>scene.contains(document.activeElement));
        if(focusedScene&&focusedScene!==scenes[index])return;
        active=index;
        scenes.forEach((scene,i)=>{scene.hidden=i!==index});
        links.forEach(link=>{if(Number(link.dataset.chapter)===index)link.setAttribute('aria-current','true');else link.removeAttribute('aria-current')});
        const n=String(index+1).padStart(2,'0');number.textContent=n;label.textContent=n+' / 04';watermark.textContent=names[index];
        stage.classList.toggle('is-dark',index===3);
      }
      function update(){
        frame=0;
        if(!animated()){
          active=-1;scenes.forEach(scene=>{scene.hidden=false});links.forEach(link=>link.removeAttribute('aria-current'));
          stage.classList.remove('is-dark');stage.style.removeProperty('--dark');return;
        }
        const distance=Math.max(1,track.offsetHeight-window.innerHeight);
        const p=clamp(-track.getBoundingClientRect().top/distance);
        const progress=p*3,from=Math.floor(progress),to=Math.min(3,from+1),t=progress-from;
        const ease=t*t*(3-2*t);
        photos.forEach((photo,i)=>{
          const a=poses[from][i],b=poses[to][i],v=a.map((x,j)=>x+(b[j]-x)*ease);
          photo.style.setProperty('--x',(v[0]*window.innerWidth/100).toFixed(1)+'px');
          photo.style.setProperty('--y',(v[1]*window.innerHeight/100).toFixed(1)+'px');
          photo.style.setProperty('--s',v[2].toFixed(3));photo.style.setProperty('--r',v[3].toFixed(1)+'deg');photo.style.setProperty('--o',v[4].toFixed(2));
        });
        stage.style.setProperty('--dark',clamp((progress-2.55)/.45).toFixed(2));
        stage.style.setProperty('--orbit',(0.15+Math.sin(p*Math.PI)*.65).toFixed(2));
        scrub.value=String(Math.round(p*1000));
        show(Math.min(3,Math.floor(progress+.5)));
      }
      function schedule(){if(!frame)frame=requestAnimationFrame(update)}
      function jump(p,behavior){
        const distance=Math.max(1,track.offsetHeight-window.innerHeight);
        window.scrollTo({top:window.scrollY+track.getBoundingClientRect().top+clamp(p)*distance,behavior});
      }
      root.classList.add('js');
      update();runOpeningPreloader();
      window.runOpeningPreloader=runOpeningPreloader;
      document.querySelectorAll('[data-replay-intro]').forEach(btn=>btn.addEventListener('click',runOpeningPreloader));
      window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);document.addEventListener('focusout',schedule);
      motion.addEventListener('change',()=>{runOpeningPreloader();schedule()});layout.addEventListener('change',schedule);
      links.forEach(link=>link.addEventListener('click',event=>{
        if(!animated())return;
        event.preventDefault();
        if(scenes.some(scene=>scene.contains(document.activeElement)))stage.focus({preventScroll:true});
        jump(Number(link.dataset.chapter)/3,'smooth');
      }));
      scrub.addEventListener('input',()=>jump(Number(scrub.value)/1000,'auto'));
    })();
