/* 跑道笔记 · interval-timer.html 页面逻辑（独立文件）
   数据读写统一走本地存储；公共数据模块见 store.js */
/* ============================================================
   间歇跑计时器逻辑（原生 JS + Web Audio，无外部依赖）
   计时基于时间戳 endAt，避免 setInterval 漂移；
   阶段队列：准备 → (快跑→慢跑)×N（最后一组无慢跑）
   ============================================================ */
(function(){
  "use strict";
  var $ = function(id){ return document.getElementById(id); };

  var R = 2*Math.PI*86;                 // 圆环周长（r=86）
  var phases = [];                        // 阶段队列
  var idx = -1;                           // 当前阶段下标
  var endAt = 0;                          // 当前阶段结束时间戳(ms)
  var remainMs = 0;                        // 暂停时剩余
  var timer = null;
  var running = false;
  var audioCtx = null;

  /* ---------- Web Audio 提示音 ---------- */
  function ensureAudio(){
    if(!audioCtx){
      var AC = window.AudioContext || window.webkitAudioContext;
      if(AC) audioCtx = new AC();
    }
    if(audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }
  // 单次蜂鸣：freq 频率(Hz)、dur 时长(秒)、delay 延后播放(秒)
  function beep(freq, dur, delay){
    if(!audioCtx) return;
    var t0 = audioCtx.currentTime + (delay||0);
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.6, t0+0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0+dur);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t0); osc.stop(t0+dur+0.02);
  }

  /* ---------- 根据设置构建阶段队列 ---------- */
  function buildPhases(){
    var prep = Math.max(0, parseInt($('prep').value,10)||0);
    var run  = Math.max(1, parseInt($('run').value,10)||1);
    var jog  = Math.max(1, parseInt($('jog').value,10)||1);
    var sets = Math.max(1, parseInt($('sets').value,10)||1);
    var list = [];
    if(prep>0) list.push({key:'prep', name:'准备', dur:prep, set:0});
    for(var i=1;i<=sets;i++){
      list.push({key:'run', name:'快跑', dur:run, set:i});
      if(i<sets) list.push({key:'jog', name:'慢跑', dur:jog, set:i});
    }
    return list;
  }

  /* ---------- 渲染 ---------- */
  function fmt(ms){
    var s = Math.max(0, Math.ceil(ms/1000));
    return String(Math.floor(s/60)).padStart(2,'0') + ":" + String(s%60).padStart(2,'0');
  }
  function totalSets(){ return Math.max(1, parseInt($('sets').value,10)||1); }

  function render(ms){
    var p = phases[idx];
    var card = $('timerCard');
    card.className = "card timer-card " + (p ? "st-"+p.key : "");
    if(!p){
      $('phaseLabel').textContent = "待开始";
      $('ringTime').textContent = "00:00";
      $('ringSet').textContent = "设置后点开始";
      $('ringFg').setAttribute('stroke-dashoffset', R);
      return;
    }
    $('phaseLabel').textContent = p.name;
    $('ringTime').textContent = fmt(ms);
    $('ringSet').textContent = p.key==='prep' ? "准备开始" : ("第 " + p.set + " / " + totalSets() + " 组");
    // 圆环进度（剩余比例）
    var ratio = Math.min(1, Math.max(0, ms/(p.dur*1000)));
    $('ringFg').setAttribute('stroke-dashoffset', R*(1-ratio));
  }

  /* ---------- 阶段切换音效 ---------- */
  function enterSound(p){
    if(p.key==='run'){ beep(880,.12,0); beep(880,.12,.18); }
    else if(p.key==='jog'){ beep(523,.18,0); }
    else if(p.key==='prep'){ beep(440,.15,0); }
  }

  /* ---------- tick：每 100ms 检查 ---------- */
  function tick(){
    var ms = endAt - Date.now();
    var p = phases[idx];
    // 最后 3 秒滴答（每秒一次，用 ceil 值变化时）
    if(ms > 0 && ms <= 3000){
      var sec = Math.ceil(ms/1000);
      if(sec !== tick._last){ tick._last = sec; beep(660,.07); }
    }
    if(ms <= 0){
      // 进入下一阶段
      if(idx < phases.length-1){
        idx++;
        var np = phases[idx];
        endAt = Date.now() + np.dur*1000;
        tick._last = null;
        enterSound(np);
        render(np.dur*1000);
      }else{
        finish();
      }
      return;
    }
    render(ms);
  }

  /* ---------- 开始 / 暂停 ---------- */
  $('startBtn').addEventListener('click', function(){
    ensureAudio();
    if(!running){
      if(phases.length === 0){
        phases = buildPhases();
        idx = 0;
        var p0 = phases[0];
        endAt = Date.now() + p0.dur*1000;
        enterSound(p0);
      }else{
        // 从暂停恢复
        endAt = Date.now() + remainMs;
        var cur = phases[idx];
        enterSound(cur);
      }
      running = true;
      $('startBtn').textContent = "暂停";
      setInputsDisabled(true);
      tick._last = null;
      timer = setInterval(tick, 100);
      tick();
    }else{
      // 暂停
      clearInterval(timer);
      remainMs = Math.max(0, endAt - Date.now());
      running = false;
      $('startBtn').textContent = "继续";
    }
  });

  /* ---------- 重置 ---------- */
  $('resetBtn').addEventListener('click', function(){
    clearInterval(timer);
    running = false;
    phases = []; idx = -1; remainMs = 0;
    $('startBtn').textContent = "开始";
    setInputsDisabled(false);
    render(0);
  });

  /* ---------- 完成 ---------- */
  function finish(){
    clearInterval(timer);
    running = false;
    // 完成上行三音
    beep(523,.15,0); beep(659,.15,.16); beep(784,.3,.32);
    $('timerCard').className = "card timer-card st-done";
    $('phaseLabel').textContent = "训练完成";
    $('ringTime').textContent = "00:00";
    $('ringSet').textContent = "共完成 " + totalSets() + " 组，拉伸放松吧";
    $('ringFg').setAttribute('stroke-dashoffset', 0);
    $('startBtn').textContent = "开始";
    setInputsDisabled(false);
    phases = []; idx = -1;
  }

  function setInputsDisabled(d){
    ['prep','run','jog','sets'].forEach(function(id){ $(id).disabled = d; });
  }

  $('year').textContent = new Date().getFullYear();
  render(0);
})();
