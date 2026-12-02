// 漫威大世界 · 手机面板 v0.2.44（桌面＋App 形态）
// 一期三应用扩展为九应用：📋人物 🌍世界 ⚔️战斗 📈加点 🎒背包 📇联系人 📅事件 📜日志 ⚙️设置
// 架构不变＝第二作用域：DOM 注入顶层文档（根带 mm-scope），动作全走引擎 data-mm-a 委托，本体零引擎逻辑复制。
// 数据面：__mmPhone桥（读玩家状态/四维池/渲染变量管理/本卡）。手机自有动作一律 data-ph-a 前缀。
(function () {
  'use strict';
  const TAG = '[漫威·手机]';
  const topDoc = (window.parent && window.parent.document) ? window.parent.document : document;
  const topWin = window.parent || window;
  // 幂等重建（v0.1.1）：旧 FAB/root/style 一律移除后再创建——文档对象可能被整体替换，early-return 会留尸体
  try {
    const 旧根 = topDoc.getElementById('mmPhoneRoot'); if (旧根) 旧根.remove();
    const 旧钮 = topDoc.getElementById('mmPhoneFab'); if (旧钮) 旧钮.remove();
    const 旧样 = topDoc.getElementById('mmPhoneStyle'); if (旧样) 旧样.remove();
  } catch (_) { }

  const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pip = v => { const n = Math.max(0, Math.min(5, Number(v) || 0)); return '▰'.repeat(n) + '▱'.repeat(5 - n); };

  // ---------- 样式 ----------
  const style = topDoc.createElement('style');
  style.id = 'mmPhoneStyle';
  style.textContent = [
    // v0.2.41：键盘焦点可见（面板自产控件与 App 瓦片）
    '#mmPhoneRoot [tabindex="0"]:focus-visible,#mmPhoneRoot [data-ph-app]:focus-visible{outline:2px solid #f8c830;outline-offset:2px}',
    // ================= 设计系统 v4「争锋」（Marvel Rivals HUD：深蓝黑底＋亮金强调＋斜切/切角＋重磅斜体） =================
    // —— FAB 启动钮（切角金边）——
    '#mmPhoneFab{position:fixed;right:14px;bottom:86px;z-index:9998;width:46px;height:46px;touch-action:none;cursor:grab;',
    'clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);',
    'background:linear-gradient(160deg,#141b2c,#070b14);color:#f8c830;font-size:19px;line-height:46px;text-align:center;',
    'cursor:pointer;user-select:none;box-shadow:inset 0 0 0 1px rgba(248,200,48,.45);transition:transform .15s ease,box-shadow .15s}',
    '#mmPhoneFab:hover{box-shadow:inset 0 0 0 1px rgba(248,200,48,.9),0 0 18px rgba(248,200,48,.18)}#mmPhoneFab:active{transform:scale(.94)}',
    // —— 机身（bezel）——
    '#mmPhoneRoot{position:fixed;right:16px;bottom:30px;z-index:9999;width:332px;max-width:calc(100vw - 20px);will-change:transform;',
    'height:min(684px,calc(100vh - 130px));display:none;flex-direction:column;padding:7px;',
    'background:#05070d;border-radius:38px;',
    'box-shadow:0 34px 90px rgba(0,0,0,.78),0 2px 12px rgba(0,0,0,.5),inset 0 0 0 1px rgba(140,170,220,.14);',
    'font-family:-apple-system,"SF Pro Text","SF Pro Display","PingFang SC","HarmonyOS Sans SC","MiSans","Microsoft YaHei UI","Segoe UI",system-ui,sans-serif;font-size:13px;line-height:1.65;color:#e8ecf4;',
    '-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}',
    '#mmPhoneRoot *{box-sizing:border-box}',
    '#mmPhoneRoot ::placeholder{color:#5a6373}',
    // —— 灵动岛 ——
    '#mmPhIsland{position:absolute;top:6px;left:50%;transform:translateX(-50%);width:80px;height:20px;border-radius:10px;background:#000;z-index:12;pointer-events:none}',
    '#mmPhIsland:after{content:"";position:absolute;right:6px;top:6px;width:8px;height:8px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#232c3e,#04050a 70%)}',
    // —— 状态栏（拖拽手柄）——
    '#mmPhoneHead{touch-action:none;display:flex;align-items:center;gap:8px;height:32px;flex:0 0 auto;padding:0 18px;cursor:move;user-select:none;position:relative;z-index:11}',
    '#mmPhoneHead .st{margin-left:auto;display:flex;align-items:center;gap:5px;color:#eef2f8}',
    '#mmPhoneHead .st svg{display:block}',
    '#mmPhoneHead .btp{font-size:10.5px;color:#eef2f8;font-variant-numeric:tabular-nums}',
    '#mmPhoneHead .ph-x{cursor:pointer;color:rgba(238,242,248,.45);padding:0 2px 0 8px;font-size:13px;transition:color .15s}#mmPhoneHead .ph-x:hover{color:#f8c830}',
    // —— 共享 App 导航栏（重磅斜体标题＋金色双 chevron）——
    '#mmPhAppbar{display:none;align-items:center;height:46px;flex:0 0 auto;padding:0 6px;position:relative;z-index:10}',
    '#mmPhAppbar .bk{cursor:pointer;color:#f8c830;font-size:22px;line-height:1;padding:7px 12px 7px 8px;user-select:none;transition:transform .15s,opacity .15s}',
    '#mmPhAppbar .bk:active{transform:translateX(-3px);opacity:.65}',
    '#mmPhAppbar .t{position:absolute;left:44px;right:44px;text-align:center;pointer-events:none;transform:skewX(-8deg);',
    'font-weight:800;letter-spacing:.1em;color:#f4f6fa;font-size:16px;text-shadow:0 2px 10px rgba(248,200,48,.16)}',
    '#mmPhAppbar .t:after{content:"▸▸";position:absolute;left:50%;transform:translateX(-50%) skewX(8deg);bottom:-6px;width:auto;color:#f8c830;font-size:8px;letter-spacing:2px;text-shadow:none}',
    // —— 屏幕（深蓝黑渐变＋金/红氛围光）——
    '#mmPhScreenWrap{flex:1;min-height:0;position:relative;border-radius:31px;overflow:hidden;',
    'background:radial-gradient(130% 80% at 18% -8%,#141c30 0%,#0a0f1c 48%,#05070f 100%),radial-gradient(50% 26% at 92% 104%,rgba(248,200,48,.05),transparent 70%),radial-gradient(44% 24% at 4% 108%,rgba(230,36,41,.06),transparent 70%)}',
    // v0.2.0 移动端锚定修正：ST 移动端给 <html> 挂 transform+perspective（键盘处理），transformed 根会成为
    // position:fixed 后代的包含块 → FAB/面板的 bottom 解析到视口外（真机实测 FAB top=-130 完全不可见）。
    // 该类环境下改挂 absolute：ST 移动端 body 为 position:fixed 全屏盒，absolute 子元素反而正确锚定视口。
    '#mmPhoneFab.mm-anchor-abs{position:absolute!important}',
    '#mmPhoneRoot.mm-anchor-abs{position:absolute!important}',
    '#mmPhoneScreen{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;padding-bottom:30px;scroll-behavior:smooth;scrollbar-width:thin;scrollbar-color:rgba(248,200,48,.25) transparent}',
    '#mmPhoneScreen::-webkit-scrollbar{width:3px}#mmPhoneScreen::-webkit-scrollbar-thumb{background:rgba(248,200,48,.28);border-radius:2px}',
    // —— 桌面图标网格（5 列，切角金框瓦片）——
    '#mmDesktop{display:grid;grid-template-columns:repeat(7,1fr);gap:14px 1px;padding:22px 6px 6px}',
    '#mmDesktop .app{cursor:pointer;user-select:none;text-align:center;transition:transform .18s cubic-bezier(.34,1.3,.5,1)}',
    '#mmDesktop .app:hover{transform:translateY(-2px)}',
    '#mmDesktop .app:active{transform:scale(.9)}',
    '#mmDesktop .app .ic{width:40px;height:40px;margin:0 auto;display:flex;align-items:center;justify-content:center;',
    'clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px);',
    'background:linear-gradient(160deg,#e62429 0%,#9c1216 100%);',
    'box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}',
    '#mmDesktop .app .ic svg{display:block}',
    '#mmDesktop .app .nm{font-size:9px;color:rgba(238,242,248,.92);letter-spacing:.04em;margin-top:5px;font-weight:600;white-space:nowrap}',
    '#mmDesktop .ic{position:relative}',
    '#mmDesktop .tbdg{position:absolute;top:-6px;right:-8px;min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:#e62429;color:#fff;font-size:9.5px;font-weight:800;display:flex;align-items:center;justify-content:center;font-variant-numeric:tabular-nums;z-index:2}',
    '#mmPhoneFab .fabdg{position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:#e62429;color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;z-index:2}',
    '#mmPhoneRoot .mm-inrow{display:flex;align-items:center;gap:10px;padding:10px 12px;margin:6px 0;background:linear-gradient(165deg,rgba(19,26,44,.65),rgba(8,12,22,.75));box-shadow:inset 0 0 0 1px rgba(248,200,48,.14);clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px);cursor:pointer}',
    '#mmPhoneRoot .mm-inrow:active{transform:scale(.985)}',
    '#mmPhoneRoot .mm-inrow .av{width:30px;height:30px;flex:0 0 auto;display:flex;align-items:center;justify-content:center;background:rgba(248,200,48,.12);color:#f8c830;font-weight:800;font-size:14px;clip-path:polygon(5px 0,100% 0,100% calc(100% - 5px),calc(100% - 5px) 100%,0 100%,0 5px)}',
    '#mmPhoneRoot .mm-inrow .pv{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:11.5px;color:#9aa3b5;text-align:left}',
    '#mmPhoneRoot .mm-inrow .pv b{color:#eef2f8;font-size:12.5px;margin-right:6px}',
    '#mmPhoneRoot .mm-inrow .dot{flex:0 0 auto;min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:#e62429;color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center}',
    '#mmPhoneRoot .mm-inrow .tm{flex:0 0 auto;font-size:10px;color:#6e7788;font-variant-numeric:tabular-nums}',
    '#mmPhoneRoot .mm-scrow{display:flex;align-items:center;gap:8px;padding:10px 12px;margin:6px 0;background:linear-gradient(165deg,rgba(19,26,44,.65),rgba(8,12,22,.75));box-shadow:inset 0 0 0 1px rgba(248,200,48,.14);clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px);flex-wrap:wrap}',
    '#mmPhoneRoot .mm-scrow .scmain{flex:1 1 100%;font-size:12.5px;color:#eef2f8;text-align:left;line-height:1.5}',
    '#mmPhoneRoot .mm-scrow .sd{font-size:11px;color:#f8c830;font-weight:700;font-variant-numeric:tabular-nums;margin-right:8px}',
    '#mmPhoneRoot .mm-scrow .who{font-size:10.5px;color:#9aa3b5}',
    '#mmPhoneRoot .mm-scrow .scbtns{margin-left:auto;display:flex;gap:6px}',
    '#mmPhoneRoot .mm-scrow.over{box-shadow:inset 0 0 0 1px rgba(230,36,41,.55)}',
    '#mmPhoneRoot .mm-scrow.over .sd{color:#ff8a8e}',
    '#mmPhoneRoot .mm-scrow.done{opacity:.5}',
    '#mmPhoneRoot .mm-med{max-width:80%;padding:10px 12px;margin:4px 0;background:linear-gradient(165deg,rgba(24,32,54,.9),rgba(10,14,26,.92));box-shadow:inset 0 0 0 1px rgba(248,200,48,.35);clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px)}',
    '#mmPhoneRoot .mm-med .mk{font-size:9.5px;color:#f8c830;letter-spacing:.14em;font-weight:800;margin-bottom:4px}',
    '#mmPhoneRoot .mm-med .md{font-size:12px;color:#eef2f8;line-height:1.5;text-align:left}',
    // —— 玻璃组件通用面（切角面板＋金发丝框）——
    '#mmPhGameClock{margin:7px 14px 0;padding:11px 16px 12px;border-radius:2px;background:linear-gradient(160deg,rgba(24,30,48,.92),rgba(10,14,26,.94));border:1px solid rgba(248,200,48,.30);display:flex;flex-direction:column;gap:7px;clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px);cursor:pointer;transition:transform .16s ease}',
    '#mmPhGameClock:active{transform:scale(.985)}',
    '#mmPhGameClock .ckrow{display:flex;align-items:center;justify-content:space-between}',
    '#mmPhGameClock .ckcap{font-size:9.5px;color:#f8c830;letter-spacing:.24em;font-weight:800;flex:0 0 auto}',
    '#mmPhGameClock .ckadj{flex:0 0 auto;font-size:10px;font-weight:800;letter-spacing:.12em;color:#0a0f1c;background:linear-gradient(160deg,#ffd75e,#f8c830);padding:4px 11px;clip-path:polygon(4px 0,100% 0,100% calc(100% - 4px),calc(100% - 4px) 100%,0 100%,0 4px)}',
    '#mmPhGameClock .cktime{display:flex;align-items:baseline;gap:10px;min-width:0}',
    '#mmPhGameClock b{color:#eef2f8;font-size:15px;font-weight:800;letter-spacing:.03em;font-variant-numeric:tabular-nums;white-space:nowrap;flex:0 0 auto}',
    '#mmPhGameClock .ckloc{font-size:10px;color:#9aa3b5;letter-spacing:.03em;line-height:1.4;min-width:0;flex:1 1 auto}',
    '#mmPhGameClock .ckloc:empty{display:none}',
    '#mmPhClockAdj{display:none;margin:5px 14px 0;gap:7px;flex-wrap:wrap}',
    '#mmPhClockAdj .ckbtn{min-height:0;padding:6px 15px;border-radius:999px;border:1px solid rgba(248,200,48,.45);color:#f8c830;font-size:11px;font-weight:700;background:rgba(248,200,48,.08);cursor:pointer}',
    '#mmPhClockAdj .ckbtn:hover{background:rgba(248,200,48,.18);color:#ffd75e}',
    '#mmPhClockAdj .ckbtn:active{transform:scale(.95)}',
    '#mmPhWorldWg,#mmPhWidget,#mmPhFightbar{margin:7px 14px 0;padding:12px 16px;border-radius:2px;',
    'clip-path:polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px);',
    'background:linear-gradient(165deg,rgba(19,26,44,.82),rgba(8,12,22,.86));backdrop-filter:blur(16px) saturate(1.2);-webkit-backdrop-filter:blur(16px) saturate(1.2);',
    'box-shadow:inset 0 0 0 1px rgba(248,200,48,.2),0 10px 28px rgba(0,0,0,.4);transition:transform .16s ease}',
    '#mmPhWorldWg:active,#mmPhWidget:active{transform:scale(.98)}',
    // —— 世界速览小组件 ——
    '#mmPhWorldWg .wgcap{font-size:9.5px;color:#f8c830;letter-spacing:.24em;margin-right:8px;font-weight:800}',
    '#mmPhWorldWg .wgline{margin-top:6px;font-size:11.5px;color:#9aa3b5;display:flex;align-items:center;gap:7px}',
    '#mmPhWorldWg .wgline b{color:#eef2f8;font-weight:700;font-variant-numeric:tabular-nums}',
    '#mmPhWorldWg .wt2{flex:1;height:4px;background:rgba(255,255,255,.08);overflow:hidden;clip-path:polygon(3px 0,100% 0,calc(100% - 3px) 100%,0 100%)}',
    '#mmPhWorldWg .wf2{display:block;height:100%;width:0;transition:width .5s cubic-bezier(.22,.61,.36,1)}',
    // —— 桌面底部战况条 ——
    '#mmPhFightbar{align-items:center;gap:10px}',
    '#mmPhFightbar .fbic{width:32px;height:32px;flex:0 0 auto;display:flex;align-items:center;justify-content:center;font-size:14px;background:rgba(230,36,41,.2);clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)}',
    '@keyframes mmHudPulse{0%,100%{filter:drop-shadow(0 0 0 rgba(230,36,41,0))}50%{filter:drop-shadow(0 0 8px rgba(230,36,41,.6))}}',
    '#mmPhFightbar.live .fbic{animation:mmHudPulse 2s ease-in-out infinite}',
    '#mmPhFightbar .fblb{font-size:11px;color:#f8c830;letter-spacing:.14em;white-space:nowrap;font-weight:800}',
    '#mmPhFightbar .fbt{font-size:12.5px;color:#eef2f8;font-weight:700;white-space:nowrap}',
    '#mmPhFightbar .fbd{flex:1;font-size:11.5px;color:#9aa3b5;white-space:normal;word-break:break-all}',
    // —— 角色"速览"小组件 ——
    '#mmPhWidget .wgnm{font-weight:800;font-size:16px;color:#f4f6fa;letter-spacing:.06em;transform:skewX(-6deg);display:inline-block}',
    '#mmPhWidget .wglv{font-size:10.5px;color:#0a0f1c;background:linear-gradient(160deg,#ffd75e,#f8c830);padding:2px 10px;font-variant-numeric:tabular-nums;font-weight:800;clip-path:polygon(5px 0,100% 0,100% calc(100% - 5px),calc(100% - 5px) 100%,0 100%,0 5px)}',
    '#mmPhWidget .wgcap{margin-left:auto;font-size:9.5px;color:#f8c830;letter-spacing:.24em;font-weight:800}',
    '#mmPhWidget .wgbar{display:flex;align-items:center;gap:8px;margin:8px -6px 0;padding:3px 6px;transition:background .15s,transform .12s}',
    '#mmPhWidget .wgbar[data-ph-a]{cursor:pointer}#mmPhWidget .wgbar[data-ph-a]:hover{background:rgba(248,200,48,.07)}',
    '#mmPhWidget .wgbar[data-ph-a]:active{transform:scale(.985)}',
    '#mmPhWidget .wgch{margin-left:2px;color:rgba(238,242,248,.3);font-size:12px;line-height:1}',
    '#mmPhWidget .wggp{font-size:10.5px;padding:2px 10px;font-variant-numeric:tabular-nums;font-weight:800;clip-path:polygon(4px 0,100% 0,100% calc(100% - 4px),calc(100% - 4px) 100%,0 100%,0 4px)}',
    '#mmPhWidget .wggp.has{color:#0a0f1c;background:linear-gradient(160deg,#ffd75e,#f8c830);box-shadow:0 3px 12px rgba(248,200,48,.3)}',
    '#mmPhWidget .wggp.has:after{content:"";display:inline-block;width:4px;height:4px;background:#0a0f1c;margin-left:6px;vertical-align:1.5px;animation:mmDotBlink 2s ease-in-out infinite}',
    '@keyframes mmDotBlink{0%,100%{opacity:.3}50%{opacity:1}}',
    '#mmPhWidget .wggp.zero{color:#79818f;background:rgba(255,255,255,.07)}',
    '#mmPhWidget .wl{flex:0 0 26px;font-size:10px;color:#79818f;letter-spacing:.04em}',
    '#mmPhWidget .wt{flex:1;height:4px;background:rgba(255,255,255,.08);overflow:hidden;clip-path:polygon(3px 0,100% 0,calc(100% - 3px) 100%,0 100%)}',
    '#mmPhWidget .wf{display:block;height:100%;width:0;transition:width .5s cubic-bezier(.22,.61,.36,1)}',
    '#mmPhWidget .wv{flex:0 0 auto;font-size:10.5px;color:#9aa3b5;font-variant-numeric:tabular-nums}',
    // —— Home 条 ——
    '#mmPhHomebar{position:absolute;left:50%;bottom:5px;transform:translateX(-50%);width:104px;height:4px;border-radius:2px;',
    'background:rgba(238,242,248,.4);cursor:pointer;z-index:12;transition:background .2s,width .2s}',
    '#mmPhHomebar:hover{background:rgba(238,242,248,.8);width:120px}',
    // —— 应用页（近实底＋缩放淡入＋级联）——
    '@keyframes mmAppIn{from{opacity:0;transform:scale(.985) translateY(7px)}to{opacity:1;transform:none}}',
    '#mmPhoneRoot .mm-app{display:none;padding:10px 17px 22px;background:rgba(6,9,16,.975);min-height:100%}',
    '#mmPhoneRoot .mm-app[data-ph-page="chat"].on{display:flex;flex-direction:column;height:100%;padding-bottom:10px}',
    '#mmPhoneRoot .mm-app.on{display:block;animation:mmAppIn .28s cubic-bezier(.22,.8,.26,1)}',
    // —— 数据行与条（斜切分段条）——
    '#mmPhoneRoot .mm-sum{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 2px 4px;font-variant-numeric:tabular-nums}',
    '#mmPhoneRoot .mm-vbar{display:flex;align-items:center;gap:7px;min-width:80px}',
    '#mmPhoneRoot .mm-vbar .lb{color:#79818f;font-size:10.5px;letter-spacing:.08em}',
    '#mmPhoneRoot .mm-vbar .tk{flex:1;height:4px;background:rgba(255,255,255,.08);overflow:hidden;min-width:36px;clip-path:polygon(3px 0,100% 0,calc(100% - 3px) 100%,0 100%)}',
    '#mmPhoneRoot .mm-vbar .fl{display:block;height:100%;width:0;transition:width .5s cubic-bezier(.22,.61,.36,1)}',
    '#mmPhoneRoot .mm-vbar .vv{font-size:11.5px;color:#eef2f8;font-variant-numeric:tabular-nums;font-weight:650}',
    // —— 小节标题（金色斜体重磅＋双 chevron）——
    '#mmPhoneRoot .mm-sectitle{color:#f8c830;letter-spacing:.16em;margin:18px 2px 8px;font-size:10.5px;font-weight:800;transform:skewX(-6deg)}',
    '#mmPhoneRoot .mm-sectitle:before{content:"▸▸ ";letter-spacing:1px}',
    '#mmPhoneRoot .mm-sectitle:first-child{margin-top:4px}',
    // —— 行式键值（label 金灰＋发丝底线）——
    '#mmPhoneRoot .mm-kv{margin:0;padding:9px 2px;border-bottom:1px solid rgba(255,255,255,.06);font-size:13px;color:#e8ecf4}',
    '#mmPhoneRoot .mm-kv b{margin-right:7px}',
    '#mmPhoneRoot .mm-kv:last-of-type{border-bottom:none}',
    '#mmPhoneRoot .mm-kv b{color:#f8c830;font-weight:650;margin-right:10px;font-size:11px;letter-spacing:.08em}',
    '#mmPhoneRoot .mm-hint{font-size:11px;color:#79818f;line-height:1.7;margin:6px 2px 2px}',
    // —— 人物抬头（重磅斜体名＋切角徽章）——
    '#mmPhoneRoot .mm-idrow{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin:7px 0 5px}',
    '#mmPhoneRoot .mm-idrow .nm{font-weight:800;font-size:20px;color:#f4f6fa;letter-spacing:.05em;transform:skewX(-6deg);display:inline-block;text-shadow:0 2px 12px rgba(248,200,48,.14)}',
    '#mmPhoneRoot .mm-idrow .tag{font-size:10.5px;color:#9aa3b5;background:rgba(255,255,255,.06);clip-path:polygon(4px 0,100% 0,100% calc(100% - 4px),calc(100% - 4px) 100%,0 100%,0 4px);padding:3px 11px}',
    '#mmPhoneRoot .mm-idrow span[style*="margin-left:auto"]{background:linear-gradient(160deg,#ffd75e,#f8c830);border:none;color:#0a0f1c!important;font-size:11px;font-weight:800;font-variant-numeric:tabular-nums;clip-path:polygon(5px 0,100% 0,100% calc(100% - 5px),calc(100% - 5px) 100%,0 100%,0 5px);padding:3px 11px}',
    // —— 四维瓦片（切角深面＋白数字＋金标签）——
    '#mmPhoneRoot .mm-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0 4px}',
    '#mmPhoneRoot .mm-cell{padding:12px 6px;text-align:center;background:linear-gradient(165deg,#131a2c,#0a0f1c);clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px);box-shadow:inset 0 0 0 1px rgba(248,200,48,.16);transition:transform .15s ease}',
    '#mmPhoneRoot .mm-cell b{display:block;font-size:20px;color:#f4f6fa;font-variant-numeric:tabular-nums;font-weight:800;line-height:1.2}',
    '#mmPhoneRoot .mm-cell span{font-size:9.5px;color:#f8c830;letter-spacing:.2em;font-weight:700}',
    // —— 加点/设值行 ——
    '#mmPhoneRoot .mm-stat{display:flex;align-items:center;gap:9px;margin:7px 0}',
    '#mmPhoneRoot .mm-stat .mm-k{width:46px;color:#9aa3b5;font-size:12px;letter-spacing:.04em}',
    '#mmPhoneRoot .mm-stat .mm-v{min-width:22px;text-align:center;font-variant-numeric:tabular-nums;font-weight:800;color:#f4f6fa;font-size:15px}',
    // —— 战斗（保留类）——
    '#mmPhoneRoot .mm-pip{color:#f8c830;letter-spacing:2px}',
    // —— 按钮（斜切平行四边形：主金/次深/危红）——
    '#mmPhoneRoot .mm-btn{min-height:36px;display:inline-flex;align-items:center;justify-content:center;padding:0 20px;min-width:34px;text-align:center;',
    'background:rgba(255,255,255,.07);border:none;color:#eef2f8;cursor:pointer;user-select:none;font-size:13px;font-weight:700;white-space:nowrap;',
    'clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px);transition:transform .14s ease,background .14s,color .14s,box-shadow .14s}',
    '#mmPhoneRoot .mm-btn:hover{background:rgba(248,200,48,.14);color:#ffd75e}',
    '#mmPhoneRoot .mm-btn:active{transform:scale(.95)}',
    '#mmPhoneRoot .mm-stat .mm-btn[data-mm-a="stat"]{min-width:36px;min-height:36px;padding:0;background:rgba(255,255,255,.08);font-size:17px;font-weight:800;clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)}',
    '#mmPhoneRoot .mm-stat .mm-btn:hover{background:rgba(248,200,48,.2);color:#ffd75e}',
    '#mmPhoneRoot .mm-btn.mm-go{background:linear-gradient(160deg,#ffd75e,#f8c830);color:#0a0f1c;font-weight:800;letter-spacing:.06em;box-shadow:0 6px 20px rgba(248,200,48,.3)}',
    '#mmPhoneRoot .mm-btn.mm-go:hover{background:linear-gradient(160deg,#ffe484,#ffd04a)}',
    '#mmPhoneRoot .mm-btn.mm-danger{background:rgba(230,36,41,.24);color:#ff8a8e}',
    // —— 输入（深蓝填充＋金环聚焦，锐角）——
    '#mmPhoneRoot input,#mmPhoneRoot select,#mmPhoneRoot textarea{background:#0d1220;color:#e8ecf4;border:1px solid rgba(255,255,255,.14);border-radius:2px;padding:9px 12px;font-size:13px;font-family:inherit;outline:none;transition:border-color .15s,box-shadow .15s}',
    '#mmPhoneRoot input:focus{border-color:rgba(248,200,48,.75);box-shadow:0 0 0 3px rgba(248,200,48,.12)}',
    '#mmPhoneRoot .mm-papi{padding:14px 15px;background:linear-gradient(165deg,rgba(19,26,44,.7),rgba(8,12,22,.8));border-radius:2px;box-shadow:inset 0 0 0 1px rgba(248,200,48,.18);clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px)}',
    '#mmPhoneRoot .mm-papi .mm-p-row{margin-bottom:12px}',
    '#mmPhoneRoot #mmApiModel{width:100%;background:#0d1220;color:#e8ecf4;border:1px solid rgba(255,255,255,.14);border-radius:2px;padding:8px 10px;font-size:12.5px;font-family:inherit;outline:none}',
    '#mmPhoneRoot #mmApiModel:focus{border-color:rgba(248,200,48,.75)}',
    '#mmPhoneRoot #mmApiModelFetch{display:inline-flex;align-items:center;padding:6px 14px;margin-left:8px;background:rgba(248,200,48,.12);color:#f8c830;font-weight:700;font-size:11.5px;cursor:pointer;clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)}',
    '#mmPhoneRoot #mmApiModelFetch:hover{background:rgba(248,200,48,.22)}',
    '#mmPhoneRoot .mm-p-flex{display:flex;align-items:center;gap:6px}',
    '#mmPhoneRoot .mm-papi label{display:block;font-size:10px;letter-spacing:.14em;color:#f8c830;margin-bottom:6px;font-weight:800}',
    '#mmPhoneRoot .mm-papi input,#mmPhoneRoot .mm-papi select{width:100%;padding:10px 12px;background:#0d1220;border:1px solid rgba(255,255,255,.14);border-radius:2px;outline:none}',
    '#mmPhoneRoot .mm-papi input:focus{border-color:rgba(248,200,48,.75);box-shadow:0 0 0 3px rgba(248,200,48,.12)}',
    '#mmPhoneRoot .mm-p-btns{display:flex;gap:9px;align-items:center;margin:2px 0 8px;flex-wrap:wrap}',
    '#mmPhoneRoot .mm-echo{font-size:11px;margin-top:4px;color:#8fb08a;min-height:14px;word-break:break-all}',
    // —— 升级行（金色斜纹能量条）——
    '#mmPhoneRoot .mm-xprow{display:flex;align-items:center;gap:10px;margin:9px 0 5px;padding:13px 15px;background:linear-gradient(165deg,rgba(19,26,44,.7),rgba(8,12,22,.8));box-shadow:inset 0 0 0 1px rgba(248,200,48,.18);clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px);flex-wrap:wrap}',
    '#mmPhoneRoot .mm-xprow .xl{font-size:10.5px;color:#f8c830;white-space:nowrap;letter-spacing:.12em;font-weight:800}',
    '#mmPhoneRoot .mm-xprow .xw{flex:1;height:5px;background:rgba(255,255,255,.08);overflow:hidden;min-width:60px;clip-path:polygon(3px 0,100% 0,calc(100% - 3px) 100%,0 100%)}',
    '#mmPhoneRoot .mm-xprow .xf{display:block;height:100%;width:0;background:repeating-linear-gradient(-55deg,#f8c830 0 6px,#c79a1e 6px 12px);transition:width .5s cubic-bezier(.22,.61,.36,1)}',
    '#mmPhoneRoot .mm-xprow .xv{font-size:11.5px;color:#eef2f8;white-space:nowrap;font-variant-numeric:tabular-nums;font-weight:650}',
    // —— 模式开关行 ——
    '#mmPhoneRoot .mm-mode-row{display:flex;align-items:center;gap:8px;margin:7px 0;flex-wrap:wrap}',
    '#mmPhoneRoot .mm-mode-row .ml{flex:0 0 58px;font-size:11px;color:#9aa3b5;letter-spacing:.04em}',
    '#mmPhoneRoot .mm-mode-row .seg{display:flex;gap:6px;flex-wrap:wrap}',
    // —— 列表卡（切角深面）——
    '#mmPhoneRoot .mm-skill{margin:5px 0;padding:10px 13px;background:linear-gradient(165deg,rgba(19,26,44,.65),rgba(8,12,22,.75));box-shadow:inset 0 0 0 1px rgba(248,200,48,.14);clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px);font-size:12.5px;white-space:pre-line}',
    '#mmPhoneRoot .mm-cell2{padding:9px 13px;background:linear-gradient(165deg,rgba(19,26,44,.65),rgba(8,12,22,.75));box-shadow:inset 0 0 0 1px rgba(248,200,48,.14);clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px);margin:6px 0;font-size:12.5px}',
    '#mmPhoneRoot .mm-cell2 b{color:#f4f6fa;font-weight:700}',
    // —— 日志（细分隔）——
    '#mmPhoneRoot .mm-log{max-height:300px;overflow-y:auto;font-size:11.5px;color:#9aa3b5;line-height:1.75;margin-top:2px}',
    '#mmPhoneRoot .mm-log div{padding:6px 2px;border-bottom:1px solid rgba(255,255,255,.05)}',
    '#mmPhoneRoot .mm-log div:last-child{border-bottom:none}',
    // —— 折叠区（金色发丝顶线）——
    '#mmPhoneRoot details summary{cursor:pointer;color:#f4f6fa;letter-spacing:.08em;font-size:13px;font-weight:700;list-style:none;transition:opacity .15s;position:relative;padding-top:9px}',
    '#mmPhoneRoot details summary:before{content:"";position:absolute;top:0;left:0;right:0;height:1px;background:linear-gradient(90deg,rgba(248,200,48,.55),rgba(248,200,48,.08) 70%,transparent)}',
    '#mmPhoneRoot details summary:active{opacity:.7}',
    '#mmPhoneRoot details summary::-webkit-details-marker{display:none}',
    // —— 引擎代渲染内容统一（行卡化＋金色 overline；!important 压引擎内联）——
    '#mmPhoneRoot [data-mm-vmrels]>div:first-child,#mmPhoneRoot [data-mm-vmeq]>div:first-child,#mmPhoneRoot [data-mm-vmwk]>div:first-child,#mmPhoneRoot [data-mm-vmev]>div:first-child,#mmPhoneRoot [data-mm-vmst]>div:first-child,#mmPhoneRoot [data-mm-vmskill]>div:first-child,#mmPhoneRoot [data-mm-vmsup]>div:first-child{color:#f8c830!important;letter-spacing:.16em!important;font-size:10.5px!important;font-weight:800!important;border-bottom:1px solid rgba(248,200,48,.25)!important;margin:15px 2px 8px!important;padding-bottom:3px!important;transform:skewX(-6deg)}',
    '#mmPhoneRoot [data-mm-vmrels]>div+div,#mmPhoneRoot [data-mm-vmeq]>div+div,#mmPhoneRoot [data-mm-vmwk]>div+div,#mmPhoneRoot [data-mm-vmev]>div+div,#mmPhoneRoot [data-mm-vmst]>div+div,#mmPhoneRoot [data-mm-vmskill]>div+div,#mmPhoneRoot [data-mm-vmsup]>div+div{background:linear-gradient(165deg,rgba(19,26,44,.65),rgba(8,12,22,.75));box-shadow:inset 0 0 0 1px rgba(248,200,48,.14);clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px);padding:8px 12px;margin:6px 0}',
    '#mmPhoneRoot span[data-mm-a^="vm-"]{border:none!important;color:#eef2f8!important;background:rgba(255,255,255,.08)!important;padding:6px 14px!important;min-height:28px;transition:background .14s,color .14s;font-weight:700;clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)!important;border-radius:0!important}',
    '#mmPhoneRoot span[data-mm-a^="vm-"]:hover{background:rgba(248,200,48,.18)!important;color:#ffd75e!important}',
    // —— 聊天页（v3.53c 一期：玩家主动发起/邀约）——
    '#mmPhThread{display:flex;flex-direction:column;gap:7px;padding:4px 2px 10px;flex:1 1 auto;min-height:140px;overflow-y:auto}',
    '#mmPhThread .mm-bub{max-width:82%;padding:9px 13px;font-size:12px;line-height:1.55;white-space:pre-line;word-break:break-word;clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)}',
    '#mmPhThread .mm-bub{position:relative}',
    '#mmPhThread .mm-bub.me.mm-pend{opacity:.72;box-shadow:inset 0 0 0 1px rgba(248,200,48,.55)}',
    '#mmPhThread .mm-pendtag{font-size:9.5px;color:#f8c830;margin-bottom:3px;letter-spacing:.08em}',
    '#mmPhThread .mm-pendx{position:absolute;top:3px;right:5px;width:16px;height:16px;display:flex;align-items:center;justify-content:center;font-size:10px;color:#ffd75e;cursor:pointer}',
    '#mmPhThread .mm-sendall{display:flex;align-items:center;gap:10px;margin:6px 0;padding:11px 14px;background:linear-gradient(160deg,#ffd75e,#f8c830);color:#0a0f1c;font-weight:800;font-size:13px;cursor:pointer;clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px)}',
    '#mmPhThread .mm-sendall .n{background:#0a0f1c;color:#f8c830;border-radius:9px;min-width:20px;text-align:center;padding:2px 6px;font-size:12px;font-variant-numeric:tabular-nums}',
    '#mmPhThread .mm-bub.me{align-self:flex-end;background:linear-gradient(160deg,#e62429,#a8161a);color:#fff;border-bottom-right-radius:2px}',
    '#mmPhThread .mm-bub.ta{align-self:flex-start;background:#171b28;color:#e8ecf4;border-bottom-left-radius:2px;box-shadow:inset 0 0 0 1px rgba(248,200,48,.18)}',
    '#mmPhThread .mm-bub.sys{align-self:center;background:none;color:#f8c830;font-size:10px;padding:2px 6px;letter-spacing:.06em}',
    '#mmPhThread .mm-bub.me.ta-wait{opacity:.65}',
    '#mmPhChatRow{display:flex;gap:7px;align-items:stretch;flex:0 0 auto;margin-top:7px}',
    '#mmPhPlus{flex:0 0 auto;display:flex;align-items:center;justify-content:center;width:38px;background:rgba(248,200,48,.12);color:#f8c830;font-size:19px;font-weight:800;cursor:pointer;clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px);transition:background .14s}',
    '#mmPhPlus:hover{background:rgba(248,200,48,.22)}',
    '#mmPhMedMenu{display:none;flex:0 0 auto;margin-top:7px;padding:9px 11px;background:linear-gradient(165deg,rgba(19,26,44,.9),rgba(8,12,22,.94));box-shadow:inset 0 0 0 1px rgba(248,200,48,.22);clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px)}',
    '#mmPhMedMenu .mm-medpick{display:inline-flex;align-items:center;padding:6px 13px;margin-right:7px;font-size:11.5px;font-weight:700;color:#ffd75e;background:rgba(248,200,48,.1);cursor:pointer;user-select:none;clip-path:polygon(5px 0,100% 0,100% calc(100% - 5px),calc(100% - 5px) 100%,0 100%,0 5px)}',
    '#mmPhMedMenu .mm-medpick.sel{background:linear-gradient(160deg,#ffd75e,#f8c830);color:#0a0f1c}',
    '#mmPhMedDesc{width:100%;margin-top:8px;background:#0d1220;color:#e8ecf4;border:1px solid rgba(255,255,255,.14);border-radius:2px;padding:7px 10px;font-size:12px;font-family:inherit;outline:none;resize:none}',
    '#mmPhMedSend{display:inline-flex;align-items:center;margin-top:8px;padding:6px 16px;background:linear-gradient(160deg,#ffd75e,#f8c830);color:#0a0f1c;font-weight:800;font-size:12px;cursor:pointer;clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)}',
    '#mmPhChatIn{flex:1;background:#0d1220;color:#e8ecf4;border:1px solid rgba(255,255,255,.14);border-radius:2px;padding:9px 11px;font-size:12.5px;font-family:inherit;outline:none;resize:none;min-height:38px}',
    '#mmPhChatIn:focus{border-color:rgba(248,200,48,.75);box-shadow:0 0 0 3px rgba(248,200,48,.1)}',
    '#mmPhChatSend{flex:0 0 auto;display:flex;align-items:center;justify-content:center;padding:0 16px;background:linear-gradient(160deg,#ffd75e,#f8c830);color:#0a0f1c;border:none;font-weight:800;font-size:13px;cursor:pointer;clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px)}',
    '#mmPhChatSend:disabled{opacity:.5;cursor:wait}',
    '#mmPhChatHint{font-size:10.5px;color:#6e6c68;margin-top:6px;line-height:1.6}',
  ].join('');

  topDoc.head.appendChild(style);

  // ---------- 桌面＋九应用 DOM ----------
  const root = topDoc.createElement('div');
  root.id = 'mmPhoneRoot';
  root.className = 'mm-scope';
  root.setAttribute('data-mm-active-tab', '');
  // v0.2.0 信息架构重组（驾驶员令）：五应用——世界/战斗上桌面（组件/战况条），日志并入人物，
  // 加点/资源设值/技能并入设置；桌面（网格∪Dock）不放重复应用。
    const APPS = [
    ['persona', '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.6"/><path d="M5.5 19c.8-3.6 3.4-5.4 6.5-5.4s5.7 1.8 6.5 5.4"/></svg>', '人物'], ['bag', '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l-.9 11.2A1.8 1.8 0 0 1 15.3 21H8.7a1.8 1.8 0 0 1-1.8-1.8L6 8Z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></svg>', '背包'], ['contacts', '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="9" r="3"/><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><path d="M15.5 6.6a3 3 0 0 1 0 4.8M17.5 14.6c1.7.7 2.7 2.2 3 4.4"/></svg>', '联系人'], ['messages', '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16v9.5H10l-4.5 4v-4H4V6Z"/></svg>', '消息'],
    ['events', '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5.5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></svg>', '事件'], ['schedule', '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5.5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/><path d="M9 14.5l2.2 2.2 4-4.4"/></svg>', '日程'], ['settings', '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M4.9 4.9l1.9 1.9M17.2 17.2l1.9 1.9M2.8 12h2.6M18.6 12h2.6M4.9 19.1l1.9-1.9M17.2 6.8l1.9-1.9"/></svg>', '设置'],
  ];
  // 图标块色板（现实手机 App 图标＝彩色圆角块＋压暗渐变）
  // v0.2.0 斯塔克·暗面：五瓦片统一漫威红渐变（官方 App 白 on 红瓦片语言；emoji glyph 自带色相在红底上成立）
  const 瓦红 = 'linear-gradient(180deg,#ee2a2f 0%,#d01f24 100%)'; // v3：扁平红面（去 3D 压暗渐变）
  const 色板 = { persona: 瓦红, bag: 瓦红, contacts: 瓦红, messages: 瓦红, events: 瓦红, schedule: 瓦红, settings: 瓦红 };
  const 瓦 = k => { const a = APPS.find(x => x[0] === k); const 角 = (k === 'messages' || k === 'schedule') ? '<span class="tbdg" id="mmBdg-' + k + '" style="display:none"></span>' : ''; return '<div class="app" tabindex="0" role="button" data-ph-app="' + k + '"><div class="ic" style="background:' + 色板[k] + '">' + a[1] + 角 + '</div><div class="nm">' + a[2] + '</div></div>'; };
  const SVG信号 = '<svg width="15" height="11" viewBox="0 0 15 11"><rect x="0" y="7" width="2.6" height="4" rx="0.8" fill="currentColor"/><rect x="4" y="4.6" width="2.6" height="6.4" rx="0.8" fill="currentColor"/><rect x="8" y="2.4" width="2.6" height="8.6" rx="0.8" fill="currentColor"/><rect x="12" y="0" width="2.6" height="11" rx="0.8" fill="currentColor" opacity=".4"/></svg>';
  const SVGwifi = '<svg width="14" height="11" viewBox="0 0 14 11"><path d="M7 9.8 4.7 7.3a3.6 3.6 0 0 1 4.6 0Z" fill="currentColor"/><path d="M2.7 5.2a6.5 6.5 0 0 1 8.6 0L10 6.6a4.5 4.5 0 0 0-6 0Z" fill="currentColor" opacity=".78"/><path d="M.6 3a9.7 9.7 0 0 1 12.8 0l-1.3 1.4a7.8 7.8 0 0 0-10.2 0Z" fill="currentColor" opacity=".55"/></svg>';
  const SVG电池 = '<svg width="23" height="11" viewBox="0 0 23 11"><rect x="0.5" y="0.5" width="19" height="10" rx="3" fill="none" stroke="currentColor" opacity=".45"/><rect x="2" y="2" width="14.5" height="7" rx="1.8" fill="currentColor"/><path d="M21 3.4v4.2a2.1 2.1 0 0 0 0-4.2Z" fill="currentColor" opacity=".45"/></svg>';
  root.innerHTML = [
    '<div id="mmPhoneHead"><span class="st">' + SVG信号 + SVGwifi + SVG电池 + '<span class="btp">87%</span></span><span class="ph-x" data-ph-a="ph-close" title="收起">✕</span><span id="mmPhIsland"></span></div>',
    '<div id="mmPhAppbar"><span class="bk" data-ph-a="ph-home" style="display:none">‹</span><span class="t" id="mmPhTitle">漫威 · 手机</span></div>',
    '<div id="mmPhScreenWrap">',
    '<div id="mmPhoneScreen">',
    '  <div id="mmDesktop">',
    APPS.map(a => '    ' + 瓦(a[0])).join('\n'),
    '  </div>',
    // 桌面小组件：世界速览（点开＝事件页，世界详情行都在那边）
    '  <div id="mmPhGameClock" data-ph-a="clock-adj" title="点「改时间」快进 1 小时 / 6 小时 / 1 天"><div class="ckrow"><span class="ckcap">现在</span><span class="ckadj">改时间 ▾</span></div><div class="cktime"><b id="mmPhGameClockTxt">…</b><span class="ckloc" id="mmPhGameClockLoc"></span></div></div>',
    '  <div id="mmPhClockAdj">',
    '    <span class="mm-btn ckbtn" data-ph-a="clock-add" data-k="60">+1小时</span>',
    '    <span class="mm-btn ckbtn" data-ph-a="clock-add" data-k="360">+6小时</span>',
    '    <span class="mm-btn ckbtn" data-ph-a="clock-add" data-k="1440">+1天</span>',
    '  </div>',
    '  <div id="mmPhWorldWg" data-ph-a="ph-open" data-ph-tgt="events" title="打开事件与详情">',
    '    <div style="display:flex;align-items:center;gap:8px"><span class="wgcap" style="margin-left:0">世界</span><span class="wgnm" style="font-size:12.5px" id="mmPh电影">…</span></div>',
    '    <div class="wgline"><span>时点</span><b id="mmPh节点">…</b><span style="color:rgba(255,255,255,.22)">｜</span><span>阶段</span><b id="mmPh阶段">…</b></div>',
    '    <div class="wgline"><span>干预度</span><b id="mmPh干预度">…</b><span class="wt2"><span class="wf2" id="mmPh干预条" style="background:repeating-linear-gradient(-55deg,#f8c830 0 6px,#c79a1e 6px 12px)"></span></span></div>',
    '  </div>',
    // 桌面小组件：角色速览（点开＝人物 App）
    '  <div id="mmPhWidget" data-ph-a="ph-open" data-ph-tgt="persona" title="打开人物">',
    '    <div style="display:flex;align-items:center;gap:8px"><span class="wgnm" id="mmPhWgNm">…</span><span class="wglv" id="mmPhWgLv"></span><span class="wggp" id="mmPhWgGp" style="display:none"></span><span class="wgcap">角色速览</span></div>',
    '    <div class="wgbar" data-ph-a="ph-open-res" title="点击前往设置调整"><span class="wl" style="color:#c05e5e">生命</span><span class="wt"><span class="wf" id="mmPhWg血条" style="background:linear-gradient(90deg,#8f2f2f,#c05e5e)"></span></span><span class="wv" id="mmPhWg血值"></span><span class="wgch">›</span></div>',
    '    <div class="wgbar" data-ph-a="ph-open-res" title="点击前往设置调整"><span class="wl" style="color:#6a89b5">法力</span><span class="wt"><span class="wf" id="mmPhWg蓝条" style="background:linear-gradient(90deg,#39557f,#6a89b5)"></span></span><span class="wv" id="mmPhWg蓝值"></span><span class="wgch">›</span></div>',
    '    <div class="wgbar" data-ph-a="ph-open-res" title="点击前往设置调整"><span class="wl" style="color:#7fa37a">体力</span><span class="wt"><span class="wf" id="mmPhWg体条" style="background:linear-gradient(90deg,#4f6b4a,#7fa37a)"></span></span><span class="wv" id="mmPhWg体值"></span><span class="wgch">›</span></div>',
    '  </div>',
    // 桌面底部战况条（替代原 Dock 位置：战斗不再设 App，状态直接显示在桌面）
    '  <div id="mmPhFightbar"><span class="fbic">⚔️</span><span class="fblb">战况</span><span class="fbt" id="mmPh战态">未在战斗</span><span class="fbd" id="mmPh战况"></span></div>',
    // ① 人物
    '  <div class="mm-app" data-ph-page="persona">',
    '    <div class="mm-idrow"><span class="nm" id="mmPhNm2">…</span><span class="tag" id="mmPhTag2"></span><span style="margin-left:auto;border:1px solid rgba(201,168,106,.28);border-radius:2px;padding:1px 10px;color:#c9a86a;font-size:12px" id="mmPhLv2"></span></div>',
    '    <div class="mm-kv" style="margin-bottom:2px"><b>能力</b><span id="mmPh能力" style="color:#fff;font-weight:600"></span></div>',
    '    <div class="mm-kv" style="margin-bottom:2px"><b>缺点</b><span id="mmPh缺点" style="color:#d9d4c7;font-size:11.5px;line-height:1.5"></span></div>',
    '    <div class="mm-grid">',
    '      <div class="mm-cell"><b data-mm-statv="攻击">…</b><span>攻击</span></div>',
    '      <div class="mm-cell"><b data-mm-statv="防御">…</b><span>防御</span></div>',
    '      <div class="mm-cell"><b data-mm-statv="敏捷">…</b><span>敏捷</span></div>',
    '      <div class="mm-cell"><b data-mm-statv="魅力">…</b><span>魅力</span></div>',
    '    </div>',
    '    <div class="mm-sum">',
    '      <span class="mm-vbar"><span class="lb" style="color:#c05e5e">生命</span><span class="tk"><span class="fl" id="mmPh血条" style="background:linear-gradient(90deg,#8f2f2f,#c05e5e)"></span></span><span class="vv" id="mmPh血值"></span></span>',
    '      <span class="mm-vbar"><span class="lb" style="color:#6a89b5">法力</span><span class="tk"><span class="fl" id="mmPh蓝条" style="background:linear-gradient(90deg,#39557f,#6a89b5)"></span></span><span class="vv" id="mmPh蓝值"></span></span>',
    '      <span class="mm-vbar"><span class="lb" style="color:#7fa37a">体力</span><span class="tk"><span class="fl" id="mmPh体条" style="background:linear-gradient(90deg,#4f6b4a,#7fa37a)"></span></span><span class="vv" id="mmPh体值"></span></span>',
    '    </div>',
    '    <div class="mm-kv" style="border-bottom:none;padding-bottom:2px"><b>状态效果</b></div>',
    '    <div id="mmPh状态效果"></div>',
    '    <div class="mm-kv" style="white-space:pre-line"><b>来历</b><span id="mmPh来历"></span></div>',
    '    <div class="mm-kv" style="white-space:pre-line"><b>外貌</b><span id="mmPh外貌"></span></div>',
    '    <div class="mm-sectitle">剧情记录</div>',
    '    <div class="mm-log" id="mmPh日志"><span style="color:#a09a8a">（暂无记录）</span></div>',
    '  </div>',
    // ② 背包
    '  <div class="mm-app" data-ph-page="bag">',
    // v0.2.0 裸文字排查：删手机侧冗余小节题（引擎容器自带同名 overline 题＋计数，连排两根重复）
    '    <div data-mm-vmeq></div>',
    '    <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap"><input data-mm-eqin="名称" placeholder="装备名" style="flex:1 1 90px;background:#111318;border:1px solid rgba(255,255,255,.14);color:#d9d4c7;font-size:11.5px;padding:1px 4px"><input data-mm-eqin="说明" placeholder="说明（可空）" style="flex:1 1 110px;background:#111318;border:1px solid rgba(255,255,255,.14);color:#d9d4c7;font-size:11.5px;padding:1px 4px"><span tabindex="0" role="button" class="mm-btn mm-go" data-mm-a="vm-eq-add">添加</span></div>',
    '    <div data-mm-vmwk></div>',
    '    <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap"><input data-mm-wkin="描述" placeholder="弱点描述" style="flex:1 1 110px;background:#111318;border:1px solid rgba(255,255,255,.14);color:#d9d4c7;font-size:11.5px;padding:1px 4px"><input data-mm-wkin="类别" placeholder="类别（可空）" style="flex:0 1 76px;background:#111318;border:1px solid rgba(255,255,255,.14);color:#d9d4c7;font-size:11.5px;padding:1px 4px"><input data-mm-wkin="效果" placeholder="效果（可空）" style="flex:1 1 90px;background:#111318;border:1px solid rgba(255,255,255,.14);color:#d9d4c7;font-size:11.5px;padding:1px 4px"><span tabindex="0" role="button" class="mm-btn mm-go" data-mm-a="vm-wk-add">添加</span></div>',
    '    <div class="mm-sectitle" style="margin-top:10px">消耗品（会用完的小东西，AI 自动登记）</div>',
    '    <div data-mm-vmsup></div>',
    '    <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap"><input data-mm-supname placeholder="物品名（如 步枪弹）" style="flex:1 1 110px;background:#111318;border:1px solid rgba(255,255,255,.14);color:#d9d4c7;font-size:11.5px;padding:1px 4px"><input data-mm-supin="__add__" placeholder="数量" style="flex:0 1 60px;background:#111318;border:1px solid rgba(255,255,255,.14);color:#d9d4c7;font-size:11.5px;padding:1px 4px"><span tabindex="0" role="button" class="mm-btn mm-go" data-mm-a="vm-sup-add">添加</span></div>',
    '  </div>',
    // ⑥ 联系人
    '  <div class="mm-app" data-ph-page="contacts">',
    '    <div class="mm-hint">这里列出所有认识的人。带「剧情人物」标的是原作里有名有姓的角色；好感 ≥40 是重要关系，删这些要确认两次。改好感：填数字点「保存」。一次性路人删掉不影响剧情。</div>',
    '    <div data-mm-vmrels></div>',
    '    <div style="margin-top:6px"><span tabindex="0" role="button" class="mm-btn mm-go" data-mm-a="vm-rel-clean">清理一次性路人</span><span class="mm-hint" data-mm-vmcleancount style="margin-left:8px"></span></div>',
    '  </div>',
    // ⑦ 事件（并世界详情：一览＋偏移记录）
    '  <div class="mm-app" data-ph-page="events">',
    '    <div class="mm-kv"><b>时点</b><span id="mmPhEv节点" style="color:#f4f3ef;font-weight:600"></span><span style="margin:0 9px;color:rgba(255,255,255,.16)">｜</span><b>阶段</b><span id="mmPhEv阶段" style="color:#f4f3ef;font-weight:600"></span></div>',
    '    <div class="mm-kv" style="white-space:pre-line"><b>事件清单</b><span id="mmPh事件一览"></span></div>',
    '    <div class="mm-hint">进行中的世界事件都列在这里。想改进度：在框里写新阶段，点「保存」。「加进日程」会把它记进日程提醒你。「不再追踪」只是从列表拿掉，剧情照常发展，点列表底部的名字能找回来。</div>',
    '    <div data-mm-vmev></div>',
    '    <div class="mm-kv" style="white-space:pre-line;color:#b3ad9f;font-size:11.5px;margin-top:8px"><b>世界线变动记录</b><span id="mmPh偏移"></span></div>',
    '  </div>',
    // ⑥ 消息（收件箱：谁发来消息、未读、一键进聊天）
    '  <div class="mm-app" data-ph-page="messages">',
    '    <div class="mm-hint">最近聊过的人都在这——点一行直接回话。红点是没读的条数。</div>',
    '    <div id="mmPhInbox"><span style="color:#6e6c68;font-size:11px">（还没有私信往来）</span></div>',
    '  </div>',
    // ⑦ 日程（小本本：说定了的事都在这；可改可勾可删）
    '  <div class="mm-app" data-ph-page="schedule">',
    '    <div class="mm-hint">你答应过的事都在这——聊天里说定了会自动记一条；这里也能自己加一条、改时间、标记完成、删掉。拖过时间没做的会标红顶到最上面。</div>',
    '    <div style="display:flex;gap:6px;margin:8px 0;flex-wrap:wrap">',
    '      <input id="mmSchedD" placeholder="时间（如 周六下午／待定）" style="flex:1 1 120px;background:#0d1220;border:1px solid rgba(255,255,255,.14);color:#eef2f8;font-size:11.5px;padding:7px 9px">',
    '      <input id="mmSchedT" placeholder="做什么" style="flex:1 1 120px;background:#0d1220;border:1px solid rgba(255,255,255,.14);color:#eef2f8;font-size:11.5px;padding:7px 9px">',
    '      <span tabindex="0" role="button" class="mm-btn mm-go" data-ph-a="sched-add" style="min-width:64px">＋ 加日程</span>',
    '    </div>',
    '    <div id="mmPhSched"><span style="color:#6e6c68;font-size:11px">（日程是空的）</span></div>',
    '  </div>',
    // ⑧ 设置（并成长加点／资源设值：查看在人物页，改动全归设置）
    '  <div class="mm-app" data-ph-page="settings">',
    '    <details open id="mmParseApiD">', // v0.2.28：挂回填钩子 id（引擎 解析设置回填 找 [id=mmParseApiD]——面板漏挂＝已存模型不回填下拉，实锤）
    '      <summary>▸ 解析设置 <span style="color:#a09a8a;font-size:11px">给变量解析单独配模型／API（存本地浏览器）</span></summary>',
    '      <div class="mm-papi" style="margin-top:7px">',
    '        <div class="mm-p-row"><div class="mm-kv" style="margin:0 0 10px">变量解析默认跟随酒馆当前连接。额外端点跑不通时，解析与帮填都不会自动改用正文连接——会弹窗提示你删掉端点再重试。</div></div>',
    '        <div class="mm-p-row"><label>API 地址（OpenAI 兼容，含 /v1）</label><input id="mmApiUrl" placeholder="留空＝跟随酒馆当前连接"></div>',
    '        <div class="mm-p-row"><label>API Key</label><input id="mmApiKey" type="password" placeholder="sk-…"></div>',
    '        <div class="mm-p-row"><label>从端点拉取模型（填好地址＋Key 点拉取，下拉选择）</label><div class="mm-p-flex"><select id="mmApiModel"><option value="">（先点「拉取」）</option></select><span tabindex="0" role="button" id="mmApiModelFetch" data-mm-a="parse-api-fetch">↻ 拉取</span></div></div>',
    '        <div class="mm-p-row"><label>手动填模型名（与下拉二选一）</label><input id="mmApiModelManual" placeholder="例：gpt-4o-mini / deepseek-chat"></div>',
    '        <div class="mm-p-btns"><span tabindex="0" role="button" class="mm-btn mm-go" data-mm-a="parse-api-save">保存解析设置</span><span tabindex="0" role="button" class="mm-btn" data-mm-a="parse-retry">↻ 重试解析上一楼</span></div>',
    '        <div class="mm-echo" id="mmApiEcho"></div>',
    '      </div>',
    '      <details open id="mmDmApiD">',
    '        <summary>▸ 私信 API（可选，留空＝与解析 API 相同） <span style="color:#a09a8a;font-size:11px">让私信单独走一套模型／API</span></summary>',
    '        <div class="mm-papi" style="margin-top:7px">',
    '        <div class="mm-p-row"><label>API 地址（OpenAI 兼容，含 /v1）</label><input id="mmDmUrl" placeholder="留空＝与解析 API 相同"></div>',
    '        <div class="mm-p-row"><label>API Key</label><input id="mmDmKey" type="password" placeholder="sk-…"></div>',
    '        <div class="mm-p-row"><label>从端点拉取模型（填好地址＋Key 点拉取）</label><div class="mm-p-flex"><select id="mmDmModel"><option value="">（先点「拉取」）</option></select><span tabindex="0" role="button" id="mmDmModelFetch" data-mm-a="dm-api-fetch">↻ 拉取</span></div></div>',
    '        <div class="mm-p-row"><label>手动填模型名（与下拉二选一）</label><input id="mmDmModelManual" placeholder="例：gpt-4o-mini / deepseek-chat"></div>',
    '        <div class="mm-p-btns"><span tabindex="0" role="button" class="mm-btn mm-go" data-mm-a="dm-api-save">保存私信设置</span></div>',
    '        <div class="mm-echo" id="mmDmEcho"></div>',
    '        </div>',
    '      </details>',
    '    </details>',
    '    <div class="mm-sectitle" id="mmPhPrefAnchor">手机偏好</div>',
    '    <div class="mm-mode-row"><span class="ml">主动消息</span><span class="seg" id="mmPmSeg"></span></div>',
    '    <div class="mm-mode-row"><span class="ml">自动记日程</span><span class="seg" id="mmCalSeg"></span></div>',
    '    <div class="mm-mode-row"><span class="ml">自动归档搁置事件</span><span class="seg" id="mmArcSeg"></span></div>',
    '    <div class="mm-mode-row"><span class="ml">帮填调用方式</span><span class="seg" id="mmFillSeg"></span></div>',
    '    <div class="mm-hint">主动消息＝NPC 有时自己来信（挡位越高越常来，连续失败会自动暂停，换一下挡位即重开）；自动记日程＝聊天里说定了的事自动进日程应用，记错了去日程里改。</div>',
    '    <div class="mm-sectitle" style="margin-top:10px">成长与加点（升级得到的点数在这里分配，0-10）</div>',
    '    <div class="mm-xprow">',
    '      <span class="xl">升级</span>',
    '      <span class="xw"><span class="xf" data-mm-xp></span></span>',
    '      <span class="xv" data-mm-gpshow>成长点 …</span>',
    '      <span tabindex="0" role="button" class="mm-btn mm-go" data-mm-a="upgrade" data-mm-up data-gp="" data-lv=""><span data-mm-uplb>升级</span></span>',
    '    </div>',
    '    <div class="mm-hint" data-mm-poolshow></div>',
    '    <div class="mm-stat"><span class="mm-k">攻击</span><span tabindex="0" role="button" class="mm-btn" data-mm-a="stat" data-mm-k="攻击" data-mm-d="-1">−</span><span class="mm-v" data-mm-statv="攻击">…</span><span tabindex="0" role="button" class="mm-btn" data-mm-a="stat" data-mm-k="攻击" data-mm-d="1">＋</span></div>',
    '    <div class="mm-stat"><span class="mm-k">防御</span><span tabindex="0" role="button" class="mm-btn" data-mm-a="stat" data-mm-k="防御" data-mm-d="-1">−</span><span class="mm-v" data-mm-statv="防御">…</span><span tabindex="0" role="button" class="mm-btn" data-mm-a="stat" data-mm-k="防御" data-mm-d="1">＋</span></div>',
    '    <div class="mm-stat"><span class="mm-k">敏捷</span><span tabindex="0" role="button" class="mm-btn" data-mm-a="stat" data-mm-k="敏捷" data-mm-d="-1">−</span><span class="mm-v" data-mm-statv="敏捷">…</span><span tabindex="0" role="button" class="mm-btn" data-mm-a="stat" data-mm-k="敏捷" data-mm-d="1">＋</span></div>',
    '    <div class="mm-stat"><span class="mm-k">魅力</span><span tabindex="0" role="button" class="mm-btn" data-mm-a="stat" data-mm-k="魅力" data-mm-d="-1">−</span><span class="mm-v" data-mm-statv="魅力">…</span><span tabindex="0" role="button" class="mm-btn" data-mm-a="stat" data-mm-k="魅力" data-mm-d="1">＋</span></div>',
    '    <div class="mm-sectitle" id="mmPhResAnchor" style="margin-top:10px">调整生命 / 法力 / 体力（填数字点保存，超出范围自动修正）</div>',
    '    <div class="mm-stat"><span class="mm-k">生命</span><input data-mm-resin="血量" style="width:64px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);color:#d9d4c7;font-size:11.5px;padding:3px 8px;border-radius:8px"><span tabindex="0" role="button" class="mm-btn" data-mm-a="vm-res" data-mm-k="血量">保存</span><span class="mm-v" data-mm-resv="血量" style="color:#8b8676">…</span></div>',
    '    <div class="mm-stat"><span class="mm-k">法力</span><input data-mm-resin="蓝量" style="width:64px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);color:#d9d4c7;font-size:11.5px;padding:3px 8px;border-radius:8px"><span tabindex="0" role="button" class="mm-btn" data-mm-a="vm-res" data-mm-k="蓝量">保存</span><span class="mm-v" data-mm-resv="蓝量" style="color:#8b8676">…</span></div>',
    '    <div class="mm-stat"><span class="mm-k">体力</span><input data-mm-resin="体力" style="width:64px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);color:#d9d4c7;font-size:11.5px;padding:3px 8px;border-radius:8px"><span tabindex="0" role="button" class="mm-btn" data-mm-a="vm-res" data-mm-k="体力">保存</span><span class="mm-v" data-mm-resv="体力" style="color:#8b8676">…</span></div>',
    '    <div class="mm-sectitle" style="margin-top:10px">模式开关（随时可切）</div>',
    '    <div class="mm-mode-row"><span class="ml">成长节奏</span><span class="seg"><span tabindex="0" role="button" class="mm-btn" data-mm-a="growth-mode" data-mm-mode="困难">困难·原版</span><span tabindex="0" role="button" class="mm-btn" data-mm-a="growth-mode" data-mm-mode="简单">简单·双倍</span></span></div>',
    '    <div class="mm-mode-row"><span class="ml">世界态度</span><span class="seg"><span tabindex="0" role="button" class="mm-btn" data-mm-a="hard-mode" data-mm-mode="普通">普通</span><span tabindex="0" role="button" class="mm-btn" data-mm-a="hard-mode" data-mm-mode="困难">困难模式</span></span></div>',
    '    <div class="mm-mode-row"><span class="ml">乙女向剧情</span><span class="seg"><span tabindex="0" role="button" class="mm-btn" data-mm-a="otome-mode" data-mm-mode="关">关</span><span tabindex="0" role="button" class="mm-btn" data-mm-a="otome-mode" data-mm-mode="开">开</span></span></div>',
    '    <div class="mm-hint" style="margin-top:12px">新增技能花 5 点成长点，改和删不花点。</div>',
    '    <div data-mm-vmskill></div>',
    '    <div id="mmVarSkillForm"></div>',
    '    <span tabindex="0" role="button" class="mm-btn mm-go" data-mm-a="skill-form" data-mm-form="mmVarSkillForm">新增或改技能</span>',
    '  </div>',
    // ⑥ 聊天（v3.53c 一期：玩家主动发起；入口在联系人页每张关系卡的「私聊」钮）
    '  <div class="mm-app" data-ph-page="chat">',
    '    <div class="mm-hint" id="mmPhChatHint">私信走你在设置页填的独立 API；对话会真实影响好感与关系。想约对方？直接说就行——「周六下午来取货」，对方按好感决定答不答应。</div>',
    '    <div id="mmPhThread"><span style="color:#6e6c68;font-size:11px">（从联系人页点「私聊」开始对话）</span></div>',
    '    <div id="mmPhChatRow"><span tabindex="0" role="button" id="mmPhPlus" data-ph-a="ph-plus" title="发图片／视频">＋</span><textarea id="mmPhChatIn" rows="1" placeholder="输入私信…（Enter 发送）"></textarea><span tabindex="0" role="button" id="mmPhChatSend" data-ph-a="ph-chatsend">发送</span></div>',
    '    <div id="mmPhMedMenu"><span class="mm-medpick" data-ph-a="ph-med" data-t="图片">📷 图片</span><span class="mm-medpick" data-ph-a="ph-med" data-t="视频">🎬 视频</span><span class="mm-medpick" data-ph-a="ph-med" data-t="约对方">📩 约对方</span><textarea id="mmPhMedDesc" rows="2" placeholder="写内容说明（图片／视频写内容）"></textarea><span tabindex="0" role="button" id="mmPhMedSend" data-ph-a="ph-med-send">确认发送</span></div>',
    '  </div>',
    '</div>',
    '<div id="mmPhHomebar" data-ph-a="ph-gohome" title="回桌面"></div>',
    '</div>'
  ].join('');
  topDoc.body.appendChild(root);

  // FAB 启动钮
  const fab = topDoc.createElement('div');
  fab.id = 'mmPhoneFab';
  fab.innerHTML = '📱<span class="fabdg" id="mmPhFabBdg" style="display:none"></span>';
  // v0.2.11：开关改由拖动系统的合成 tap 直呼（不再挂 data-ph-a——顶层捕获委托会先于 armSuppress 执行＝tap＋委托双跳净零）
  fab.title = '漫威手机';
  topDoc.body.appendChild(fab);

  // v0.2.11 悬浮球拖动＝批条拖动系统整段移植（驾驶员 2026-11-12 令照抄）：
  // 零指针捕获（pointerdown 即捕获会把后续 click 重定向进容器吞掉全部子元素点击——批条 v0.3.1 真机实锤）；
  // document 级手势跟踪＋位移>6px 判拖、未越阈值抬起按 tap 合成（仅悬浮球用）＋拖后吞跟随 click；
  // 夹持按元素自身尺寸整体留屏内（批条 v0.3.22 窄屏实锤）；校准只在拖拽起点一次＋视口 resize 补（v0.3.25）。
  var lsGet = function (k) { try { return ((window.parent && window.parent.localStorage) ? window.parent.localStorage : window.localStorage).getItem(k); } catch (e) { return null; } };
  var lsSet = function (k, v) { try { ((window.parent && window.parent.localStorage) ? window.parent.localStorage : window.localStorage).setItem(k, v); } catch (e) {} };
  // ── 拖动系统（参考卡模式：handle 上挂指针事件，位移>6px 判拖、否则合成 tap） ──
  var CAL = { ox: 0, oy: 0, sx: 1, sy: 1 };
  function recalib() {
    try {
      var probe = topDoc.createElement('div');
      probe.style.cssText = 'position:fixed;left:0;top:0;width:100px;height:100px;pointer-events:none;visibility:hidden;';
      topDoc.body.appendChild(probe);
      var r = probe.getBoundingClientRect();
      probe.remove();
      CAL = { ox: r.left, oy: r.top, sx: (r.width / 100) || 1, sy: (r.height / 100) || 1 };
    } catch (e) {}
  }
  // v0.3.25（三席联审 J13）：校准从「每个 pointermove 一次」改为「拖拽起点一次＋视口 resize 补校准」——
  // 旧版 move 事件里建删 DOM 探针＝每次移动强制回流，高轮询鼠标一秒上千次，拖拽发涩
  if (topWin.visualViewport) topWin.visualViewport.addEventListener('resize', function () { recalib(); });
  function vpW() { return (topWin.visualViewport && topWin.visualViewport.width) || topWin.innerWidth; }
  function vpH() { return (topWin.visualViewport && topWin.visualViewport.height) || topWin.innerHeight; }
  function setClientPos(el, cx, cy) { el.style.right = 'auto'; el.style.bottom = 'auto'; el.style.left = ((cx - CAL.ox) / CAL.sx) + 'px'; el.style.top = ((cy - CAL.oy) / CAL.sy) + 'px'; }
  // v0.3.22（真机 390px 窄屏实测翻车）：旧夹持按固定 64px 余量算右/下边界——那是按 52px 悬浮球
  // 调的；面板 367px 宽时左上角最多只能夹到 vpW−64，右半截 303px 全挂在屏外（同浏览器从宽窗口
  // 缩窄必踩）。改为按元素自身宽高夹持：任何元素都以「整体留在屏内（留 8px 边距）」为界，
  // 悬浮球行为不变（52px 与旧 64px 余量几乎重合）。
  function clampXY(x, y, el, margin) {
    var w = (el && el.offsetWidth) || (margin || 64);
    var h = (el && el.offsetHeight) || (margin || 64);
    return { x: Math.max(8, Math.min(x, vpW() - w - 8)), y: Math.max(8, Math.min(y, vpH() - h - 8)) };
  }
  function loadPos(key) { try { var s = lsGet(key); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function savePos(key, x, y) { try { lsSet(key, JSON.stringify({ x: x, y: y })); } catch (e) {} }
  function applyPos(el, key, defFn) {
    recalib();
    var pos = loadPos(key);
    if (pos) { var c = clampXY(pos.x, pos.y, el); setClientPos(el, c.x, c.y); return; }
    defFn();
  }
  // v0.3.1 修复：pointerdown 即 setPointerCapture 会把后续 click 重定向到捕获容器，
  // 面板内部所有子元素的原生 click 监听全部落空（v0.2.5 悬浮窗同坑复发；真机真实点击复现）。
  // 方案：完全不使用指针捕获——手势跟踪挂 document（按 pointerId 过滤，任何元素下都能收到
  // move/up，不依赖指针停留在手柄上）；按下时仅登记待定手势且不 preventDefault，保住子元素
  // click 与输入框 focus；位移越过 6px 才判定为拖拽，未越阈值抬起按 tap 合成（仅 FAB 用）；
  // 拖拽/合成后吞掉跟随 click 防误触。gate：面板只允许从标题栏发起拖拽（保住列表滚动与内部交互）。
  function makeDraggable(el, handle, storeKey, onTap, gate) {
    var g = null; // 待定手势 {pid, sx, sy, ox, oy, moved}
    var suppress = null;
    function armSuppress() {
      if (suppress) return;
      suppress = function (ev) { ev.stopPropagation(); ev.preventDefault(); };
      handle.addEventListener('click', suppress, { capture: true, once: true });
      setTimeout(function () {
        if (suppress) { handle.removeEventListener('click', suppress, { capture: true }); suppress = null; }
      }, 350);
    }
    handle.addEventListener('pointerdown', function (e) {
      // v0.3.25（三席联审 J17）：零捕获＋document 级跟踪的代价——指针在窗口外松手时 pointerup
      // 不入 DOC，旧手势卡死会拒绝一切新拖拽。新指针按下且 pid 不同＝旧手势已死，接管。
      if (g) { if (g.pid === e.pointerId) return; g = null; }
      if (gate && !(e.target && e.target.closest && e.target.closest(gate))) return;
      var r = el.getBoundingClientRect();
      g = { pid: e.pointerId, sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top, moved: false };
      // 此刻意不捕获、不 preventDefault：保住子元素 click 与输入框 focus
    });
    topDoc.addEventListener('pointermove', function (e) {
      if (!g || e.pointerId !== g.pid) return;
      var dx = e.clientX - g.sx, dy = e.clientY - g.sy;
      if (!g.moved && Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (!g.moved) recalib(); // v0.3.25（J13）：校准只在拖拽起点做一次，move 循环用缓存
      g.moved = true;
      var c = clampXY(g.ox + dx, g.oy + dy, el);
      setClientPos(el, c.x, c.y);
      e.preventDefault();
    }, true);
    function up(e) {
      if (!g || e.pointerId !== g.pid) return;
      var wasMoved = g.moved, tap = !wasMoved && onTap;
      var t = e.target;
      g = null;
      if (wasMoved) {
        recalib();
        var r = el.getBoundingClientRect();
        savePos(storeKey, r.left, r.top);
        armSuppress();
      } else if (tap && !(t && t.closest && t.closest('button, input, textarea, select, [data-tab], [data-conv], #piaotiao-close, #piaotiao-back, #piaotiao-sendall, #piaotiao-queue'))) {
        armSuppress();
        onTap(e);
      }
    }
    topDoc.addEventListener('pointerup', up, true);
    topDoc.addEventListener('pointercancel', up, true);
  }


  makeDraggable(fab, fab, 'mmFabPos', function () {
    if (root.style.display === 'flex') { 收起(); } else { root.style.display = 'flex'; 回桌面(); fill全部(); }
  });
  applyPos(fab, 'mmFabPos', function () { }); // 启动回放记忆位置（无记忆＝CSS 默认）

  // —— 移动端锚定模式（v0.2.0）：根元素被 transform/perspective 变换时，fixed 的包含块被改写 →
  // 改挂 absolute（ST 移动端 body 是全屏 fixed 盒，absolute 锚定视口正确）。启动＋窗口变化时重判。
  function 同步锚定模式() {
    try {
      const cs = (topWin.getComputedStyle || getComputedStyle)(topDoc.documentElement);
      const 根被变换 = (cs.transform && cs.transform !== 'none') || (cs.perspective && cs.perspective !== 'none');
      const 用绝对 = !!根被变换;
      fab.classList.toggle('mm-anchor-abs', 用绝对);
      root.classList.toggle('mm-anchor-abs', 用绝对);
      return 用绝对;
    } catch (_) { return false; }
  }
  topWin.__mm锚定 = 同步锚定模式();
  try { topWin.addEventListener('resize', 同步锚定模式); topWin.addEventListener('orientationchange', 同步锚定模式); } catch (_) { }
  // v0.2.41：窗口缩窄/旋转后把面板整体夹回视口，防拖出屏外后无入口
  const 面板夹回 = () => { try { if (!root || !root.isConnected) return; const l = parseFloat(root.style.left), t0 = parseFloat(root.style.top); if (isFinite(l) && isFinite(t0)) { const c = clampXY(l, t0, root, 8); root.style.left = c.x + 'px'; root.style.top = c.y + 'px'; } } catch (_) { } };
  try { topWin.addEventListener('resize', 面板夹回); topWin.addEventListener('orientationchange', 面板夹回); } catch (_) { }

  // ---------- 导航 ----------
  const headBk = root.querySelector('#mmPhAppbar .bk');
  const headTitle = root.querySelector('#mmPhTitle');
  const desktop = root.querySelector('#mmDesktop');
  const appbar = root.querySelector('#mmPhAppbar');
  const 桌面组件 = [root.querySelector('#mmPhWidget'), root.querySelector('#mmPhWorldWg'), root.querySelector('#mmPhFightbar'), root.querySelector('#mmPhGameClock'), root.querySelector('#mmPhClockAdj')];
  const 时钟条开 = { v: false };
  const 组件显隐 = show => { for (const w of 桌面组件) if (w) w.style.display = show ? ((w.id === 'mmPhFightbar' || w.id === 'mmPhGameClock') ? 'flex' : (w.id === 'mmPhClockAdj' ? (时钟条开.v ? 'flex' : 'none') : 'block')) : 'none'; };
  let 当前app = '';
  function 开app(app) {
    当前app = app;
    desktop.style.display = 'none';
    组件显隐(false); // 桌面组件（速览/世界/战况条）只属于桌面，App 页内不跟随
    appbar.style.display = 'flex';
    for (const pg of root.querySelectorAll('.mm-app')) pg.classList.toggle('on', pg.getAttribute('data-ph-page') === app);
    headBk.style.display = 'inline-block';
    const info = APPS.find(a => a[0] === app);
    headTitle.textContent = info ? info[2] : app; // v3：现代应用栏只放名字（图标已 SVG 化）
    root.querySelector('#mmPhoneScreen').scrollTop = 0;
    if (app === 'persona') { fill人物(); fill日志(); } // 日志并入人物页
    else if (app === 'events') { fill容器(); fill世界(); } // 世界详情两行（一览/偏移）在事件页
    else if (app === 'settings') { fill容器(); fill加点区(); fill偏好(); } // 成长数字首开填充（加点并入设置页）＋手机偏好
    else if (app === 'chat') { fill聊天(); } // v3.53c 聊天页（线程由 fill聊天 实读）
    else if (app === 'messages') { fill消息(); } // v4.10 收件箱
    else if (app === 'schedule') { fill日程(); } // v4.10 日程
    else fill容器(); // bag/contacts：懒渲染全容器（渲染变量管理一次过）
  }
  function 回桌面() {
    当前app = '';
    for (const pg of root.querySelectorAll('.mm-app')) pg.classList.remove('on');
    desktop.style.display = 'grid';
    组件显隐(true);
    appbar.style.display = 'none';
    headBk.style.display = 'none';
    headTitle.textContent = '漫威 · 手机';
    fill人物(); fill世界(); fill战斗(); // 桌面三组件刷新（回桌面必经路径）
  }
  topDoc.addEventListener('click', ev => {
    if (!root || !root.isConnected) return; // v0.2.32 同上守卫
    const t = ev.target && ev.target.closest ? ev.target.closest('[data-ph-app]') : null;
    if (t) { 开app(t.getAttribute('data-ph-app')); }
  });

  // ---------- 手机自有动作（data-ph-a） ----------
  const clickListener = ev => {
    try {
      if (!root || !root.isConnected) return; // v0.2.17：旧实例监听器空转（重建后旧闭包挂主文档捕获态＝一次点击双实例各拨一次钟，+120 分实锤）
      const b = ev.target && ev.target.closest ? ev.target.closest('[data-ph-a]') : null;
      if (!b) return;
      topWin.__mmPhone调试 = topWin.__mmPhone调试 || { 收到: 0 };
      topWin.__mmPhone调试.收到 = (topWin.__mmPhone调试.收到 || 0) + 1;
      const a = b.getAttribute('data-ph-a');
      const 桥 = topWin.__mmPhone桥;
      if (桥 && 桥.本卡 && !桥.本卡()) { try { topWin.toastr ? topWin.toastr.info('切到「漫威大世界」后再打开手机。', '漫威 · 手机') : 0; } catch (_) { } return; }
      if (a === 'ph-toggle') { root.style.display === 'flex' ? 收起() : (root.style.display = 'flex', 回桌面(), fill全部()); }
      else if (a === 'ph-close') { 收起(); }
      else if (a === 'ph-home' || a === 'ph-gohome') { 回桌面(); } // ph-gohome＝底部 Home 条（避免与导航栏返回键同名，探针选择器保持唯一命中）
      else if (a === 'ph-open') { 开app(b.getAttribute('data-ph-tgt') || ''); } // 桌面小组件点开（角色速览→人物／世界速览→事件）
      else if (a === 'ph-open-res') { // 角色速览资源条 → 设置页资源设值节（开页后锚点滚动；两段式——异步填充会改变上方布局，第二滚校正）
        开app('settings');
        const goRes = () => { const t = topDoc.getElementById('mmPhResAnchor'); if (t && t.scrollIntoView) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
        setTimeout(goRes, 700);
        setTimeout(goRes, 1500);
      }
      else if (a === 'ph-refresh') { 当前app ? 开app(当前app) : fill全部(); }
      else if (a === 'ph-chat') { 开聊天页(b.getAttribute('data-ph-k') || ''); } // v3.53c 联系人卡「私聊」入口
      else if (a === 'ph-chatsend') { 发私信流程(); }
      else if (a === 'sched-add') { const d = topDoc.getElementById('mmSchedD'), t = topDoc.getElementById('mmSchedT'); const dv = ((d && d.value) || '').trim() || '待定', tv = ((t && t.value) || '').trim(); if (!tv) { try { topWin.toastr ? topWin.toastr.info('先写要做什么。', '漫威 · 日程') : 0; } catch (_) { } return; } Promise.resolve(桥.日程增(dv, tv, '', '手动')).then(r => { if (r && r.err) { try { topWin.toastr ? topWin.toastr.warning(r.err, '漫威 · 日程') : 0; } catch (_) { } } if (d) d.value = ''; if (t) t.value = ''; fill日程(); }); }
      else if (a === 'sched-del') { Promise.resolve(桥.日程操作('del', b.getAttribute('data-i'))).then(() => fill日程()); }
      else if (a === 'sched-done') { Promise.resolve(桥.日程操作('done', b.getAttribute('data-i'))).then(() => fill日程()); }
      else if (a === 'sched-edit') { 日程编辑中 = Number(b.getAttribute('data-i')); fill日程(); }
      else if (a === 'sched-save') { const i = b.getAttribute('data-i'); const d = topDoc.getElementById('mmSeD' + i), t = topDoc.getElementById('mmSeT' + i); Promise.resolve(桥.日程操作('edit', i, d && d.value, t && t.value)).then(() => { 日程编辑中 = -1; fill日程(); }); }
      else if (a === 'pref-pm') { const k = b.getAttribute('data-k'); Promise.resolve(桥.写偏好(k, undefined)).then(() => { fill偏好(); try { topWin.toastr ? topWin.toastr.success('主动消息：' + k, '漫威 · 手机') : 0; } catch (_) { } }); }
      else if (a === 'pref-cal') { Promise.resolve(桥.读偏好()).then(p => 桥.写偏好(p.pm, b.getAttribute('data-k') === '1')).then(() => fill偏好()); }
      else if (a === 'pref-arc') { Promise.resolve(桥.读偏好()).then(p => 桥.写偏好(undefined, undefined, b.getAttribute('data-k') === '1')).then(() => fill偏好()); }
      else if (a === 'pref-aifill') { Promise.resolve(桥.读偏好()).then(p => 桥.写偏好(undefined, undefined, undefined, b.getAttribute('data-k'))).then(() => fill偏好()); }
      else if (a === 'pref-aifill-note') { try { topWin.toastr ? topWin.toastr.info('跟随酒馆＝帮填走酒馆生成管线（经过你的预设路由），会消耗正文模型配额；独立 API＝帮填单独调用，不进预设。', '漫威 · 帮填') : 0; } catch (_) { } }
      else if (a === 'ph-plus') { const m = topDoc.getElementById('mmPhMedMenu'); if (m) m.style.display = m.style.display === 'block' ? 'none' : 'block'; }
      else if (a === 'ph-med') {
        const t2 = b.getAttribute('data-t');
        if (t2 === '约对方') { // v0.2.33 方案B：一键引导——不展开类型，直接引导玩家用自然语言约
          const m0 = topDoc.getElementById('mmPhMedMenu'); if (m0) m0.style.display = 'none';
          const 输0 = topDoc.getElementById('mmPhChatIn');
          if (输0) { 输0.placeholder = '直接说就行，比如：周六下午来修车铺取货，我请你喝一杯'; 输0.focus(); }
          try { topWin.toastr ? topWin.toastr.info('直接打出来——对方按好感决定答不答应；说定了时间会自动记进日程。', '漫威 · 约对方') : 0; } catch (_) { }
          return;
        }
        for (const pk of topDoc.querySelectorAll('#mmPhMedMenu .mm-medpick')) pk.classList.toggle('sel', pk.getAttribute('data-t') === t2);
      }
      else if (a === 'ph-med-send') {
        const 类型 = (topDoc.querySelector('#mmPhMedMenu .mm-medpick.sel') || {}).getAttribute ? topDoc.querySelector('#mmPhMedMenu .mm-medpick.sel').getAttribute('data-t') : '';
        const 描述 = ((topDoc.getElementById('mmPhMedDesc') || {}).value || '').trim();
        if (!类型 || !描述) { try { topWin.toastr ? topWin.toastr.info('先选图片／视频，再写一句内容说明。', '漫威 · 私信') : 0; } catch (_) { } return; }
        if (!当前聊天名) return;
        待发读().then(async 待 => {
          (待[当前聊天名] = 待[当前聊天名] || []).push({ t: '[' + 类型 + '：' + 描述 + ']', m: 类型 });
          待发缓存 = 待; await 待发存();
          const menu = topDoc.getElementById('mmPhMedMenu'); if (menu) menu.style.display = 'none';
          const d = topDoc.getElementById('mmPhMedDesc'); if (d) d.value = '';
          fill聊天();
          try { topWin.toastr ? topWin.toastr.info('媒体已放入待发（' + (待[当前聊天名] || []).length + ' 条）——回「消息」页点「确定发送」', '漫威 · 私信') : 0; } catch (_) { }
        });
      }
      else if (a === 'sendall') { 确定发送(b).catch(e => { try { topWin.toastr ? topWin.toastr.warning('发送失败：' + String(e && e.message || e).slice(0, 80) + '（已放回待发）', '漫威 · 私信') : 0; } catch (_) { } }); } // v0.2.36：传入被点元素——闭包 topDoc 与可见面板可能不同步（双实例重建时序，烟雾实锤），用被点元素保证换文案命中可见横幅
      else if (a === 'pend-del') { const i = Number(b.getAttribute('data-i')); const 名 = 当前聊天名; 待发读().then(待 => { const 行 = 待[名] || []; if (行[i]) { 行.splice(i, 1); if (!行.length) delete 待[名]; 待发缓存 = 待; 待发存(); } fill聊天(); }); }
      else if (a === 'clock-adj') { 时钟条开.v = !时钟条开.v; const adj = topDoc.getElementById('mmPhClockAdj'); if (adj) adj.style.display = 时钟条开.v ? 'flex' : 'none'; }
      else if (a === 'clock-add') { const k = Number(b.getAttribute('data-k')) || 0; if (!k) return; if (!桥 || !桥.拨时钟) { try { topWin.toastr ? topWin.toastr.warning('引擎桥未就绪，稍后再试。', '漫威 · 改时间') : 0; } catch (_) { } return; } Promise.resolve(桥.拨时钟(k >= 1440 ? { 加天: k / 1440 } : { 加分: k })).then(r => { fill世界(); if (r && r.err) { try { topWin.toastr ? topWin.toastr.warning(r.err, '漫威 · 改时间') : 0; } catch (_) { } return; } try { topWin.toastr ? topWin.toastr.success('游戏时间已改为 ' + ((r && r.显示) || '?'), '漫威 · 改时间') : 0; } catch (_) { } }); }
    } catch (e) { console.warn(TAG, 'click 处理', e); }
  };
  function 收起() { root.style.display = 'none'; }
  topDoc.addEventListener('click', clickListener, true); // 捕获态：免疫中间层 stopPropagation
  topWin.__mmPhone调试 = { topDoc同源: topDoc === topWin.document, 收到: 0, 重挂: () => topDoc.addEventListener('click', clickListener, true) };

  // ---------- v3.53c 聊天页 ----------
  let 当前聊天名 = '';
  let 聊天发送中 = false;
  function 开聊天页(名) {
    当前聊天名 = String(名 || '').trim();
    if (!当前聊天名) return;
    开app('chat');
    headTitle.textContent = 当前聊天名;
    try { const 桥2 = topWin.__mmPhone桥; if (桥2 && 桥2.读私信) Promise.resolve(桥2.读私信(当前聊天名)).then(r2 => 已读写(当前聊天名, ((r2 && r2.线程) || []).length)).then(() => 刷角标()).catch(() => { }); } catch (_) { }
  }
  function fill聊天() {
    if (!topDoc.body.contains(root)) return; // v0.2.12：旧实例闭包（root 已被新实例重建移除）不再渲染——双实例双追加根源
    const 桥 = topWin.__mmPhone桥;
    const 线程盒 = topDoc.getElementById('mmPhThread');
    if (!线程盒 || !桥 || !当前聊天名) return;
    const sc0 = topDoc.getElementById('mmPhoneScreen');
    const 旧滚 = sc0 ? sc0.scrollTop : 0;
    const 在底 = sc0 ? (sc0.scrollHeight - sc0.scrollTop - sc0.clientHeight < 40) : true;
    Promise.resolve(桥.读私信(当前聊天名)).then(r => {
      const 线 = (r && r.线程) || [];
      线程盒.innerHTML = 线.length ? 线.map(x => {
        if (x.s === '系') return '<div class="mm-bub sys">' + esc(x.t) + '</div>';
        if (x.m) return '<div class="mm-med"><div class="mk">' + (x.m === '图片' ? '📷 图片' : '🎬 视频') + '</div><div class="md">' + esc(x.t) + '</div></div>';
        const 类 = x.s === '我' ? 'me' : 'ta';
        const 文 = String(x.t || '').replace(/<好感\s*[|｜]?\s*[+-]?\d+\s*>/g, '').replace(/<约定\s*[|｜][^>]*>/g, '').replace(/<(图片|视频)\s*[|｜][^>]*>/g, '').trim(); // 渲染兜底剥标记
        const 前缀 = x.k ? '<div style="font-size:9.5px;color:rgba(255,255,255,.55);margin-bottom:2px">✉ ' + esc(x.k) + '邀约</div>' : '';
        return '<div class="mm-bub ' + 类 + '">' + 前缀 + esc(文 || x.t) + '</div>';
      }).join('') : '<span style="color:#6e6c68;font-size:11px">（还没有对话——发第一条私信）</span>';
      // v0.2.12 待发气泡（渲染层追加，不入线程真源；先异步装载再渲染；渲染序号防旧回调双追加）
      const 序 = ++待发渲染序;
      待发读().then(待 => {
        if (序 !== 待发渲染序) return; // 已有更新的一次渲染＝本回调作废
        const 待行 = (待[当前聊天名]) || [];
        if (!待行.length) return;
        const 空 = 线程盒.querySelector('span'); if (空 && 空.textContent.includes('还没有对话')) 空.remove();
        线程盒.querySelectorAll('.mm-pend, [data-mm-pendhint]').forEach(x => x.remove()); // 双保险：追加前清旧待发块（双闭包场景幂等）
        线程盒.insertAdjacentHTML('beforeend', 待行.map((x, i) => '<div class="mm-bub me mm-pend"><div class="mm-pendtag">✍️ 待发' + (x.m ? ' · ' + (x.m === '图片' ? '📷' : '🎬') : '') + '</div>' + esc(String(x.t)) + '<span tabindex="0" role="button" class="mm-pendx" data-ph-a="pend-del" data-i="' + i + '" title="撤回">✕</span></div>').join('') + '<div class="mm-hint" data-mm-pendhint>有 ' + 待行.length + ' 条待发——回「消息」页点「确定发送」一次性发出。</div>'); // v0.2.24 媒体待发带 📷/🎬 标
        const sc3 = root.querySelector('#mmPhoneScreen'); if (sc3 && 在底) sc3.scrollTop = sc3.scrollHeight;
      }).catch(() => { });
      const sc = root.querySelector('#mmPhoneScreen'); if (sc) sc.scrollTop = 在底 ? sc.scrollHeight : 旧滚;
      const 输 = topDoc.getElementById('mmPhChatIn');
      if (输入占位更新) 输入占位更新();
    }).catch(e => console.warn(TAG, '读私信', e));
  }
  function 输入占位更新() {
    const 输 = topDoc.getElementById('mmPhChatIn');
    if (!输) return;
    const 桥 = topWin.__mmPhone桥;
    输.placeholder = (桥 && 桥.私信生成中 && 桥.私信生成中()) ? '对方正在回复…' : '输入私信…（Enter 发送）';
  }
  function 发私信流程() {
    // v0.2.12 待发队列制（批条 outbox 同构）：发送＝入队，不立即调 API——
    // 多条合成一次请求（省配额/限速不卡）＋发出前可撤回改错＋没配 API 消息安全留在箱里
    const 输 = topDoc.getElementById('mmPhChatIn');
    if (!当前聊天名) return;
    const 文 = (输 && 输.value ? 输.value : '').trim();
    if (!文) return;
    const 邀约 = /^「[^」]+」——/.test(文) ? 文.match(/^「([^」]+)」/)[1] : '';
    待发读().then(待 => {
      (待[当前聊天名] = 待[当前聊天名] || []).push({ t: 文, k: 邀约 || '' });
      待发缓存 = 待;
      if (输) 输.value = '';
      待发存();
      fill聊天();
      try { topWin.toastr ? topWin.toastr.info('已放入待发（' + (待[当前聊天名] || []).length + ' 条）——回「消息」页点「确定发送」', '漫威 · 私信') : 0; } catch (_) { }
    });
  }
  // ---------- v0.2.12 待发箱（批条 outbox 同构） ----------
  let 待发缓存 = null; let 待发缓存键 = '';
  const 待发键 = () => 'mmOutbox:' + ((topWin.SillyTavern && topWin.SillyTavern.getContext().chatId) || 'default');
  async function 待发读() {
    const 键 = 待发键();
    if (待发缓存 && 待发缓存键 === 键) return 待发缓存;
    try { 待发缓存 = JSON.parse(topWin.localStorage.getItem(键) || '{}') || {}; } catch (_) { 待发缓存 = {}; }
    待发缓存键 = 键;
    return 待发缓存;
  }
  async function 待发存() {
    try { topWin.localStorage.setItem(待发键(), JSON.stringify(待发缓存 || {})); } catch (_) { }
  }
  // ---------- 已读记号（同 localStorage 按档键；未读＝线长−已读，面板侧算） ----------
  const 已读键 = () => 'mmRead:' + ((topWin.SillyTavern && topWin.SillyTavern.getContext().chatId) || 'default');
  let 已读缓存 = null; let 已读缓存键 = '';
  async function 已读写(名, 线长) {
    const 键 = 已读键();
    if (!已读缓存 || 已读缓存键 !== 键) { try { 已读缓存 = JSON.parse(topWin.localStorage.getItem(键) || '{}') || {}; } catch (_) { 已读缓存 = {}; } 已读缓存键 = 键; }
    已读缓存[名] = 线长;
    try { topWin.localStorage.setItem(键, JSON.stringify(已读缓存)); } catch (_) { }
  }
  async function 已读值() {
    const 键 = 已读键();
    if (!已读缓存 || 已读缓存键 !== 键) { try { 已读缓存 = JSON.parse(topWin.localStorage.getItem(键) || '{}') || {}; } catch (_) { 已读缓存 = {}; } 已读缓存键 = 键; }
    return 已读缓存;
  }
  let 待发渲染序 = 0;
  let 群发中 = false;
  async function 确定发送(横0传入) {
    if (群发中 || topWin.__mmPhone群发中) { try { topWin.toastr ? topWin.toastr.info('正在发送…', '漫威 · 私信') : 0; } catch (_) { } return; } // v0.2.37：重入闸读全局标志——双实例各自闭包旗＝两边各发一遍（军规131 面板层变体实锤）
    const 桥 = topWin.__mmPhone桥;
    if (!桥 || !桥.发私信) { try { topWin.toastr ? topWin.toastr.warning('手机引擎还没就绪——等几秒再点，或把面板收起重开。', '漫威 · 私信') : 0; } catch (_) { } return; } // v0.2.34：静默 return 改提示（修复②）
    const 待 = await 待发读();
    const 名单 = Object.keys(待).filter(k => (待[k] || []).length);
    if (!名单.length) { try { topWin.toastr ? topWin.toastr.info('队列为空', '漫威 · 私信') : 0; } catch (_) { } return; }
    群发中 = true; topWin.__mmPhone群发中 = true; // v0.2.37：双实例共享发送态
    try { const 横0 = 横0传入 || topDoc.querySelector('#mmPhInbox [data-ph-a="sendall"]'); if (横0 && 横0.isConnected) { const 徽 = 横0.querySelector('span'); 横0.innerHTML = (徽 ? 徽.outerHTML : '') + '📨 发送中…（限速排队，别急着再点）'; } else { try { fill消息(); } catch (_) { } } } catch (_) { } // v0.2.36：优先被点元素＋ isConnected 校验，失效回退 fill消息
    try { fill消息(); } catch (_) { }
    try {
    let 成功 = 0; const 失败 = [];
    for (const 名 of 名单) {
      const 行 = 待[名];
      const 合并 = 行.map(x => x.t).join('\n');
      const k0 = (行.find(x => x.k) || {}).k || '';
      let r = null;
      try { r = await Promise.race([Promise.resolve(桥.发私信(名, 合并, k0)), new Promise(res => setTimeout(() => res({ err: '发送超时（150 秒无响应，状态未知——先看线程末尾是否已写入，再决定是否重发）' }), 150000))]); } catch (eT) { r = { err: String(eT && eT.message || eT).slice(0, 80) }; } // v0.2.39：TT 链路挂起兜底——锁必释放
      if (r && r.err) { 失败.push(名); continue; } // M18：失败原样留在箱里，绝不静默吞
      delete 待[名]; 成功++;
      if (当前app === 'chat' && 当前聊天名 === 名) fill聊天();
    }
    待发缓存 = 待; await 待发存();
    } finally { 群发中 = false; topWin.__mmPhone群发中 = false; } // v0.2.37：全局态同步释放
    fill消息(); fill聊天(); 刷角标();
    try { topWin.toastr ? topWin.toastr[失败.length ? 'warning' : 'success'](失败.length ? '已发 ' + 成功 + ' 人；失败（已放回待发）：' + 失败.join('、') : '📨 已发出，等他们回复…', '漫威 · 私信') : 0; } catch (_) { }
  }
  // Enter 发送（Shift+Enter 换行）
  topDoc.addEventListener('keydown', ev => {
    if (!root || !root.isConnected) return; // v0.2.32：旧实例监听器空转（同 clickListener v0.2.17 家族——重建后双入队实锤）
    if (ev.key !== 'Enter' || ev.shiftKey) return;
    if (ev.isComposing || ev.keyCode === 229) return; // v0.2.41：中文输入法选词回车不发送
    const 输 = ev.target && ev.target.id === 'mmPhChatIn' ? ev.target : null;
    if (!输 || 当前app !== 'chat') return;
    ev.preventDefault();
    发私信流程();
  });
  // v0.2.41：面板自产控件与 App 瓦片的键盘激活（Enter/Space）
  topDoc.addEventListener('keydown', ev => {
    if (!root || !root.isConnected) return;
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    if (ev.target && ev.target.tagName === 'TEXTAREA') return;
    const el = ev.target && ev.target.closest ? ev.target.closest('[data-ph-a],[data-ph-app]') : null;
    if (!el) return;
    ev.preventDefault();
    el.click();
  });
  function 打开() { root.style.display = 'flex'; 回桌面(); fill全部(); }
  function fill全部() {
    fill人物();
    fill世界();
    fill战斗();
    fill日志();
    fill加点区();
    fill容器();
    fill消息();
    fill日程();
    fill偏好();
  }

  // ---------- v4.10 收件箱／日程／偏好 ----------
  async function 刷角标() {
    const 桥 = topWin.__mmPhone桥;
    if (!桥 || !桥.读私信总览) return;
    try {
      const r = await 桥.读私信总览();
      const 已读 = await 已读值();
      const 未读总 = ((r && r.rows) || []).reduce((a, x) => a + Math.max(0, (x.线长 || 0) - (Number(已读[x.名]) || 0)), 0);
      const mb = topDoc.getElementById('mmBdg-messages'); if (mb) { mb.style.display = 未读总 ? 'flex' : 'none'; mb.textContent = String(未读总); }
      const fb = topDoc.getElementById('mmPhFabBdg'); if (fb) { fb.style.display = 未读总 ? 'flex' : 'none'; fb.textContent = String(未读总); }
      if (桥.读日程) { const sc = await 桥.读日程(); const 逾 = ((sc && sc.表) || []).filter(x => x && x.s === '逾期').length; const sb = topDoc.getElementById('mmBdg-schedule'); if (sb) { sb.style.display = 逾 ? 'flex' : 'none'; sb.textContent = String(逾); } }
      if (当前app === 'chat' && !聊天发送中 && 当前聊天名) fill聊天(); // v4.10：NPC 主动消息落线程时，开着聊天页也实时刷出
    } catch (e) { console.warn(TAG, '角标', e); }
  }
  topWin.__mmPhone刷角标 = 刷角标;
  function fill消息() {
    const 桥 = topWin.__mmPhone桥; const 盒 = topDoc.getElementById('mmPhInbox');
    if (!桥 || !盒 || !桥.读私信总览) return;
    // v0.2.37：横幅文案读全局发送态——任一实例在发都显示「发送中…」
    Promise.all([Promise.resolve(桥.读私信总览()), 待发读(), Promise.resolve(topWin.__mmPhone群发中 === true || 群发中), 已读值()]).then(([r, 待, 群发, 已读]) => {
      const rows = (r && r.rows) || [];
      rows.forEach(x => { x.未读 = Math.max(0, (x.线长 || 0) - (Number(已读[x.名]) || 0)); });
      const 待条数 = Object.keys(待).reduce((a, k) => a + (待[k] || []).length, 0);
      const 横幅 = 待条数 ? '<div tabindex="0" role="button" data-ph-a="sendall" style="display:flex;align-items:center;gap:10px;margin:6px 0;padding:11px 14px;background:linear-gradient(160deg,#ffd75e,#f8c830);color:#0a0f1c;font-weight:800;font-size:13px;cursor:pointer;clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px)"><span style="background:#0a0f1c;color:#f8c830;border-radius:9px;min-width:20px;text-align:center;padding:2px 6px;font-size:12px;font-variant-numeric:tabular-nums">' + 待条数 + '</span>' + (群发 ? '📨 发送中…' : '📨 确定发送，等他们回复') + '</div>' : '';
      盒.innerHTML = 横幅 + (rows.length || 待条数 ? rows.map(x => {
        const 末 = x.末 || {};
        const 待N = ((待[x.名] || []).length) || 0;
        const 预 = 待N ? '' : (末.m ? (末.m === '图片' ? '📷 发来一张图片' : '🎬 发来一段视频') : String(末.t || '').replace(/<好感\s*[|｜]?\s*[+-]?\d+\s*>/g, '').replace(/<约定\s*[|｜][^>]*>/g, ''));
        const 待段 = 待N ? '<span style="color:#f8c830;font-weight:800;">✍️ 待发' + 待N + '条 </span>' : '';
        const 时间 = x.ts ? new Date(x.ts).toTimeString().slice(0, 5) : '';
        return '<div class="mm-inrow" data-ph-a="ph-chat" data-ph-k="' + esc(x.名) + '"><span class="av">' + esc(x.名.slice(0, 1)) + '</span><span class="pv"><b>' + esc(x.名) + '</b>' + 待段 + esc((预 || (待N ? '…' : '')).slice(0, 30)) + '</span>' + (x.未读 ? '<span class="dot">' + x.未读 + '</span>' : '') + '<span class="tm">' + 时间 + '</span></div>';
      }).join('') : '<span style="color:#6e6c68;font-size:11px">（还没有私信往来——去联系人页点「私聊」）</span>');
      刷角标();
    }).catch(e => console.warn(TAG, 'fill消息', e));
  }
  let 日程编辑中 = -1;
  function fill日程() {
    const 桥 = topWin.__mmPhone桥; const 盒 = topDoc.getElementById('mmPhSched');
    if (!桥 || !盒 || !桥.读日程) return;
    Promise.resolve(桥.日程巡检 ? 桥.日程巡检() : null).catch(() => { });
    Promise.resolve(桥.读日程()).then(r => {
      const 表 = (r && r.表) || [];
      const 行 = x => {
        if (日程编辑中 === x.i) return '<div class="mm-scrow"><input id="mmSeD' + x.i + '" value="' + esc(x.d) + '" style="flex:0 1 96px;min-width:0;background:#0d1220;border:1px solid rgba(255,255,255,.14);color:#eef2f8;font-size:11px;padding:5px 7px"><input id="mmSeT' + x.i + '" value="' + esc(x.t) + '" style="flex:1 1 110px;min-width:0;background:#0d1220;border:1px solid rgba(255,255,255,.14);color:#eef2f8;font-size:11px;padding:5px 7px"><span tabindex="0" role="button" class="mm-btn" data-ph-a="sched-save" data-i="' + x.i + '" style="min-width:34px;padding:0 8px">保存</span></div>';
        const 源 = x.src === '约定' ? '（聊天约定）' : x.src === '任务' ? '（来自事件）' : x.src === '手动' ? '（手动）' : '';
        return '<div class="mm-scrow' + (x.s === '逾期' ? ' over' : '') + (x.s === '完成' ? ' done' : '') + '"><span class="scmain"><span class="sd">' + esc(x.d || '待定') + '</span>' + esc(x.t) + (x.w ? ' <span class="who">·' + esc(x.w) + '</span>' : '') + ' <span class="who">' + 源 + '</span></span>'
          + '<span class="scbtns"><span tabindex="0" role="button" class="mm-btn" data-ph-a="sched-edit" data-i="' + x.i + '" style="min-width:30px;padding:0 8px">改</span>'
          + '<span tabindex="0" role="button" class="mm-btn" data-ph-a="sched-done" data-i="' + x.i + '" style="min-width:30px;padding:0 8px">' + (x.s === '完成' ? '恢复' : '完成') + '</span>'
          + '<span tabindex="0" role="button" class="mm-btn" data-ph-a="sched-del" data-i="' + x.i + '" style="min-width:30px;padding:0 8px">删</span></span></div>';
      };
      盒.innerHTML = 表.length ? 表.map((x, i) => 行(Object.assign({}, x, { i }))).join('') : '<span style="color:#6e6c68;font-size:11px">（日程是空的——聊天里说定了的事会自动出现）</span>';
      刷角标();
    }).catch(e => console.warn(TAG, 'fill日程', e));
  }
  function fill偏好() {
    const 桥 = topWin.__mmPhone桥;
    const 段 = topDoc.getElementById('mmPmSeg'), 段2 = topDoc.getElementById('mmCalSeg'), 段3 = topDoc.getElementById('mmArcSeg');
    if (!桥 || !桥.读偏好 || !段 || !段2 || !段3) return;
    Promise.resolve(桥.读偏好()).then(p => {
      段.innerHTML = ['关', '低', '正常'].map(k => '<span tabindex="0" role="button" class="mm-btn' + (p.pm === k ? ' mm-go' : '') + '" data-ph-a="pref-pm" data-k="' + k + '" style="min-width:0;padding:0 12px">' + k + '</span>').join('');
      段2.innerHTML = '<span tabindex="0" role="button" class="mm-btn' + (p.cal ? ' mm-go' : '') + '" data-ph-a="pref-cal" data-k="' + (p.cal ? '0' : '1') + '" style="min-width:0;padding:0 14px">' + (p.cal ? '开' : '关') + '</span>';
      段3.innerHTML = '<span tabindex="0" role="button" class="mm-btn' + (p.autoArc !== false ? ' mm-go' : '') + '" data-ph-a="pref-arc" data-k="' + (p.autoArc !== false ? '0' : '1') + '" style="min-width:0;padding:0 14px">' + (p.autoArc !== false ? '开' : '关') + '</span>';
      const 段4 = topDoc.getElementById('mmFillSeg');
      if (段4) 段4.innerHTML = '<span tabindex="0" role="button" class="mm-btn' + (p.aiFillVia !== '跟随酒馆' ? ' mm-go' : '') + '" data-ph-a="pref-aifill" data-k="独立" style="min-width:0;padding:0 12px">独立 API</span><span tabindex="0" role="button" class="mm-btn' + (p.aiFillVia === '跟随酒馆' ? ' mm-go' : '') + '" data-ph-a="pref-aifill" data-k="跟随酒馆" style="min-width:0;padding:0 12px">跟随酒馆</span>';
    }).catch(e => console.warn(TAG, '偏好', e));
  }
  try { if (topWin.__mmPhBadgeIv) clearInterval(topWin.__mmPhBadgeIv); } catch (_) { } // v0.2.32 旧实例轮询清理（原每次重建累积一个常驻 interval）
  topWin.__mmPhBadgeIv = setInterval(() => { try { if (root.style.display === 'flex') 刷角标(); } catch (_) { } }, 20000);

  // ---------- 各应用填充（数据面＝__mmPhone桥，显示面＝JS 填，不靠宏） ----------
  function fill人物() {
    return _读(st => {
      const 玩 = st.玩家 || {};
      const set = (id, v) => { const el = topDoc.getElementById(id); if (el) el.textContent = v; };
      set('mmPhNm2', 玩.姓名 || '…'); set('mmPhTag2', (玩.身份 || '') + '｜' + (玩.所属源 || ''));
      set('mmPhLv2', 'LV' + (玩.等级 || 1)); set('mmPh能力', 玩.能力组名 || '—');
      // v0.2.0 修正：状态效果在树里可能是数组（含空数组——空数组真值会绕过 || 兜底且串行化为空串）
      // v0.2.3 修正：条目现在多是对象 {名称,描述,持续}——join 直接串成 [object Object]（真机实锤），改为智能取字段
      const 效果文 = e => {
        if (e && typeof e === 'object') {
          const 名 = e.名称 || e.名 || e.name || '';
          const 述 = e.描述 || e.效果 || e.desc || '';
          const 持 = e.持续 || e.期限 || '';
          return (名 ? 名 + '：' : '') + 述 + (持 ? '（持续：' + 持 + '）' : '');
        }
        return String(e);
      };
      const 效果原 = 玩.状态效果;
      const 效果卡字段 = e => {
        if (e && typeof e === 'object') return { 名: e.名称 || e.名 || e.name || '', 述: e.描述 || e.效果 || e.desc || '', 持: e.持续 || e.期限 || '' };
        const str = String(e || '');
        const m = str.match(/^([^：:｜]+)[：:｜](.+)$/);
        return { 名: m ? m[1] : '', 述: m ? m[2] : str, 持: '' };
      };
      const 色v = { 金: '#f8c830', 红: '#e62429', 青: '#58b7d4' };
      const 效果卡 = e => {
        const f = 效果卡字段(e);
        const 负 = /判定\s*-|-[\d]|伤害|流血|毒|衰|弱|惧|裂|痛|灼|冻|晕|哑|盲/.test((f.名 || '') + (f.述 || ''));
        const 正 = /\+[\d]|增益|强化|回复|恢复|加速/.test((f.名 || '') + (f.述 || ''));
        const c = 负 ? 色v.红 : (正 ? 色v.金 : 色v.青);
        return '<div style="position:relative;background:linear-gradient(165deg,rgba(19,26,44,.65),rgba(8,12,22,.75));box-shadow:inset 0 0 0 1px rgba(248,200,48,.14);clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px);padding:10px 12px 10px 16px;margin:5px 0">'
          + '<i style="position:absolute;left:0;top:0;bottom:0;width:3px;background:' + c + '"></i>'
          + '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><b style="color:#f4f6fa;font-size:12px">' + esc(f.名 || '状态') + '</b>'
          + (f.持 ? '<span style="margin-left:auto;font-size:10px;color:#ffd75e;background:rgba(248,200,48,.12);padding:2px 9px;white-space:nowrap">持续：' + esc(f.持) + '</span>' : '')
          + '</div>'
          + (f.述 ? '<div style="color:#9aa3b5;font-size:11px;line-height:1.5;margin-top:3px">' + esc(f.述) + '</div>' : '')
          + '</div>';
      };
      const 效果盒 = topDoc.getElementById('mmPh状态效果');
      if (效果盒) 效果盒.innerHTML = Array.isArray(效果原) ? (效果原.length ? 效果原.map(效果卡).join('') : '<span style="color:#6e6c68;font-size:11px">无</span>') : (效果原 ? 效果卡(效果原) : '<span style="color:#6e6c68;font-size:11px">无</span>');
      set('mmPh来历', 玩.来历 || '（未记录）'); set('mmPh外貌', 玩.外貌 || '（未记录）'); set('mmPh缺点', 玩.性格缺点 || '（未记录）');
      const 条 = (条id, 值id, 值, 上限) => {
        const 上 = Number(上限) || 0, v = Number(值) || 0;
        const el = topDoc.getElementById(条id); if (el) el.style.width = (上 > 0 ? Math.max(0, Math.min(100, v / 上 * 100)) : 0) + '%';
        set(值id, v + '/' + 上);
      };
      条('mmPh血条', 'mmPh血值', 玩.血量, 玩.血量上限);
      条('mmPh蓝条', 'mmPh蓝值', 玩.蓝量, 玩.蓝量上限);
      条('mmPh体条', 'mmPh体值', 玩.体力, 玩.体力上限);
      // v0.2.0 桌面"角色速览"小组件（与人物页同源；回桌面时会重新调 fill人物 刷新）
      const wset = (id, v) => { const el = topDoc.getElementById(id); if (el) el.textContent = v; };
      wset('mmPhWgNm', 玩.姓名 || '…'); wset('mmPhWgLv', 'LV' + (玩.等级 || 1));
      // v0.2.0 成长点角标（>0 金、=0 灰——把"该去设置花点"的引导放桌面）
      const gpN = Number(玩.成长点) || 0;
      const wgGp = topDoc.getElementById('mmPhWgGp');
      if (wgGp) { wgGp.textContent = '成长点 ' + gpN; wgGp.className = 'wggp ' + (gpN > 0 ? 'has' : 'zero'); wgGp.style.display = 'inline-block'; }
      const wbar = (条id, 值id, 值, 上限) => {
        const 上 = Number(上限) || 0, v = Number(值) || 0;
        const el = topDoc.getElementById(条id); if (el) el.style.width = (上 > 0 ? Math.max(0, Math.min(100, v / 上 * 100)) : 0) + '%';
        wset(值id, v + '/' + 上);
      };
      wbar('mmPhWg血条', 'mmPhWg血值', 玩.血量, 玩.血量上限);
      wbar('mmPhWg蓝条', 'mmPhWg蓝值', 玩.蓝量, 玩.蓝量上限);
      wbar('mmPhWg体条', 'mmPhWg体值', 玩.体力, 玩.体力上限);
      // v0.2.0 首开填充：四维瓦片（引擎就地刷新成长显示只在面板动作后跑，首开没人填——军规49① 渲染时点同族）
      for (const el of topDoc.querySelectorAll('[data-ph-page="persona"] [data-mm-statv]')) {
        const v = 玩.四维 && 玩.四维[el.getAttribute('data-mm-statv')];
        if (v !== undefined && v !== null) el.textContent = String(v);
      }
    });
  }
  function fill世界() {
    return _读(st => {
      const sy = st.system || {};
      const set = (id, v) => { const el = topDoc.getElementById(id); if (el) el.textContent = v; };
      set('mmPh电影', sy.当前电影 || '—'); set('mmPh节点', sy.当前节点 || '—'); set('mmPh阶段', sy.当前阶段 || '—');
      const 时钟源 = sy.当前时间 || ''; // v0.2.15 读正典 system.当前时间（年月日 时:分）；v0.2.18 时间/地点分行显示防截断
      set('mmPhGameClockTxt', 时钟源 || '—');
      set('mmPhGameClockLoc', sy.当前地点 || '');
      set('mmPhEv节点', sy.当前节点 || '—'); set('mmPhEv阶段', sy.当前阶段 || '—'); // 事件页"节点/阶段"行（独立 id 防与桌面组件重 id）
      set('mmPh事件一览', sy.事件一览 || '（暂无）'); set('mmPh偏移', st.世界线 && st.世界线.偏移记录 ? st.世界线.偏移记录 : '（无）');
      set('mmPh干预度', st.世界线 && st.世界线.干预度 !== undefined ? st.世界线.干预度 : '…');
      const 条 = topDoc.getElementById('mmPh干预条'); if (条) 条.style.width = (Math.max(0, Math.min(10, Number(st.世界线 && st.世界线.干预度) || 0)) * 10) + '%';
    });
  }
  function fill战斗() {
    return _读(st => {
      const 战 = st.战斗 || {};
      const 态 = topDoc.getElementById('mmPh战态'), 况 = topDoc.getElementById('mmPh战况');
      if (战.对手) {
        if (态) 态.textContent = '交战中';
        if (况) 况.innerHTML = '对手 <b style="color:#d9d4c7">' + esc(战.对手) + '</b>｜回合 ' + esc(战.回合) + '｜我方 <span class="mm-pip">' + pip(战.我方势头) + '</span>｜对手 <span class="mm-pip">' + pip(战.对手势头) + '</span>';
        const fb = topDoc.getElementById('mmPhFightbar'); if (fb) fb.classList.add('live'); // 交战中＝图标红光呼吸
      } else {
        if (态) 态.textContent = '未在战斗'; if (况) 况.textContent = '';
        const fb = topDoc.getElementById('mmPhFightbar'); if (fb) fb.classList.remove('live');
      }
    });
  }
  function fill日志() {
    return _读(st => {
      const 日 = (st.事件 && st.事件.事件日志) || [];
      const box = topDoc.getElementById('mmPh日志');
      if (!box) return;
      const 点色 = l => /判定|2d6|行动|命中|失败|成功|大成/.test(l) ? '#e62429' : (/世界反应/.test(l) ? '#58b7d4' : (/干预|成长|事件|抽取|脉/.test(l) ? '#f8c830' : '#79818f'));
      box.innerHTML = 日.length ? 日.map(l => '<div style="display:flex;align-items:flex-start;gap:7px;padding:6px 2px;border-bottom:1px solid rgba(255,255,255,.04)"><i style="flex:0 0 6px;width:6px;height:6px;border-radius:1px;margin-top:5px;background:' + 点色(l) + '"></i><span style="flex:1;color:#9aa3b5;font-size:11px;line-height:1.6">' + esc(l) + '</span></div>').join('') : '<span style="color:#a09a8a">（暂无记录）</span>';
    });
  }
  function fill加点区() {
    return _读(st => {
      const 玩 = st.玩家 || {};
      const set = (id, v) => { const el = topDoc.getElementById(id); if (el) el.textContent = v; };
      // v0.2.0 首开填充：成长数字全套（与引擎 就地刷新成长显示 同口径——statv/成长点/升级钮/点池，
      // 首开没有动作触发引擎刷新，必须自己填齐；引擎后再动作仍由引擎就地刷新接管）
      const lv = Number(玩.等级) || 1, gp = Number(玩.成长点);
      const cost = 3 + Math.floor(lv / 5) || 1;
      const q = s => topDoc.querySelectorAll('[data-ph-page="settings"] ' + s);
      for (const el of q('[data-mm-statv]')) {
        const v = 玩.四维 && 玩.四维[el.getAttribute('data-mm-statv')];
        if (v !== undefined && v !== null) el.textContent = String(v);
      }
      for (const el of q('[data-mm-gpshow]')) el.textContent = '成长点 ' + (isFinite(gp) ? gp : '…');
      for (const el of q('[data-mm-xp]')) { if (isFinite(gp)) el.style.width = Math.max(0, Math.min(100, (gp / cost) * 100)) + '%'; }
      for (const el of q('[data-mm-up]')) {
        el.setAttribute('data-gp', String(isFinite(gp) ? gp : ''));
        el.setAttribute('data-lv', String(lv));
        const lb = el.querySelector('[data-mm-uplb]');
        if (lv >= 50) { el.style.opacity = '.45'; if (lb) lb.textContent = 'LV50 封顶'; continue; }
        const ok = isFinite(gp) && gp >= cost;
        el.style.opacity = ok ? '1' : '.45';
        if (lb) lb.textContent = ok ? ('升到 LV' + (lv + 1)) : ('升级还差 ' + Math.max(0, cost - (gp || 0)) + ' 点');
      }
      const 维 = ['攻击', '防御', '敏捷', '魅力'];
      const 池 = 8 + Math.floor(lv / 2);
      const 已用 = 维.reduce((a, x) => a + ((玩.四维 && Number(玩.四维[x])) || 0), 0);
      for (const el of q('[data-mm-poolshow]')) {
        el.textContent = '属性点池：已用 ' + 已用 + '／池 ' + 池 + '（8＋等级÷2）' + (已用 >= 池 ? '——满了，升级扩池；减号可腾位' : '，还可加 ' + (池 - 已用) + ' 点');
      }
    });
  }
  function fill容器() {
    // 懒渲染：渲染变量管理一次过填全部容器（关系/装备/弱点/事件/技能/资源只读值）
    const 桥 = topWin.__mmPhone桥;
    if (桥 && 桥.渲染变量管理) 桥.渲染变量管理(root).catch(e => console.warn(TAG, '容器渲染', e));
  }
  function _读(fn) {
    const 桥 = topWin.__mmPhone桥;
    if (!桥) return Promise.resolve();
    return Promise.resolve(桥.读玩家状态()).then(r => { if (r && r.st) fn(st(r)); }).catch(e => console.warn(TAG, '读状态', e));
    function st(r) { return r.st; }
  }

  // ---------- 拖拽（军规23：手柄唯一＋document 跟踪＋零捕获） ----------
  (function () {
    const head = topDoc.getElementById('mmPhoneHead');
    let 拖 = null;
    head.addEventListener('pointerdown', ev => {
      if (ev.target.closest('[data-ph-a]')) return;
      const r = root.getBoundingClientRect();
      root.style.right = 'auto'; root.style.bottom = 'auto';
      root.style.left = r.left + 'px'; root.style.top = r.top + 'px'; // v0.2.30 基点固定一次，move 只走 transform
      if (拖 && 拖.pid !== undefined && 拖.pid !== ev.pointerId) return; // v0.2.32 双指第二指不覆写基点
      拖 = { sx: ev.clientX, sy: ev.clientY, ol: r.left, ot: r.top, pid: ev.pointerId };
      ev.preventDefault();
    });
    topDoc.addEventListener('pointermove', ev => {
      if (!拖 || (拖.pid !== undefined && ev.pointerId !== 拖.pid)) return;
      const c = clampXY(拖.ol + (ev.clientX - 拖.sx), 拖.ot + (ev.clientY - 拖.sy), root, 8);
      const nl = c.x, nt = c.y;
      拖.nl = nl; 拖.nt = nt;
      root.style.transform = 'translate3d(' + (nl - 拖.ol) + 'px,' + (nt - 拖.ot) + 'px,0)';
    });
    topDoc.addEventListener('pointercancel', () => { 拖 = null; }); // v0.2.32 手势被滚动/系统劫持时立即放手（防 transform 悬挂）
    topDoc.addEventListener('pointerup', () => {
      if (!拖) return;
      const c = clampXY(isFinite(拖.nl) ? 拖.nl : 拖.ol, isFinite(拖.nt) ? 拖.nt : 拖.ot, root, 8);
      const nl = c.x, nt = c.y;
      root.style.transform = '';
      root.style.left = nl + 'px'; root.style.top = nt + 'px'; // 落位写回 left/top
      拖 = null;
      try { lsSet('mmPhonePos', JSON.stringify({ l: nl, t: nt })); } catch (_) { }
    });
    try {
      const 存 = JSON.parse((lsGet('mmPhonePos')) || 'null');
      if (存 && isFinite(存.l) && isFinite(存.t)) { const c = clampXY(存.l, 存.t, root, 8); root.style.left = c.x + 'px'; root.style.top = c.y + 'px'; root.style.right = 'auto'; root.style.bottom = 'auto'; }
    } catch (_) { }
  })();

  // v0.2.42 TT 切卡自守：TT 切卡会销毁本卡脚本帧，引擎 2.5s 清场轮询随帧消失，面板必须自己收口。
  // 只认 SillyTavern 当前 characterId 的 name/avatar；未知上下文不隐藏，避免把正常面板误藏。
  let __卡藏 = false, __藏前显示 = '';
  const __当前是本卡 = () => {
    try {
      const c = topWin.SillyTavern && topWin.SillyTavern.getContext ? topWin.SillyTavern.getContext() : null;
      if (!c || !c.characters) return true;
      const cur = c.characters[c.characterId];
      if (!cur) return false;
      return cur.name === '漫威大世界' || cur.avatar === '漫威大世界.png';
    } catch (_) { return true; }
  };
  const __切卡自守 = () => {
    try {
      if (__当前是本卡()) {
        if (__卡藏) {
          __卡藏 = false;
          root.style.display = __藏前显示 || '';
          fab.style.display = '';
        }
        return;
      }
      if (!__卡藏) { __藏前显示 = root.style.display; __卡藏 = true; }
      root.style.display = 'none';
      fab.style.display = 'none';
    } catch (_) { }
  };
  try { if (topWin.__mmPhCardGuardIv) clearInterval(topWin.__mmPhCardGuardIv); } catch (_) { }
  topWin.__mmPhCardGuardIv = setInterval(__切卡自守, 1500);
  __切卡自守();

  // —— v0.2.16 状态栏真实时钟已取消（驾驶员令：只认游戏时间；NOW 行＝正典时钟）——清旧版本遗留走针
  try { if (topWin.__mmPhoneClockIv) clearInterval(topWin.__mmPhoneClockIv); } catch (_) { }

  console.info(TAG, '手机面板 v0.2.44 就绪（v0.2.44 版本串对齐；v0.2.43 漫威大世界 variant；v0.2.42：TT 切卡自守——TT 销毁脚本帧后引擎轮询失效，面板自行按当前角色隐藏/恢复；v0.2.41：私信超时 15s→150s、拖拽/回放视口钳制、聊天滚动保位、输入法回车防护、键盘激活与 focus-visible；v0.2.39 私信 15s 超时兜底＋v0.2.34 玩家反馈"确定发送点不动"修复：①sendall 浮动 promise 加 catch 不再静默吞错②桥未就绪由静默改提示③点下立旗即刷横幅「发送中…」——批量含限速等待最长数分钟零反馈＝体感点不动根源④逐人调用 try/catch 单人失败不再炸整批；（v0.2.33 邀约自然语言化：「邀约」四类型展开撤除，改「📩 约对方」一键引导＋引擎意图识别）（v0.2.32 三席联审修复：keydown/导航旧实例守卫＋面板头拖拽 pointercancel/pointerId/touch-action＋刷角标轮询登记清理＋群发 try/finally；v0.2.30-31 私信 API 子区＋设置页结构修复；历史全录见 git log）');
})();
