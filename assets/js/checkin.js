/* 跑道笔记 · checkin.html 页面逻辑（独立文件）
   数据读写统一走本地存储；公共数据模块见 store.js */
/* ============================================================
   跑步打卡页 · 前端逻辑（原生 JS，本地存储；可在“我的数据”里备份换机）
   数据保存在浏览器 localStorage，字段与后端 API 保持一致，
   以后接入 FastAPI 后端时只需把 loadRecords / addRecord 换成
   fetch 请求，渲染层不用改。
   ============================================================ */
(function(){
  "use strict";

  // localStorage 键名；字段：id/distance_km/duration_seconds/run_date/note/created_at/pace
  var STORAGE_KEY = "track_notes_checkins_v1";

  /* ---------- DOM 引用 ---------- */
  var form       = document.getElementById('checkinForm');
  var runDateEl  = document.getElementById('runDate');
  var distanceEl = document.getElementById('distance');
  var minutesEl  = document.getElementById('minutes');
  var secondsEl  = document.getElementById('seconds');
  var noteEl     = document.getElementById('note');
  var submitBtn  = document.getElementById('submitBtn');
  var formMsg    = document.getElementById('formMsg');
  var recordList = document.getElementById('recordList');
  var searchEl   = document.getElementById('searchInput');
  var toast      = document.getElementById('toast');

  /* ---------- 工具函数 ---------- */

  // 秒数 -> "X分XX秒" / "X时XX分"
  function formatDuration(totalSec){
    totalSec = Math.round(totalSec);
    var h = Math.floor(totalSec / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    var s = totalSec % 60;
    if(h > 0) return h + "时" + String(m).padStart(2,'0') + "分";
    return m + "分" + String(s).padStart(2,'0') + "秒";
  }

  // 配速（秒/公里）-> "M'SS\"/km"
  function formatPace(secPerKm){
    secPerKm = Math.round(secPerKm);
    var m = Math.floor(secPerKm / 60);
    var s = secPerKm % 60;
    return m + "'" + String(s).padStart(2,'0') + '"/km';
  }

  // 简单 HTML 转义，防止备注里的特殊字符破坏页面
  function escapeHtml(str){
    return String(str == null ? "" : str)
      .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
      .replace(/"/g,"&quot;").replace(/'/g,"&#39;");
  }

  function showToast(msg){
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function(){ toast.classList.remove('show'); }, 2200);
  }

  function setFormMsg(text, type){
    formMsg.textContent = text || "";
    formMsg.className = "form-msg" + (type ? " " + type : "");
  }

  /* ---------- 本地存储数据层（localStorage） ---------- */

  // 读取全部记录；浏览器不支持或数据损坏时安全降级为空数组
  function getAll(){
    try{
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    }catch(e){ return []; }
  }
  function saveAll(items){
    try{
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }catch(e){
      var isQuota = !!(e && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22 || e.code === 1014));
      var err = new Error(isQuota ? "本地存储空间不足" : "浏览器本地存储不可用");
      err.isQuota = isQuota;
      throw err;
    }
  }

  // 新增一条记录，返回带 id / 时间 / 配速的完整对象
  function addRecord(payload){
    var items = getAll();
    var nextId = items.reduce(function(m, it){ return Math.max(m, it.id || 0); }, 0) + 1;
    var d = new Date();
    var pad = function(n){ return String(n).padStart(2,'0'); };
    var item = {
      id: nextId,
      distance_km: payload.distance_km,
      duration_seconds: payload.duration_seconds,
      run_date: payload.run_date,
      note: payload.note,
      created_at: d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())
        +" "+pad(d.getHours())+":"+pad(d.getMinutes())+":"+pad(d.getSeconds()),
      pace_seconds_per_km: Math.round(payload.duration_seconds / payload.distance_km * 10) / 10
    };
    items.push(item);
    saveAll(items);
    return item;
  }

  /* ---------- 读取并渲染全部记录（按日期倒序，支持备注/日期搜索） ---------- */
  function loadRecords(){
    var all = getAll().slice().sort(function(a, b){
      if(a.run_date === b.run_date) return (b.id || 0) - (a.id || 0);
      return a.run_date < b.run_date ? 1 : -1;
    });
    renderStats(all);
    var kw = (searchEl.value || "").trim().toLowerCase();
    var items = !kw ? all : all.filter(function(it){
      return ((it.run_date || "") + " " + (it.note || "")).toLowerCase().indexOf(kw) > -1;
    });
    renderRecords(items, kw, all.length);
  }

  // 顶部三项汇总
  function renderStats(items){
    var totalKm = 0, totalSec = 0;
    items.forEach(function(it){
      totalKm += it.distance_km;
      totalSec += it.duration_seconds;
    });
    document.getElementById('statCount').innerHTML    = items.length + '<small> 次</small>';
    document.getElementById('statDistance').innerHTML = totalKm.toFixed(2) + '<small> km</small>';
    document.getElementById('statDuration').innerHTML = Math.round(totalSec / 60) + '<small> 分</small>';
  }

  // 记录列表
  function renderRecords(items, kw, total){
    if(!items.length){
      recordList.innerHTML = total
        ? '<div class="empty">没有匹配的打卡记录，换个关键词试试。</div>'
        : '<div class="empty">还没有打卡记录，去完成今天的第一跑吧。</div>';
      return;
    }
    var html = items.map(function(it){
      return ''
        + '<div class="record">'
        +   '<div class="cell date-cell"><span class="k">日期</span><span class="date">' + escapeHtml(it.run_date) + '</span></div>'
        +   '<div class="cell"><span class="k">距离</span><span class="val">' + Number(it.distance_km).toFixed(2) + ' km</span></div>'
        +   '<div class="cell"><span class="k">用时</span><span class="val">' + formatDuration(it.duration_seconds) + '</span></div>'
        +   '<div class="cell"><span class="k">配速</span><span class="val">' + formatPace(it.pace_seconds_per_km) + '</span></div>'
        +   '<div class="cell note-cell"><span class="k">备注</span><span class="note">' + (it.note ? escapeHtml(it.note) : '—') + '</span></div>'
        + '</div>';
    }).join("");
    recordList.innerHTML = html;
  }

  /* ---------- 提交打卡 ---------- */
  form.addEventListener('submit', function(e){
    e.preventDefault();
    setFormMsg("");

    // 前端先做一轮校验
    var distance = parseFloat(distanceEl.value);
    var minutes  = parseInt(minutesEl.value, 10) || 0;
    var seconds  = parseInt(secondsEl.value, 10) || 0;
    var durationSec = minutes * 60 + seconds;

    if(!(distance > 0)){ setFormMsg("请填写正确的距离", "err"); return; }
    if(durationSec <= 0){ setFormMsg("用时不能为 0", "err"); return; }
    if(seconds > 59){ setFormMsg("秒数应在 0–59 之间", "err"); return; }
    if(!runDateEl.value){ setFormMsg("请选择日期", "err"); return; }

    var payload = {
      distance_km: Math.round(distance * 100) / 100,
      duration_seconds: durationSec,
      run_date: runDateEl.value,
      note: noteEl.value.trim()
    };

    // 写入本地存储
    try{
      addRecord(payload);
    }catch(err){
      setFormMsg(err && err.isQuota
        ? "保存失败：本地存储空间不足，请先到「我的」页面导出备份，再清理旧记录"
        : "保存失败：浏览器本地存储不可用（无痕 / 隐私模式可能受限）", "err");
      return;
    }

    // 成功：清空用时和备注、刷新列表
    distanceEl.value = "";
    minutesEl.value = "";
    secondsEl.value = "";
    noteEl.value = "";
    setFormMsg("");
    loadRecords();

    // 提示（数据已保存在本机，可在“我的数据”导出备份）
    showToast("打卡成功，继续加油！");
  });

  /* ---------- 清空本机记录（二次确认） ---------- */
  document.getElementById('clearBtn').addEventListener('click', function(){
    if(getAll().length === 0){ showToast("当前没有记录"); return; }
    if(confirm("确定清空本机的全部打卡记录吗？此操作不可恢复。")){
      saveAll([]);
      loadRecords();
      showToast("已清空本机记录");
    }
  });

  /* ---------- 初始化 ---------- */
  // 本地存储版无需后端，任何环境打开都可用
  // 日期默认今天（本地时区 YYYY-MM-DD）
  (function setToday(){
    var d = new Date();
    runDateEl.value = d.getFullYear() + "-"
      + String(d.getMonth()+1).padStart(2,'0') + "-"
      + String(d.getDate()).padStart(2,'0');
  })();

  searchEl.addEventListener('input', loadRecords);
  document.getElementById('year').textContent = new Date().getFullYear();
  loadRecords();
})();
