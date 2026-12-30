/* 跑道笔记 · pace-calculator.html 页面逻辑（独立文件）
   数据读写统一走本地存储；公共数据模块见 store.js */
/* ============================================================
   配速计算器逻辑（原生 JS）
   换算关系：配速(秒/km) = 总用时秒 / 距离km；速度 = 3600 / 配速
   ============================================================ */
(function(){
  "use strict";

  var mode = "pace";            // 当前模式：pace 算配速 / time 算完赛
  var $ = function(id){ return document.getElementById(id); };

  /* ---------- tab 切换 ---------- */
  document.querySelectorAll('.tab').forEach(function(tab){
    tab.addEventListener('click', function(){
      document.querySelectorAll('.tab').forEach(function(t){ t.classList.remove('active'); });
      tab.classList.add('active');
      mode = tab.getAttribute('data-mode');
      $('blockTime').style.display = mode === 'pace' ? '' : 'none';
      $('blockPace').style.display = mode === 'time' ? '' : 'none';
      $('errMsg').textContent = "";
      $('result').classList.remove('show');
    });
  });

  /* ---------- 快捷距离 ---------- */
  $('quickDist').addEventListener('click', function(e){
    var btn = e.target.closest('button');
    if(!btn) return;
    document.querySelectorAll('#quickDist button').forEach(function(b){ b.classList.remove('on'); });
    btn.classList.add('on');
    $('distance').value = btn.getAttribute('data-km');
  });

  /* ---------- 工具：秒 -> "M分SS秒" / "H:MM:SS" ---------- */
  function fmtClock(totalSec){
    totalSec = Math.round(totalSec);
    var h = Math.floor(totalSec/3600), m = Math.floor((totalSec%3600)/60), s = totalSec%60;
    if(h > 0) return h + ":" + String(m).padStart(2,'0') + ":" + String(s).padStart(2,'0');
    return m + "分" + String(s).padStart(2,'0') + "秒";
  }
  // 秒 -> 配速 "M'SS\""
  function fmtPace(secPerKm){
    secPerKm = Math.round(secPerKm);
    return Math.floor(secPerKm/60) + "'" + String(secPerKm%60).padStart(2,'0') + '"';
  }
  function num(v){ var n = parseInt(v,10); return isNaN(n) ? 0 : n; }

  /* ---------- 计算 ---------- */
  $('calcBtn').addEventListener('click', function(){
    $('errMsg').textContent = "";
    var dist = parseFloat($('distance').value);
    if(!(dist > 0)){ $('errMsg').textContent = "请填写正确的距离"; return; }

    if(mode === "pace"){
      // 用时 -> 配速
      var totalSec = num($('tH').value)*3600 + num($('tM').value)*60 + num($('tS').value);
      if(totalSec <= 0){ $('errMsg').textContent = "请填写完赛用时"; return; }

      var pace = totalSec / dist;                 // 秒/km
      var speed = 3600 / pace;                    // km/h
      $('rBig').textContent = fmtPace(pace) + "/km";
      $('rCap').textContent = "平均配速（每公里）";
      $('rGrid').innerHTML =
        box(speed.toFixed(2), "速度 km/h") +
        box(fmtClock(pace/10), "每 100m 用时") +
        box(fmtClock(totalSec), "总用时");
    }else{
      // 配速 -> 完赛时间
      var pM = num($('pM').value), pS = num($('pS').value);
      var paceSec = pM*60 + pS;
      if(paceSec <= 0){ $('errMsg').textContent = "请填写目标配速"; return; }

      var finishSec = paceSec * dist;
      var speed2 = 3600 / paceSec;
      $('rBig').textContent = fmtClock(finishSec);
      $('rCap').textContent = "预计完赛用时";
      $('rGrid').innerHTML =
        box(fmtPace(paceSec)+"/km", "目标配速") +
        box(speed2.toFixed(2), "速度 km/h") +
        box(dist.toFixed(2)+" km", "总距离");
    }
    $('result').classList.add('show');
  });

  function box(v,l){ return '<div class="box"><div class="v">'+v+'</div><div class="l">'+l+'</div></div>'; }

  $('year').textContent = new Date().getFullYear();
})();
