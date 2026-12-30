/* 跑道笔记 · recovery.html 页面逻辑（独立文件）
   数据读写统一走本地存储；公共数据模块见 store.js */
/* ============================================================
   恢复自查 · 逻辑
   四道计分题（0-3 分）相加；另有一道疼痛专项单独判断，
   选了「明显，影响跑步」直接给红灯建议，不受总分影响。
   历史存 localStorage: track_notes_recovery_v1
   ============================================================ */
(function(){
  "use strict";

  var KEY = "track_notes_recovery_v1";
  var $ = function(id){ return document.getElementById(id); };

  var answers = { hr:null, sleep:null, sore:null, mood:null };
  var painLevel = null;

  /* ---------- 选项点击：单选，切换高亮 ---------- */
  document.querySelectorAll('.q').forEach(function(q){
    var key = q.getAttribute('data-key');
    q.querySelectorAll('.opt').forEach(function(btn){
      btn.addEventListener('click', function(){
        q.querySelectorAll('.opt').forEach(function(b){ b.classList.remove('on'); });
        btn.classList.add('on');
        answers[key] = parseInt(btn.getAttribute('data-v'), 10);
      });
    });
  });

  $("painOpts").addEventListener('click', function(e){
    var btn = e.target.closest('.opt');
    if(!btn) return;
    $("painOpts").querySelectorAll('.opt').forEach(function(b){ b.classList.remove('on'); });
    btn.classList.add('on');
    painLevel = parseInt(btn.getAttribute('data-v'), 10);
  });

  /* ---------- 工具 ---------- */
  function nowStr(){
    var d = new Date(), p = function(n){ return String(n).padStart(2,"0"); };
    return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+" "+p(d.getHours())+":"+p(d.getMinutes());
  }
  function load(){
    try{ var v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; }
    catch(e){ return []; }
  }
  function save(list){
    try{ localStorage.setItem(KEY, JSON.stringify(list.slice(0, 30))); }catch(e){}
  }

  /* ---------- 判定 ---------- */
  function judge(score, pain){
    // 疼痛专项优先：明显影响跑步 → 直接红灯
    if(pain === 2){
      return { level:"red", title:"今天先停跑",
        tips:[
          "固定一个点疼、而且影响跑步，这类多是胫骨、跟腱或关节的问题，硬练只会拖更久。",
          "暂停跑步 3～5 天，改成游泳、骑车或完全休息，别用「忍一忍」解决。",
          "如果按压就疼、肿胀、走路跛行，或者休息一周还不见好，去医院看运动医学/骨科。",
          "恢复后第一周先从轻松跑开始，跑量按原来的六成，别直接回到原计划。"
        ]};
    }
    if(score >= 6){
      return { level:"red", title:"今天休息更好",
        tips:[
          "四项加起来偏高了，说明疲劳堆着没消化掉，现在练强度课的收益很低。",
          "今天完全休息，或者只做 10 分钟散步 + 拉伸；睡够 8～9 小时。",
          "明天再看一次自查：分数降到 3 分以下，就从轻松跑 20 分钟重新开始。",
          "这两天别加跑量，也别空腹跑，吃够主食。"
        ]};
    }
    if(score >= 3){
      return { level:"yellow", title:"减量，只做轻松跑",
        tips:[
          "有疲劳信号，但还没到必须停的程度：把今天原计划的强度课换成轻松跑 20～30 分钟。",
          "配速控制在能完整说话的强度，跑完不喘、腿不发沉为准。",
          "间歇、节奏跑往后推一天，这周强度课总数不要超过 2 次。",
          "今晚提前半小时睡，明天再自查一次看趋势。"
        ]};
    }
    return { level:"green", title:"状态不错，按计划练",
      tips:[
        "四项都很低，身体恢复得不错，可以按课表正常训练。",
        "强度课之前仍然要热身 5～8 分钟到微微出汗，别一上来就冲。",
        "练完记得慢走 + 静态拉伸，把今天的感受记下来。",
        pain === 1 ? "那个「有一点」的疼留意一下：跑前多热身，跑后冰敷 10 分钟，明天还疼就减量。" : "保持睡眠和吃饭的节奏，进步主要发生在休息里。"
      ]};
  }

  /* ---------- 提交 ---------- */
  $("checkBtn").addEventListener('click', function(){
    var missing = [];
    if(answers.hr === null) missing.push("晨脉");
    if(answers.sleep === null) missing.push("睡眠");
    if(answers.sore === null) missing.push("酸痛");
    if(answers.mood === null) missing.push("精神状态");
    if(missing.length){
      alert("还有没选的：" + missing.join("、"));
      return;
    }
    if(painLevel === null) painLevel = 0;

    var score = answers.hr + answers.sleep + answers.sore + answers.mood;
    var res = judge(score, painLevel);

    var box = $("result");
    box.className = "result show " + res.level;
    $("rLevel").textContent = res.title;
    $("rScore").textContent = "疲劳分 " + score + " / 12　（晨脉 " + answers.hr + " · 睡眠 " + answers.sleep
      + " · 酸痛 " + answers.sore + " · 精神 " + answers.mood + "）";
    $("rTips").innerHTML = res.tips.map(function(t){ return "<li>" + t + "</li>"; }).join("");

    // 存历史
    var list = load();
    list.unshift({
      id: "v" + Date.now(),
      date: nowStr(),
      score: score,
      level: res.level,
      title: res.title,
      pain: painLevel
    });
    save(list);
    renderHist();

    box.scrollIntoView({behavior:"smooth", block:"center"});
  });

  /* ---------- 历史渲染 ---------- */
  function renderHist(){
    var list = load(), wrap = $("histList"), empty = $("histEmpty");
    if(!list.length){ wrap.innerHTML = ""; empty.style.display = ""; return; }
    empty.style.display = "none";
    wrap.innerHTML = list.slice(0, 10).map(function(h){
      return "<div class='hist-row'>"
        + "<span class='dot " + h.level + "'></span>"
        + "<span>" + h.title + "</span>"
        + "<span style='color:var(--muted);font-size:12.5px'>" + h.score + " 分</span>"
        + "<span class='t'>" + h.date.slice(5) + "</span>"
        + "</div>";
    }).join("");
  }

  renderHist();
  $("year").textContent = new Date().getFullYear();
})();
