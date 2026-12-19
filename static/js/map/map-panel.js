export function initFloatingPanel({gCC,isDojo}={}){const jumpHtml=`
        <!-- 樣式在 static/css/map/map_panel.css -->

        <div id="stage-jump-wrap">
            <div id="stage-jump-panel">

                <!-- 區塊一：欄位顯示 -->
                <div class="sjump-section">
                    <div class="sjump-section-title" id="col-section-title">欄位顯示</div>
                    <div class="col-toggle-row" id="col-toggle-row"></div>
                </div>

                <!-- 區塊二：快轉 -->
                <div class="sjump-section">
                    <div class="sjump-section-title" id="jump-section-title">快轉</div>
                    <div class="sjump-jump-row">
                        <input id="stage-jump-input" type="number" min="1" inputmode="numeric" pattern="[0-9]*"
                            placeholder="Stage #" />
                        <button id="stage-jump-go">GO</button>
                    </div>
                </div>

            </div>
            <div id="stage-jump-tab"></div>
        </div>
    `;$('body').append(jumpHtml);const COL_LABELS={enemy:{tw:'敵人',ja:'敵',kr:'적',en:'Enemy'},multi:{tw:'倍率',ja:'倍率',kr:'배율',en:'Mult.'},amount:{tw:'數量',ja:'出現数',kr:'출현 수',en:'Amount'},castle:{tw:isDojo?'傷害累積':'城連動',ja:isDojo?'ダメージ累積':'城連動',kr:isDojo?'대미지 누적':'성 연동',en:isDojo?'Dmg Accum.':'Castle',},start:{tw:'初生成',ja:'初登場',kr:'첫 등장',en:'Start'},respawn:{tw:'再生成',ja:'再生産',kr:'재생산',en:'Respawn'},layer:{tw:'圖層數',ja:'レイヤー',kr:'레이어',en:'Layer'},score:{tw:'分數',ja:'基礎点',kr:'기본 점수',en:'Score'},count:{tw:'魂召喚',ja:'キル数',kr:'처치 수',en:'Count'},};const COL_SECTION_TITLE={tw:'欄位顯示',ja:'列表示',kr:'열 표시',en:'Columns'};const COL_JUMP_TITLE={tw:'快轉',ja:'ジャンプ',kr:'점프',en:'Jump'};const ccKey=['tw','ja','kr'].includes(gCC)?gCC:'en';$('#col-section-title').text(COL_SECTION_TITLE[ccKey]);$('#jump-section-title').text(COL_JUMP_TITLE[ccKey]);const COL_KEYS=['enemy','multi','amount','castle','start','respawn','layer','score','count'];const COL_STORAGE_KEY='map_hidden_cols';let hiddenCols=new Set(JSON.parse(localStorage.getItem(COL_STORAGE_KEY)||'[]'));const $colStyle=$('<style id="col-visibility-style"></style>').appendTo('head');function applyColVisibility(){const rules=[...hiddenCols].map(col=>`[data-col="${col}"] { display: none !important; }`).join('\n');$colStyle.text(rules);localStorage.setItem(COL_STORAGE_KEY,JSON.stringify([...hiddenCols]));}
COL_KEYS.forEach(key=>{const label=(COL_LABELS[key]??{})[ccKey]??key;const $chip=$(`<span class="col-chip" data-col-key="${key}">${label}</span>`);if(hiddenCols.has(key))$chip.addClass('hidden-col');$chip.on('click',function(){if(hiddenCols.has(key)){hiddenCols.delete(key);$chip.removeClass('hidden-col');}else{hiddenCols.add(key);$chip.addClass('hidden-col');}
applyColVisibility();});$('#col-toggle-row').append($chip);});applyColVisibility();function applyJumpTheme(mode){$('#stage-jump-wrap, #stage-select-wrap').toggleClass('sjump-dark',mode==='dark').toggleClass('sjump-light',mode==='light');}
function getCurrentMode(){return document.documentElement.classList.contains('dark')?'dark':'light';}
applyJumpTheme(getCurrentMode());document.addEventListener('colorschemechange',(e)=>{const s=e.detail&&e.detail.colorScheme;if(s==='dark'||s==='light')applyJumpTheme(s);});let jumpOpen=false;function openJump(){jumpOpen=true;$('#stage-jump-wrap').addClass('panel-open');$('#stage-jump-panel').css({width:'200px',borderWidth:'1px'});}
function closeJump(){jumpOpen=false;$('#stage-jump-wrap').removeClass('panel-open');$('#stage-jump-panel').css({width:'0',borderWidth:'0'});}
$(document).on('click','#stage-jump-tab',function(e){e.stopPropagation();jumpOpen?closeJump():openJump();});$(document).on('click',function(e){if(jumpOpen&&!$(e.target).closest('#stage-jump-wrap').length){closeJump();}});function jumpToStage(){const val=parseInt($('#stage-jump-input').val());if(isNaN(val)||val<1)return;const total=window.allLoadedStages?window.allLoadedStages.length:0;const $target=$(`#stage-${Math.min(val, total)}`);if($target.length){$target[0].scrollIntoView({behavior:'smooth',block:'start'});}
$('#stage-jump-input').val('');closeJump();}
$(document).on('click','#stage-jump-go',jumpToStage);$(document).on('keydown','#stage-jump-input',function(e){if(e.key==='Enter')jumpToStage();if(e.key==='Escape')closeJump();});}