/* 跑道笔记 · strength.html 页面逻辑（独立文件）
   数据读写统一走本地存储；公共数据模块见 store.js */
/* ============================================================
   力量与核心 · 数据与渲染
   三组动作：赛前激活 / 日常补强 / 伤后恢复
   每条：name 名称、dose 组次、what 练什么、how 要点、bad 常见错误
   ============================================================ */
(function(){
  "use strict";

  var $ = function(id){ return document.getElementById(id); };

  var GROUPS = {
    warm: {
      note: "跑前 6～8 分钟，按顺序做一遍，做到身体发热、关节活动开即可。目的不是练累，是唤醒。",
      moves: [
        { name:"高抬腿走", dose:"20 米 × 2 趟",
          what:"髋屈肌、小腿前侧，唤醒抬腿动作",
          how:"上身直立，膝盖抬到接近髋高，落地轻，往前走不要往后仰。",
          bad:"腰往后塌、抬腿很低只是快走。" },
        { name:"后踢腿跑", dose:"20 米 × 2 趟",
          what:"大腿后侧和臀部，打开步幅",
          how:"慢跑中把脚跟往臀部方向踢，节奏放松，别追求踢得多高。",
          bad:"上身前倾太多、膝盖猛折。" },
        { name:"弓步走", dose:"10 步 × 2 趟",
          what:"髋、臀、大腿，激活单腿支撑",
          how:"前脚跟先落地，后膝下沉到接近地面，躯干保持直立。",
          bad:"膝盖超过脚尖太多、身体左右晃。" },
        { name:"侧向弓步", dose:"每侧 8 次",
          what:"臀中肌，跑步时防止膝盖内扣",
          how:"往侧边跨一步，臀部向后坐，另一条腿保持伸直，脚尖朝前。",
          bad:"膝盖内扣、上身塌下去。" },
        { name:"臀桥", dose:"15 次 × 1 组",
          what:"臀部发力，跑步蹬地的主力",
          how:"仰卧屈膝，脚跟踩地，用臀部把髋顶起，顶点停 2 秒再落下。",
          bad:"用腰硬顶、脖子发力。" },
        { name:"踝关节绕环 + 提踵", dose:"每侧 10 圈 + 15 次",
          what:"脚踝灵活度和小腿弹性",
          how:"单脚站稳慢慢绕圈，再慢速提踵到最高点停 1 秒。",
          bad:"绕圈太快、提踵靠甩。" },
        { name:"小步跑 + 短加速", dose:"30 米 × 2 次",
          what:"步频和神经激活",
          how:"小步快频，脚掌轻落地，逐渐加速到八成，不要一次性冲满。",
          bad:"一上来就全速，容易拉伤。" }
      ]
    },
    base: {
      note: "每周 2 次，放在轻松跑之后或休息日。每个动作 2～3 组，组间休息 45～60 秒，动作稳比数量多重要。",
      moves: [
        { name:"自重深蹲", dose:"15 次 × 2～3 组",
          what:"大腿前侧、臀部，基础下肢力量",
          how:"双脚与肩同宽，臀部向后坐，膝盖朝脚尖方向，蹲到大腿接近平行。",
          bad:"膝盖内扣、脚跟离地、腰塌。" },
        { name:"单腿臀桥", dose:"每侧 12 次 × 2 组",
          what:"臀部单侧力量，纠正左右不平衡",
          how:"一条腿伸直抬起，另一条腿脚跟踩地顶髋，骨盆保持水平不歪。",
          bad:"骨盆一边高一边低、用腰代偿。" },
        { name:"保加利亚分腿蹲", dose:"每侧 10 次 × 2 组",
          what:"单腿力量与平衡，跑姿稳定",
          how:"后脚搭在台阶或长椅上，前腿下蹲，躯干略微前倾，重心压在前脚。",
          bad:"前膝内扣、后脚承担太多重量。" },
        { name:"平板支撑", dose:"30～45 秒 × 2～3 组",
          what:"腹部与躯干稳定，跑步不塌腰",
          how:"肘在肩正下方，臀部夹紧，从头到脚跟成一条直线，正常呼吸。",
          bad:"塌腰、撅臀、憋气。" },
        { name:"侧平板", dose:"每侧 20～30 秒 × 2 组",
          what:"侧腹与臀中肌，抵抗身体左右晃",
          how:"手肘在肩下，髋部顶高，身体一条直线，肩不要往前倒。",
          bad:"髋部下沉、身体前倾。" },
        { name:"死虫", dose:"每侧 8 次 × 2 组",
          what:"深层核心，保护腰椎",
          how:"仰卧，腰贴地，对侧手脚慢慢伸出再收回，全程腰不离地。",
          bad:"腰拱起来、动作太快。" },
        { name:"提踵（可单脚）", dose:"20 次 × 3 组",
          what:"小腿与跟腱，落地缓冲",
          how:"前脚掌踩在台阶边缘，慢慢下放到最低，再慢速提到最高，停 1 秒。",
          bad:"靠弹跳完成、幅度很小。" },
        { name:"单腿站立平衡", dose:"每侧 30 秒",
          what:"脚踝稳定性，减少崴脚",
          how:"单脚站，另一条腿抬起，眼睛看向前方一个点，站不住可以扶墙。",
          bad:"脚趾死死抓地、身体大幅摇晃。" }
      ]
    },
    rehab: {
      note: "适合膝盖、臀部、脚踝不舒服时做，动作慢、幅度小、不引起疼痛为准。疼痛明显或持续一周不好，请就医。",
      moves: [
        { name:"靠墙静蹲", dose:"30～45 秒 × 2～3 组",
          what:"大腿前侧，膝盖不适期最友好的力量动作",
          how:"背贴墙，膝盖弯到不疼的角度（约 30～60 度），小腿垂直地面。",
          bad:"蹲得太深引起疼、膝盖内扣。" },
        { name:"臀中肌蚌式", dose:"每侧 15 次 × 2 组",
          what:"臀部外侧，改善膝盖内扣",
          how:"侧卧屈膝，脚跟并拢，上侧膝盖慢慢打开再合上，骨盆不后倒。",
          bad:"用腰转体代替臀部发力。" },
        { name:"直腿抬高", dose:"每侧 12 次 × 2 组",
          what:"大腿前侧，膝盖疼时避免屈膝负重",
          how:"仰卧，一条腿伸直，脚尖勾起，慢慢抬到 30 度再缓慢放下。",
          bad:"抬太快、膝盖弯曲借力。" },
        { name:"小腿拉伸 + 滚压", dose:"每侧 30 秒 × 2 次",
          what:"小腿、跟腱紧张",
          how:"面对墙，前脚掌踩墙，脚跟落地，身体慢慢前移；或用球在脚底缓慢滚动。",
          bad:"弹震式拉伸、直接压痛点。" },
        { name:"单腿臀桥（小幅度）", dose:"每侧 10 次 × 2 组",
          what:"臀部激活，减少膝盖压力",
          how:"幅度减半，只顶到臀部有收紧感，不追求高度。",
          bad:"为了顶高而用腰发力。" },
        { name:"脚踝弹力带外翻（可用毛巾替代）", dose:"每侧 15 次 × 2 组",
          what:"脚踝外侧，预防崴脚复发",
          how:"坐姿，脚掌套住毛巾一端，脚向外侧缓慢转动，再慢慢回正。",
          bad:"速度太快、幅度过大引起疼。" }
      ]
    }
  };

  var current = "warm";

  /* ---------- 渲染某一组 ---------- */
  function render(key){
    current = key;
    var g = GROUPS[key];
    $("tabNote").textContent = g.note;

    $("moveList").innerHTML = g.moves.map(function(m, i){
      var no = String(i+1).padStart(2, "0");
      return "<div class='move'>"
        + "<div class='move-head'>"
          + "<span class='move-no'>" + no + "</span>"
          + "<span class='move-name'>" + m.name + "</span>"
          + "<span class='move-dose'>" + m.dose + "</span>"
          + "<span class='move-arrow'>▾</span>"
        + "</div>"
        + "<div class='move-body'>"
          + "<h5>练什么</h5><p>" + m.what + "</p>"
          + "<h5>要点</h5><p>" + m.how + "</p>"
          + "<h5>常见错误</h5><p class='warn'>" + m.bad + "</p>"
        + "</div>"
        + "</div>";
    }).join("");
  }

  /* ---------- tab 切换 ---------- */
  document.querySelectorAll('.tab').forEach(function(tab){
    tab.addEventListener('click', function(){
      document.querySelectorAll('.tab').forEach(function(t){ t.classList.remove('active'); });
      tab.classList.add('active');
      render(tab.getAttribute('data-tab'));
    });
  });

  /* ---------- 点击展开 / 收起动作详情（事件委托） ---------- */
  $("moveList").addEventListener('click', function(e){
    var head = e.target.closest('.move-head');
    if(!head) return;
    head.parentElement.classList.toggle('open');
  });

  render("warm");
  $("year").textContent = new Date().getFullYear();
})();
