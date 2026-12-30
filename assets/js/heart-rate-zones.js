/* 跑道笔记 · heart-rate-zones.html 页面逻辑（独立文件）
   数据读写统一走本地存储；公共数据模块见 store.js */
/* ============================================================
   心率区间计算逻辑（原生 JS）
   HRmax = 220 - age；HRR(储备) = HRmax - RHR
   最大心率法：区间 = HRmax × 百分比
   Karvonen：区间 = RHR + HRR × 百分比
   ============================================================ */
(function(){
  "use strict";
  var $ = function(id){ return document.getElementById(id); };
  var method = "karvonen";

  // 五个训练区间定义：[下限%, 上限%, 名称, 用途]
  var ZONE_DEF = [
    [0.50, 0.60, "Z1", "热身 / 恢复跑"],
    [0.60, 0.70, "Z2", "有氧基础 / 轻松跑"],
    [0.70, 0.80, "Z3", "有氧耐力 / 节奏跑"],
    [0.80, 0.90, "Z4", "乳酸阈值 / 快跑"],
    [0.90, 1.00, "Z5", "最大摄氧 / 间歇冲刺"]
  ];

  /* ---------- 算法切换 ---------- */
  document.querySelectorAll('.method button').forEach(function(btn){
    btn.addEventListener('click', function(){
      document.querySelectorAll('.method button').forEach(function(b){ b.classList.remove('active'); });
      btn.classList.add('active');
      method = btn.getAttribute('data-m');
    });
  });

  /* ---------- 按百分比算单次 bpm ---------- */
  function bpmAt(pct, hrMax, rhr){
    if(method === "karvonen") return rhr + (hrMax - rhr) * pct;
    return hrMax * pct;
  }

  /* ---------- 计算 ---------- */
  $('calcBtn').addEventListener('click', function(){
    var age = parseInt($('age').value,10);
    var rhr = parseInt($('rhr').value,10);
    if(!(age>=8 && age<=80)){ alert("请填写正确的年龄（8–80）"); return; }
    if(method==="karvonen" && !(rhr>=35 && rhr<=100)){ alert("请填写正确的静息心率（35–100）"); return; }

    var hrMax = 220 - age;
    var reserve = hrMax - rhr;

    $('vMax').textContent = hrMax;
    $('vReserve').textContent = method==="karvonen" ? reserve : "—";
    $('summary').classList.add('show');

    // 逐区间渲染
    var html = "";
    ZONE_DEF.forEach(function(z, i){
      var lo = Math.round(bpmAt(z[0], hrMax, rhr));
      var hi = Math.round(bpmAt(z[1], hrMax, rhr));
      var pctText = Math.round(z[0]*100) + "–" + Math.round(z[1]*100) + "%";
      html +=
        '<div class="zone z'+(i+1)+'">' +
          '<div class="zname">'+z[2]+'</div>' +
          '<div class="zdesc"><div class="t">'+z[3]+'</div><div class="p">'+pctText+' HR'+(method==="karvonen"?"R（储备）":"max")+'</div></div>' +
          '<div class="zbpm">'+lo+'–'+hi+'<small>次 / 分</small></div>' +
        '</div>';
    });
    $('zones').innerHTML = html;
    $('zones').classList.add('show');
  });

  $('year').textContent = new Date().getFullYear();
})();
