/* 跑道笔记 · records.html 页面逻辑（独立文件）
   数据读写统一走本地存储；公共数据模块见 store.js */
/* ============================================================
   成绩记录本 · 逻辑（原生 JS）
   数据放在 localStorage，键名与 store.js 备份模块保持一致：
   track_notes_records_v1
   一条记录：{ id, event, seconds, date, type, note, created_at }
   ============================================================ */
(function(){
  "use strict";

  var KEY = "track_notes_records_v1";
  var $ = function(id){ return document.getElementById(id); };

  /* 项目参数：dist 用于算配速；useHour=true 表示成绩按“时:分”输入（半马/全马） */
  var EVENTS = {
    "800":  { name:"800 米",   dist:0.8,     useHour:false, lo:100,  hi:400 },
    "1000": { name:"1000 米",  dist:1.0,     useHour:false, lo:130,  hi:520 },
    "1500": { name:"1500 米",  dist:1.5,     useHour:false, lo:220,  hi:760 },
    "2000": { name:"2000 米",  dist:2.0,     useHour:false, lo:310,  hi:1020 },
    "3000": { name:"3000 米",  dist:3.0,     useHour:false, lo:480,  hi:1560 },
    "5000": { name:"5000 米",  dist:5.0,     useHour:false, lo:880,  hi:2600 },
    "10000":{ name:"10000 米", dist:10.0,    useHour:false, lo:1780, hi:5400 },
    "21098":{ name:"半程马拉松", dist:21.0975, useHour:true,  lo:3600, hi:12600 },
    "42195":{ name:"全程马拉松", dist:42.195,  useHour:true,  lo:7200, hi:23400 }
  };
  var TYPE_TEXT = { test:"测试 / 体测", race:"正式比赛", train:"日常训练" };

  /* ---------- 读写本地数据 ---------- */
  function load(){
    try{
      var v = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(v) ? v : [];
    }catch(e){ return []; }
  }
  function save(list){
    try{ localStorage.setItem(KEY, JSON.stringify(list)); return true; }
    catch(e){ return false; }
  }
  function esc(s){
    return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
      return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c];
    });
  }

  /* ---------- 成绩解析 ----------
     规则与「训练计划生成器」完全一致，避免两处填法不一样：
     短距离：340→3:40、205→2:05、2500→25:00；也支持 3:40 / 3分40
     长距离：320→3:20:00、430→4:30:00；5 位 32045→3:20:45            */
  function parseTime(v, useHour){
    v = String(v).trim();
    if(!v) return null;
    var hms = v.match(/^(\d+)\s*[:：]\s*(\d{1,2})\s*[:：]\s*(\d{1,2})$/);
    if(hms) return parseInt(hms[1],10)*3600 + parseInt(hms[2],10)*60 + parseInt(hms[3],10);
    var two = v.match(/^(\d+)\s*[:：]\s*(\d{1,2})$/);
    if(two) return useHour
      ? parseInt(two[1],10)*3600 + parseInt(two[2],10)*60
      : parseInt(two[1],10)*60 + parseInt(two[2],10);
    var cn = v.match(/^(\d+)\s*分\s*(\d{1,2})\s*秒?$/);
    if(cn) return parseInt(cn[1],10)*60 + parseInt(cn[2],10);
    if(useHour){
      var hcn = v.match(/^(\d+)\s*时\s*(\d{1,2})?\s*分?$/);
      if(hcn) return parseInt(hcn[1],10)*3600 + (hcn[2] ? parseInt(hcn[2],10)*60 : 0);
    }
    if(/^\d+$/.test(v)){
      if(useHour){
        if(v.length >= 5){                       // 5 位及以上右对齐成 时:分:秒
          var ss = parseInt(v.slice(-2),10);
          var mm5 = parseInt(v.slice(-4,-2),10);
          var hh5 = parseInt(v.slice(0,-4),10) || 0;
          if(mm5 > 59 || ss > 59) return null;
          return hh5*3600 + mm5*60 + ss;
        }
        var mm = parseInt(v.slice(-2),10) || 0;   // 3~4 位按时:分
        var hh = v.length > 2 ? (parseInt(v.slice(0,-2),10) || 0) : 0;
        if(mm > 59) return null;
        return hh*3600 + mm*60;
      }
      var low = parseInt(v.slice(-2),10) || 0;    // 末两位为秒，其余为分
      var high = v.length > 2 ? (parseInt(v.slice(0,-2),10) || 0) : 0;
      return high*60 + low;
    }
    return null;
  }

  /* ---------- 格式化 ---------- */
  function fmtTime(sec, forceHour){
    sec = Math.round(sec);
    var h = Math.floor(sec/3600), m = Math.floor(sec%3600/60), s = sec%60;
    if(h > 0 || forceHour) return h + ":" + String(m).padStart(2,"0") + ":" + String(s).padStart(2,"0");
    return m + ":" + String(s).padStart(2,"0");
  }
  function fmtPace(secPerKm){
    secPerKm = Math.round(secPerKm);
    var m = Math.floor(secPerKm/60), s = secPerKm%60;
    return m + "'" + String(s).padStart(2,"0") + "\"";
  }
  function todayStr(){
    var d = new Date(), p = function(n){ return String(n).padStart(2,"0"); };
    return d.getFullYear() + "-" + p(d.getMonth()+1) + "-" + p(d.getDate());
  }
  function nowStr(){
    var d = new Date(), p = function(n){ return String(n).padStart(2,"0"); };
    return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+" "+p(d.getHours())+":"+p(d.getMinutes());
  }

  /* ---------- 渲染：PB 概览 ---------- */
  function renderPB(list){
    var grid = $("pbGrid"), empty = $("pbEmpty");
    // 每个项目取最快一次
    var bests = {};
    list.forEach(function(r){
      if(!bests[r.event] || r.seconds < bests[r.event].seconds) bests[r.event] = r;
    });
    var keys = Object.keys(bests).sort(function(a,b){
      return (EVENTS[a] ? EVENTS[a].dist : 0) - (EVENTS[b] ? EVENTS[b].dist : 0);
    });
    if(!keys.length){
      grid.innerHTML = ""; empty.style.display = ""; return;
    }
    empty.style.display = "none";
    grid.innerHTML = keys.map(function(k){
      var r = bests[k], E = EVENTS[k];
      var paceTxt = E ? fmtPace(r.seconds / E.dist) + "/km" : "";
      return "<div class='pb-box'>"
        + "<div class='name'>" + (E ? E.name : k) + "</div>"
        + "<div class='val'>" + fmtTime(r.seconds, E && E.useHour) + "</div>"
        + "<div class='pace'>" + paceTxt + "</div>"
        + "</div>";
    }).join("");
  }

  /* ---------- 渲染：趋势折线（内联 SVG） ---------- */
  function drawChart(){
    var ev = $("chartEvent").value;
    var E = EVENTS[ev];
    var all = load().filter(function(r){ return r.event === ev; });
    var svg = $("chart"), emptyTip = $("chartEmpty"), stat = $("chartStat");

    if(all.length < 2){
      svg.style.display = "none";
      emptyTip.style.display = "";
      emptyTip.textContent = all.length === 1
        ? "只有 1 条记录，再记一次就能看到趋势曲线。"
        : "这个项目还没有记录。";
      stat.textContent = "";
      return;
    }
    svg.style.display = ""; emptyTip.style.display = "none";

    // 按日期升序；同一天按记录创建时间
    var pts = all.slice().sort(function(a,b){
      if(a.date === b.date) return (a.created_at||"") < (b.created_at||"") ? -1 : 1;
      return a.date < b.date ? -1 : 1;
    });

    // 画布宽度跟随容器：viewBox 宽度 = 实际像素宽度，SVG 内的字号就不会被整体缩放
    var W = Math.max(300, Math.floor($("chartWrap").clientWidth) || 640);
    var H = W < 520 ? 230 : 280;
    var padL = W < 520 ? 44 : 54, padR = 18, padT = 26, padB = 46;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var plotW = W - padL - padR, plotH = H - padT - padB;

    var min = Math.min.apply(null, pts.map(function(p){ return p.seconds; }));
    var max = Math.max.apply(null, pts.map(function(p){ return p.seconds; }));
    if(max - min < 1){ max = min + 1; }                 // 全部同成绩时给一点高度
    var spanTop = (max - min) * 0.18 + 2;              // 上下留白，避免点贴边
    var yTop = min - spanTop, yBot = max + spanTop;

    // 秒 → y：成绩越小（越快）越靠上
    function yOf(sec){ return padT + (sec - yTop) / (yBot - yTop) * plotH; }
    // 索引 → x：均匀分布，日期标在下方
    function xOf(i){ return pts.length === 1 ? padL + plotW/2 : padL + i / (pts.length - 1) * plotW; }

    var grid = "", label = "";
    // 三条横向网格线（快 / 中 / 慢）
    [0, 0.5, 1].forEach(function(t){
      var sec = yTop + (yBot - yTop) * t;
      var y = yOf(sec);
      grid += "<line x1='" + padL + "' y1='" + y.toFixed(1) + "' x2='" + (W-padR) + "' y2='" + y.toFixed(1) + "' stroke='#e6effc' stroke-width='1'/>";
      label += "<text x='" + (padL-8) + "' y='" + (y+4).toFixed(1) + "' text-anchor='end' font-size='12' fill='#5a6b85'>"
             + fmtTime(sec, E.useHour) + "</text>";
    });

    // 折线路径
    var d = pts.map(function(p,i){
      return (i ? "L" : "M") + xOf(i).toFixed(1) + " " + yOf(p.seconds).toFixed(1);
    }).join(" ");
    // 渐变填充（面积）
    var area = "M" + xOf(0).toFixed(1) + " " + (padT+plotH) + " "
      + pts.map(function(p,i){ return "L" + xOf(i).toFixed(1) + " " + yOf(p.seconds).toFixed(1); }).join(" ")
      + " L" + xOf(pts.length-1).toFixed(1) + " " + (padT+plotH);

    // 数据点：PB 点用绿色高亮
    var dots = "", xlabels = "", maxLabels = 6;
    var step = Math.ceil(pts.length / maxLabels);
    pts.forEach(function(p,i){
      var cx = xOf(i), cy = yOf(p.seconds);
      var isPB = p.seconds === min;
      dots += "<circle cx='" + cx.toFixed(1) + "' cy='" + cy.toFixed(1) + "' r='" + (isPB?5.5:4) + "'"
            + " fill='" + (isPB?"#16a34a":"#1668dc") + "' stroke='#fff' stroke-width='2'/>";
      // 只标首尾和 PB 的数值，避免挤在一起
      if(isPB || i === pts.length-1){
        dots += "<text x='" + cx.toFixed(1) + "' y='" + (cy-11).toFixed(1) + "' text-anchor='middle'"
              + " font-size='11.5' font-weight='700' fill='" + (isPB?"#16a34a":"#1668dc") + "'>"
              + fmtTime(p.seconds, E.useHour) + "</text>";
      }
      if(i % step === 0 || i === pts.length-1){
        var mmdd = String(p.date||"").slice(5).replace("-","/");
        xlabels += "<text x='" + cx.toFixed(1) + "' y='" + (H-padB+20) + "' text-anchor='middle'"
                 + " font-size='11' fill='#5a6b85'>" + mmdd + "</text>";
      }
    });

    svg.innerHTML = ""
      + "<rect x='0' y='0' width='" + W + "' height='" + H + "' fill='none'/>"
      + grid
      + "<path d='" + area + "' fill='rgba(61,139,253,.10)'/>"
      + "<path d='" + d + "' fill='none' stroke='#1668dc' stroke-width='2.4' stroke-linejoin='round' stroke-linecap='round'/>"
      + dots + label + xlabels
      + "<line x1='" + padL + "' y1='" + (padT+plotH) + "' x2='" + (W-padR) + "' y2='" + (padT+plotH) + "' stroke='#c9dcf7' stroke-width='1'/>";

    // 趋势统计：最快、最慢、提升
    var first = pts[0].seconds, last = pts[pts.length-1].seconds;
    var diff = first - last;                       // 正数=变快
    var dir = diff > 0 ? "快了 " : (diff < 0 ? "慢了 " : "持平 ");
    stat.innerHTML = "最快 <b>" + fmtTime(min, E.useHour) + "</b> · 共 " + pts.length + " 条 · 从第一条到现在"
      + (diff === 0 ? "成绩持平" : dir + "<b>" + fmtTime(Math.abs(diff)) + "</b>");
  }

  /* ---------- 渲染：全部记录列表（支持关键词搜索 + 项目筛选） ---------- */
  function renderList(){
    var all = load().slice().sort(function(a,b){
      if(a.date === b.date) return (b.created_at||"") < (a.created_at||"") ? -1 : 1;
      return a.date < b.date ? 1 : -1;             // 新的在前
    });
    var kw = ($("recSearch").value || "").trim().toLowerCase();
    var evFilter = $("recFilter").value;
    var wrap = $("recList"), empty = $("listEmpty"), count = $("listCount");

    var list = all.filter(function(r){
      if(evFilter && r.event !== evFilter) return false;
      if(!kw) return true;
      var E0 = EVENTS[r.event] || { name:r.event, dist:1, useHour:false };
      var hay = [E0.name, r.note || "", r.date || "", fmtTime(r.seconds, E0.useHour)].join(" ").toLowerCase();
      return hay.indexOf(kw) > -1;
    });

    count.textContent = all.length
      ? ("共 " + all.length + " 条记录" + ((kw || evFilter) ? "，当前显示 " + list.length + " 条" : ""))
      : "";

    if(!list.length){
      wrap.innerHTML = "";
      empty.style.display = "";
      empty.textContent = all.length
        ? "没有匹配的记录，换个关键词，或把筛选切回「全部项目」试试。"
        : "暂无记录";
      return;
    }
    empty.style.display = "none";

    var bests = {};
    all.forEach(function(r){
      if(!bests[r.event] || r.seconds < bests[r.event].seconds) bests[r.event] = r;
    });

    wrap.innerHTML = list.map(function(r){
      var E = EVENTS[r.event] || { name:r.event, dist:1, useHour:false };
      var isPB = bests[r.event] && bests[r.event].id === r.id;
      var tagCls = r.type === "race" ? "tag race" : (r.type === "train" ? "tag train" : "tag");
      var sub = [];
      if(E.dist && E.dist !== 1) sub.push(fmtPace(r.seconds / E.dist) + "/km");
      sub.push((r.note || "").trim() ? esc(r.note) : "");
      return "<div class='rec-row'>"
        + "<div class='rec-main'>"
          + "<div class='rec-top'>"
            + "<span class='ev'>" + E.name + "</span>"
            + "<span class='rs'>" + fmtTime(r.seconds, E.useHour) + "</span>"
            + "<span class='" + tagCls + "'>" + (TYPE_TEXT[r.type] || "训练") + "</span>"
            + (isPB ? "<span class='tag pb'>PB</span>" : "")
          + "</div>"
          + "<div class='rec-sub'>" + r.date + (sub[0] ? " · " + sub[0] : "") + (sub[1] ? " · " + sub[1] : "") + "</div>"
        + "</div>"
        + "<button class='del-btn' data-id='" + r.id + "' aria-label='删除这条记录'>×</button>"
        + "</div>";
    }).join("");
  }

  /* ---------- 全部刷新 ---------- */
  function renderAll(){
    var list = load();
    renderPB(list);
    drawChart();
    renderList();
  }

  /* ---------- 表单提交 ---------- */
  function updateHint(){
    var E = EVENTS[$("event").value];
    $("result").placeholder = E.useHour ? "如 320 或 3:20" : "如 340 或 3:40";
    $("resultHint").textContent = E.useHour
      ? "半马 / 全马按「时:分」输入：填 320 就是 3 小时 20 分；带秒可填 32045（3:20:45）或 3:20:45"
      : "填 340 就是 3 分 40 秒；也支持 3:40、3分40、205（2:05）";
  }

  $("saveBtn").addEventListener("click", function(){
    var ev = $("event").value;
    var E = EVENTS[ev];
    var sec = parseTime($("result").value, E.useHour);
    var err = $("errMsg");
    err.textContent = "";

    if(sec === null){
      err.textContent = E.useHour
        ? "成绩看不懂：半马/全马填 320（3:20:00），或 3:20、3:20:45。"
        : "成绩看不懂：填 340 就是 3:40，也支持 3:40、3分40。";
      return;
    }
    if(sec <= 0){ err.textContent = "成绩要大于 0"; return; }
    if(sec < E.lo || sec > E.hi){
      err.textContent = E.name + " 的成绩看起来不太合理，请检查是不是多填或少填了一位。";
      return;
    }

    var dateVal = $("date").value || todayStr();
    var list = load();
    var dup = list.some(function(r){
      return r.event === ev && r.seconds === sec && r.date === dateVal && r.type === $("type").value;
    });
    if(dup && !confirm("已经记过一条相同的成绩（" + E.name + " " + fmtTime(sec, E.useHour) + "），还要再记一条吗？")) return;

    list.push({
      id: "r" + Date.now() + Math.floor(Math.random()*1000),
      event: ev,
      seconds: sec,
      date: dateVal,
      type: $("type").value,
      note: ($("note").value || "").trim(),
      created_at: nowStr()
    });
    if(!save(list)){
      err.style.color = "var(--red)";
      err.textContent = "保存失败：本地存储空间不足或被浏览器禁用。请先到「我的」页面导出备份，再清理部分旧记录。";
      return;
    }

    // 保存后把趋势图切到刚记录的项目，避免“记了 1000 米、图还停在 800 米”的错位
    $("chartEvent").value = ev;

    // 保存后清空成绩与备注，日期保留方便连续补录
    $("result").value = "";
    $("note").value = "";
    err.style.color = "var(--green)";
    err.textContent = "已保存： " + E.name + " " + fmtTime(sec, E.useHour);
    setTimeout(function(){ err.style.color = ""; err.textContent = ""; }, 2200);

    renderAll();
  });

  /* 回车直接保存 */
  $("result").addEventListener("keydown", function(e){
    if(e.key === "Enter"){ e.preventDefault(); $("saveBtn").click(); }
  });

  /* ---------- 删除记录（事件委托） ---------- */
  $("recList").addEventListener("click", function(e){
    var btn = e.target.closest(".del-btn");
    if(!btn) return;
    var id = btn.getAttribute("data-id");
    if(!confirm("确定删除这条成绩记录吗？删除后无法恢复。")) return;
    if(!save(load().filter(function(r){ return r.id !== id; }))){ alert("删除失败：浏览器本地存储不可用"); return; }
    renderAll();
  });

  /* ---------- 切换趋势图项目 / 搜索筛选 ---------- */
  $("chartEvent").addEventListener("change", drawChart);
  $("event").addEventListener("change", updateHint);
  $("recSearch").addEventListener("input", renderList);
  $("recFilter").addEventListener("change", renderList);

  /* 窗口尺寸变化（如手机横竖屏切换）时重绘图表，避免文字被拉伸 */
  var resizeTimer = null;
  window.addEventListener("resize", function(){
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(drawChart, 220);
  });

  /* ---------- 初始化 ---------- */
  $("date").value = todayStr();
  updateHint();
  renderAll();
  // 默认把趋势图切到已有记录的项目，避免一进来就是空图
  (function(){
    var list = load();
    if(list.length){
      var has = {};
      list.forEach(function(r){ has[r.event] = true; });
      if(has[$("event").value]) $("chartEvent").value = $("event").value;
    }
    drawChart();
  })();

  $("year").textContent = new Date().getFullYear();
})();
