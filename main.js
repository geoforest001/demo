/* ============================================================
   main.js  — 林業事業体マップ（汎用版）
   miyagi版をベースに config.js でカスタマイズ可能にしたもの
   ============================================================ */

const APP_VER = 'generic-v1';

/* ─── config.js から設定を読み込む ─── */
const _cfg = (typeof APP_CONFIG !== 'undefined') ? APP_CONFIG : {};
const APP_TITLE        = _cfg.title   || '森林調査アプリ';
const fallbackLocation = _cfg.center  || [35.0, 136.0];
const fallbackZoom     = _cfg.zoom    || 10;
const _IDB_NAME        = _cfg.idbName || 'forestry-surveys';
const _FOREST_LAYERS   = _cfg.forestLayers || [];   // PMTiles レイヤ設定リスト
const _GEO_LAYERS      = _cfg.geoLayers    || [];   // GeoJSON レイヤ設定リスト

/* ブラウザタイトルを更新 */
document.title = APP_TITLE;
const _headerEl = document.getElementById('printHeaderMapTitle');
if (_headerEl) _headerEl.textContent = APP_TITLE;

const currentLocationZoom = 15;
const _isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const gsiAttribution =
  '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>';

const map = L.map("map", { zoomControl: true, maxZoom: 22 }).setView(fallbackLocation, fallbackZoom);

/* ─── ビジュアルビューポート追従（iOS Safari ズーム・固定配置ズレ対策） ─── */
function _fitMapToVisualVP() {
  var mc = map.getContainer();
  var vv = window.visualViewport;
  if (vv) {
    mc.style.left   = vv.offsetLeft + 'px';
    mc.style.top    = vv.offsetTop  + 'px';
    mc.style.width  = vv.width      + 'px';
    mc.style.height = vv.height     + 'px';
  } else {
    mc.style.left   = '0';
    mc.style.top    = '0';
    mc.style.width  = window.innerWidth  + 'px';
    mc.style.height = window.innerHeight + 'px';
  }
  mc.style.right  = 'auto';
  mc.style.bottom = 'auto';
  map.invalidateSize({ animate: false });
}
(function() {
  _fitMapToVisualVP();
  var target = window.visualViewport || window;
  var events = window.visualViewport ? ['resize', 'scroll'] : ['resize'];
  events.forEach(function(ev) { target.addEventListener(ev, _fitMapToVisualVP); });
})();

/* ─── カスタムペイン ─── */
/* config の forestLayers / geoLayers から必要なペインを作成 */
map.createPane('gpxPane').style.zIndex = 460; // GPXトラック（最上層）

const _allLayerCfgs = [].concat(_FOREST_LAYERS, _GEO_LAYERS);
_allLayerCfgs.forEach(function(lc, i) {
  const paneName = lc.paneId || ('layerPane_' + i);
  lc._paneName = paneName;
  if (!map.getPane(paneName)) {
    map.createPane(paneName).style.zIndex = String(lc.zIndex || (400 + i));
  }
});

/* ─── ベースレイヤ ─── */
const gsiStandard = L.tileLayer(
  "https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png",
  { attribution: gsiAttribution, maxNativeZoom: 18, maxZoom: 22, className: "grayscale-layer bm-multiply" }
);
const gsiAirPhoto = L.tileLayer(
  "https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg",
  { attribution: gsiAttribution, maxNativeZoom: 18, maxZoom: 22, className: "bm-multiply" }
);

gsiStandard.addTo(map);
gsiAirPhoto.addTo(map); gsiAirPhoto.setOpacity(0);

/* ─── CS立体図プリセット（公的機関提供のみ）─── */
const CS_PRESETS = [
  { label: '長野県',     url: 'https://tile.geospatial.jp/CS/VER2/{z}/{x}/{y}.png',                              maxNativeZoom: 17, attr: '<a href="https://www.geospatial.jp/ckan/dataset/nagano-csmap">長野県CS立体図（G空間情報センター）</a>' },
  { label: '栃木県',     url: 'https://rinya-tochigi.geospatial.jp/2023/rinya/tile/csmap/{z}/{x}/{y}.png',        maxNativeZoom: 17, attr: '<a href="https://www.geospatial.jp/ckan/dataset/rinya-tochigi-csmap">林野庁×G空間情報センター</a>' },
  { label: '福島県',     url: 'https://www2.ffpri.go.jp/soilmap/tile/cs_fukushima/{z}/{x}/{y}.png',               maxNativeZoom: 17, attr: '<a href="https://www2.ffpri.go.jp/soilmap/data-src.html">森林総合研究所CS立体図</a>' },
  { label: '兵庫県',     url: 'https://rinya-hyogo.geospatial.jp/2023/rinya/tile/csmap/{z}/{x}/{y}.png',          maxNativeZoom: 17, attr: '<a href="https://www.geospatial.jp/ckan/dataset/rinya-hyogo-csmap">林野庁×G空間情報センター</a>' },
  { label: '高知県',     url: 'https://rinya-kochi.geospatial.jp/2023/rinya/tile/csmap/{z}/{x}/{y}.png',          maxNativeZoom: 17, attr: '<a href="https://www.geospatial.jp/ckan/dataset/rinya-kochi-csmap">林野庁×G空間情報センター</a>' },
  { label: '広島県',     url: 'https://www2.ffpri.go.jp/soilmap/tile/cs_hiroshima/{z}/{x}/{y}.png',               maxNativeZoom: 17, attr: '<a href="https://www2.ffpri.go.jp/soilmap/data-src.html">森林総合研究所CS立体図</a>' },
  { label: '岡山県',     url: 'https://www2.ffpri.go.jp/soilmap/tile/cs_okayama/{z}/{x}/{y}.png',                 maxNativeZoom: 17, attr: '<a href="https://www2.ffpri.go.jp/soilmap/data-src.html">森林総合研究所CS立体図</a>' },
  { label: '愛媛県',     url: 'https://www2.ffpri.go.jp/soilmap/tile/cs_ehime/{z}/{x}/{y}.png',                   maxNativeZoom: 17, attr: '<a href="https://www2.ffpri.go.jp/soilmap/data-src.html">森林総合研究所CS立体図</a>' },
  { label: '熊本・大分', url: 'https://www2.ffpri.go.jp/soilmap/tile/cs_kumamoto_oita/{z}/{x}/{y}.png',           maxNativeZoom: 17, attr: '<a href="https://www2.ffpri.go.jp/soilmap/data-src.html">森林総合研究所CS立体図</a>' },
  { label: '能登地域2022', url: 'https://www2.ffpri.go.jp/soilmap/tile/cs_noto/{z}/{x}/{y}.png',                 maxNativeZoom: 17, attr: '<a href="https://www2.ffpri.go.jp/soilmap/data-src.html">森林総合研究所CS立体図</a>' },
  { label: '能登地域_2024', url: 'https://rinya.geospatial.jp/tile/csmaptile_noto/{z}/{x}/{y}.png',             maxNativeZoom: 17, attr: '<a href="https://www.geospatial.jp/ckan/dataset/2024noto_rinya">林野庁CS立体図（能登発災後）</a>' },
];
/* config.js で csRelief が設定されていれば先頭に追加 */
if (_cfg.csRelief) {
  CS_PRESETS.unshift({ label: '設定済み（config）', url: _cfg.csRelief, maxNativeZoom: _cfg.csReliefMaxNativeZoom || 17, attr: _cfg.csReliefAttribution || gsiAttribution });
}

let _csReliefLayer = null;
let _csReliefOpacity = 0.7;

function _switchCsRelief(preset) {
  if (_csReliefLayer) { map.removeLayer(_csReliefLayer); _csReliefLayer = null; }
  if (!preset) return;
  _csReliefLayer = L.tileLayer(preset.url, {
    attribution: preset.attr || gsiAttribution,
    maxNativeZoom: preset.maxNativeZoom || 17,
    maxZoom: 22,
    className: 'bm-multiply',
    opacity: _csReliefOpacity,
  });
  _csReliefLayer.addTo(map);
}

/* ─── 林種の色定義 ─── */
const LINSHU_COLOR = {
  '人工林':   { fill: 'rgba(100,180,220,0.45)', stroke: 'rgba(30,100,160,0.8)'  },
  '天然林':   { fill: 'rgba(60,160,80,0.45)',   stroke: 'rgba(20,100,40,0.8)'   },
  '伐採跡地': { fill: 'rgba(210,160,80,0.55)',  stroke: 'rgba(160,100,20,0.8)'  },
  '竹林':     { fill: 'rgba(160,200,100,0.5)',  stroke: 'rgba(80,140,20,0.8)'   },
  '未立木地': { fill: 'rgba(200,200,180,0.5)',  stroke: 'rgba(120,120,90,0.8)'  },
};

/* ─── ヘルパー関数 ─── */
function fmtDate(v) {
  if (!v) return '―';
  return String(v).replace('T00:00:00', '');
}

function toast(msg, ms) {
  ms = ms || 2000;
  const t = document.getElementById('toast');
  t.textContent = msg; t.style.display = 'block';
  clearTimeout(t._t);
  t._t = setTimeout(() => { t.style.display = 'none'; }, ms);
}

/* ─── レイヤ別ポップアップ（config.forestLayers[].popup 優先） ─── */
window.makeLayerPopup = function(name, props) {
  /* config 側に popup 関数があればそれを使う */
  const lc = _FOREST_LAYERS.find(l => l.name === name);
  if (lc && typeof lc.popup === 'function') return lc.popup(props);
  return null; /* null → 全プロパティテーブルで表示（excel.js が処理） */
};

/* ─── ラベル用ヘルパー ─── */
const _IROHA      = ['い','ろ','は','に','ほ','へ','と','ち','り','ぬ','る','を','わ','か','よ','た','れ','そ','つ','ね','な','ら','む','う','ゐ','の','お','く','や','ま','け','ふ','こ','え','て','あ','さ','き','ゆ','め','み','し','ゑ','ひ','も','せ','す'];
const _KATA_IROHA = ['イ','ロ','ハ','ニ','ホ','ヘ','ト','チ','リ','ヌ','ル','ヲ','ワ','カ','ヨ','タ','レ','ソ','ツ','ネ','ナ','ラ','ム','ウ','ヰ','ノ','オ','ク','ヤ','マ','ケ','フ','コ','エ','テ','ア','サ','キ','ユ','メ','ミ','シ','ヱ','ヒ','モ','セ','ス'];
function _polygonCentroid(ring){
  let area=0,cx=0,cy=0;
  const n=(ring[0].x===ring[ring.length-1].x&&ring[0].y===ring[ring.length-1].y)?ring.length-1:ring.length;
  for(let i=0,j=n-1;i<n;j=i++){
    const cross=ring[j].x*ring[i].y-ring[i].x*ring[j].y;
    area+=cross; cx+=(ring[j].x+ring[i].x)*cross; cy+=(ring[j].y+ring[i].y)*cross;
  }
  area/=2;
  if(Math.abs(area)<1e-10){ let sx=0,sy=0; for(let i=0;i<n;i++){sx+=ring[i].x;sy+=ring[i].y;} return{x:sx/n,y:sy/n}; }
  return{x:cx/(6*area),y:cy/(6*area)};
}
function _centroidSymbolizer(inner){
  return { place(layout,geom,feature){ const ring=geom[0]; if(!ring||!ring.length) return; const{x:cx,y:cy}=_polygonCentroid(ring); return inner.place(layout,[[{x:cx,y:cy}]],feature); } };
}
function _buildLabelRules(dataLayer){
  switch(dataLayer){
    case 'rinpan': return [{
      dataLayer, minzoom:10,
      symbolizer:(()=>{ const t=new protomapsL.CenteredTextSymbolizer({labelProps:['_R'],font:'bold 14px sans-serif',fill:'#1b5e20',stroke:'rgba(255,255,255,0.8)',width:2}); return { place(layout,geom,feature){ const ring=geom[0]; if(!ring||!ring.length) return; const{x:cx,y:cy}=_polygonCentroid(ring); const orig=feature.props; feature.props=Object.assign({},orig,{_R:String(parseInt(orig['RIN']||'0',10))}); const r=t.place(layout,[[{x:cx,y:cy}]],feature); feature.props=orig; return r; } }; })()
    }];
    case 'kokuyuurin_rinpan': return [{
      dataLayer, minzoom:11,
      symbolizer: _centroidSymbolizer(new protomapsL.CenteredTextSymbolizer({labelProps:['林班主番'],font:'11px sans-serif',fill:'#1a5c1a',stroke:'rgba(255,255,255,0.8)',width:2}))
    }];
    case 'shohan': return [{
      dataLayer, minzoom:13,
      symbolizer:(()=>{ const t=new protomapsL.CenteredTextSymbolizer({labelProps:['_S'],font:'bold 13px sans-serif',fill:'#0d47a1',stroke:'rgba(255,255,255,0.9)',width:3}); return { place(layout,geom,feature){ const ring=geom[0]; if(!ring||!ring.length) return; const{x:cx,y:cy}=_polygonCentroid(ring); const orig=feature.props; const idx=(orig['SHO']||'').toUpperCase().charCodeAt(0)-65; feature.props=Object.assign({},orig,{_S:(idx>=0&&idx<_IROHA.length)?_IROHA[idx]:(orig['SHO']||'')}); const r=t.place(layout,[[{x:cx,y:cy}]],feature); feature.props=orig; return r; } }; })()
    }];
    case 'kokuyuurin_shohan': return [{
      dataLayer, minzoom:13,
      symbolizer: _centroidSymbolizer(new protomapsL.CenteredTextSymbolizer({labelProps:['小班名'],font:'10px sans-serif',fill:'#1a5c1a',stroke:'rgba(255,255,255,0.8)',width:2}))
    }];
    case 'segyohan': return [{
      dataLayer, minzoom:14,
      symbolizer:(()=>{ const t=new protomapsL.CenteredTextSymbolizer({labelProps:['_S'],font:'9px sans-serif',fill:'#bf360c',stroke:'rgba(255,255,255,0.8)',width:1.5}); return { place(layout,geom,feature){ const ring=geom[0]; if(!ring||!ring.length) return; const{x:cx,y:cy}=_polygonCentroid(ring); const orig=feature.props; const eda=String(orig['EDA']||'').toUpperCase(); const ei=eda.charCodeAt(0)-65; const eStr=(ei>=0&&ei<_KATA_IROHA.length)?_KATA_IROHA[ei]:eda; feature.props=Object.assign({},orig,{_S:String(parseInt(orig['SEGYO']||'0',10))+eStr}); const r=t.place(layout,[[{x:cx,y:cy}]],feature); feature.props=orig; return r; } }; })()
    }];
    case 'kokuyuurin_rindou': return [{
      dataLayer, minzoom:13,
      symbolizer: new protomapsL.LineLabelSymbolizer({labelProps:['林道名'],font:'11px sans-serif',fill:'#cc4400',stroke:'rgba(255,255,255,0.85)',width:2})
    }];
    default: return [];
  }
}

/* ─── bridge 山地レイヤ（https://geoforest001.github.io/bridge/）─── */
const _BRIDGE_DATA = 'https://geoforest001.github.io/bridge_data/data/';

const _BRIDGE_LAYERS = (function() {
  var SEGYO_URL = _BRIDGE_DATA + 'segyohan.pmtiles';

  function _mkLayer(url, maxDZ, paintRules, labelRules) {
    return protomapsL.leafletLayer({
      url: url, attribution: '© ジオ・フォレスト', maxDataZoom: maxDZ,
      paintRules: paintRules, labelRules: labelRules || []
    });
  }

  var SP_DEFS = [
    { key:'アカマツ',      fill:'rgba(220,0,0,0.5)',      stroke:'#DD0000', match:['アカマツ'] },
    { key:'カラマツ',      fill:'rgba(80,200,0,0.5)',     stroke:'#50C800', match:['カラマツ'] },
    { key:'スギ',          fill:'rgba(0,100,255,0.5)',    stroke:'#0064FF', match:['スギ'] },
    { key:'ヒノキ・サワラ', fill:'rgba(0,110,45,0.5)',   stroke:'#006E2D', match:['ヒノキ','サワラ'] },
    { key:'ナラ類',        fill:'rgba(255,140,0,0.5)',    stroke:'#FF8C00', match:['ナラ類','クヌギ','ブナ'] },
    { key:'その他広葉樹',  fill:'rgba(255,200,100,0.12)', stroke:'#CC7000', match:['その他広'] },
    { key:'その他針',      fill:'rgba(100,150,255,0.12)', stroke:'#0050CC', match:['その他針'] },
  ];

  var TACHIKI_SP = { 'アカマツ':'#F00E0E', 'カラマツ':'#6BA825', 'スギ':'#1509F3', 'ヒノキ':'#33A02C' };
  var TACHIKI_BINS = [[30,7.5],[25,5.5],[20,4.0],[15,2.8]];
  var tachikiRules = [];
  Object.entries(TACHIKI_SP).forEach(function(e) {
    var sp = e[0], fill = e[1];
    TACHIKI_BINS.forEach(function(b) {
      tachikiRules.push({
        dataLayer: 'tachiki',
        filter: (function(sp2,hMin){ return function(z,f){ return f.props.SP===sp2 && f.props.H>=hMin; }; })(sp, b[0]),
        symbolizer: new protomapsL.CircleSymbolizer({ radius: b[1], fill: fill, stroke: '#333', width: 0.4, opacity: 0.9 })
      });
    });
  });

  var layers = [
    { label:'伊那谷盛り土',   color:'rgb(200,170,0)', type:'poly',
      layer: _mkLayer(_BRIDGE_DATA+'morido.pmtiles',     16, [{ dataLayer:'morido',     symbolizer: new protomapsL.PolygonSymbolizer({ fill:'rgba(255,245,60,0.75)', stroke:'rgb(200,170,0)', width:1   }) }]) },
    { label:'流向ライン5m',   color:'#29B6F6',        type:'line',
      layer: _mkLayer(_BRIDGE_DATA+'d8_5m.pmtiles',      16, [{ dataLayer:'d8_5m',      symbolizer: new protomapsL.LineSymbolizer({ color:'#29B6F6', width:1.5 }) }]) },
    { label:'林班（上伊那）', color:'#2E7D32',        type:'poly',
      layer: _mkLayer(_BRIDGE_DATA+'rinpan.pmtiles',     14, [{ dataLayer:'rinpan',     symbolizer: new protomapsL.PolygonSymbolizer({ fill:'rgba(46,125,50,0.08)',  stroke:'#2E7D32', width:3.5 }) }], _buildLabelRules('rinpan')) },
    { label:'小班（上伊那）', color:'#1565C0',        type:'poly',
      layer: _mkLayer(_BRIDGE_DATA+'shohan.pmtiles',     14, [{ dataLayer:'shohan',     symbolizer: new protomapsL.PolygonSymbolizer({ fill:'rgba(21,101,192,0.06)', stroke:'#1565C0', width:1.5 }) }], _buildLabelRules('shohan')) },
    { label:'施業班（上伊那）',color:'#C62828',       type:'poly',
      layer: _mkLayer(SEGYO_URL,                         14, [{ dataLayer:'segyohan',   symbolizer: new protomapsL.PolygonSymbolizer({ fill:'rgba(198,40,40,0.05)', stroke:'#C62828', width:0.6 }) }], _buildLabelRules('segyohan')) },
  ];

  SP_DEFS.forEach(function(def) {
    layers.push({ label:'　└ '+def.key, color:def.stroke, type:'poly',
      layer: _mkLayer(SEGYO_URL, 14, [{
        dataLayer:'segyohan',
        filter: (function(m){ return function(z,f){ var d=(f.props.JUSHU||'').split('・')[0]; return m.indexOf(d)!==-1; }; })(def.match),
        symbolizer: new protomapsL.PolygonSymbolizer({ fill:def.fill, stroke:def.stroke, width:0.6 })
      }])
    });
  });

  layers.push(
    { label:'保安林（上伊那）', color:'#0099CC', type:'poly',
      layer: _mkLayer(SEGYO_URL, 14, [
        { dataLayer:'segyohan', filter:function(z,f){ var h=(f.props.HORIN||'').split('・')[0]; return h==='水かん'; },                                                  symbolizer: new protomapsL.PolygonSymbolizer({ fill:'rgba(0,180,240,0.45)',  stroke:'#0099CC', width:0.7 }) },
        { dataLayer:'segyohan', filter:function(z,f){ var h=(f.props.HORIN||'').split('・')[0]; return h==='土流'||h==='土崩'||h==='土保'; },                           symbolizer: new protomapsL.PolygonSymbolizer({ fill:'rgba(150,90,30,0.45)',  stroke:'#8B5A1E', width:0.7 }) },
        { dataLayer:'segyohan', filter:function(z,f){ var h=(f.props.HORIN||'').split('・')[0]; return h==='保健'; },                                                    symbolizer: new protomapsL.PolygonSymbolizer({ fill:'rgba(0,160,80,0.45)',   stroke:'#009950', width:0.7 }) },
        { dataLayer:'segyohan', filter:function(z,f){ var h=(f.props.HORIN||'').split('・')[0]; return h!==''&&['水かん','土流','土崩','土保','保健'].indexOf(h)===-1; }, symbolizer: new protomapsL.PolygonSymbolizer({ fill:'rgba(140,0,200,0.45)',  stroke:'#8000BB', width:0.7 }) },
      ]) },
    { label:'施業区域内立木', color:'#1509F3', type:'circle',
      layer: _mkLayer(_BRIDGE_DATA+'tachiki.pmtiles', 17, tachikiRules) }
  );

  return layers;
})();

/* ─── PMTilesレイヤを config から生成 ─── */
window.pmLayers = {};

_FOREST_LAYERS.forEach(function(lc) {
  const fillColor   = lc.fillColor   || 'rgba(0,0,0,0)';
  const strokeColor = lc.strokeColor || '#ff0000';
  const strokeWidth = lc.strokeWidth || 1;
  const paneName    = lc._paneName;

  const paintRules = [
    { dataLayer: lc.dataLayer, symbolizer: new protomapsL.PolygonSymbolizer({ fill: fillColor, stroke: strokeColor, width: strokeWidth }) },
  ];

  const layer = protomapsL.leafletLayer({
    url: lc.url, maxDataZoom: 18,
    paintRules: paintRules, labelRules: _buildLabelRules(lc.dataLayer), pane: paneName,
  });

  window.pmLayers[lc.name] = {
    layer,
    dataLayer: lc.dataLayer,
    keys:      lc.keys || [],
    _paintRules: paintRules,
    _lc:       lc,
  };
});

/* ─── GeoJSONレイヤを config から生成 ─── */
const _geoLayers = {};
window.overlays  = {};
let _loadCount   = 0;
const _totalLayers = _GEO_LAYERS.length;

function _onLayerLoaded() {
  _loadCount++;
  if (_loadCount >= Math.max(_totalLayers, 1)) {
    const el = document.getElementById('loadingIndicator');
    if (el) { el.classList.add('hidden'); setTimeout(() => el.remove(), 400); }
    renderLayerControl();
  }
}

/* データなし時は即ローディング解除 */
if (_totalLayers === 0) {
  const el = document.getElementById('loadingIndicator');
  if (el) { el.classList.add('hidden'); setTimeout(() => el.remove(), 400); }
  renderLayerControl();
}

_GEO_LAYERS.forEach(function(lc) {
  const paneName = lc._paneName;
  fetch(lc.url)
    .then(r => r.json())
    .then(data => {
      let layer;
      if (lc.roadStyle) {
        /* 計画路網スタイル（二重線） */
        const outer = L.geoJSON(data, {
          pane: paneName,
          style: { color: '#b8860b', weight: 5, opacity: 1, lineCap: 'round', lineJoin: 'round' },
          onEachFeature: (f, l) => {
            const rows = Object.entries(f.properties || {})
              .filter(([,v]) => v != null && v !== '')
              .map(([k,v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('');
            if (rows) l.bindPopup(`<table class="forest-popup">${rows}</table>`);
          }
        });
        const inner = L.geoJSON(data, {
          pane: paneName,
          style: { color: '#ffe000', weight: 2, opacity: 1, lineCap: 'round', lineJoin: 'round' },
          interactive: false,
        });
        layer = L.layerGroup([outer, inner]);
        _geoLayers[lc.name] = layer;
      } else {
        layer = L.geoJSON(data, {
          style: lc.style || { color: '#0066cc', weight: 2, fillOpacity: 0.1 },
          pane: paneName,
          onEachFeature: (f, l) => {
            if (typeof lc.popup === 'function') {
              l.bindPopup(lc.popup(f, l));
            } else {
              const rows = Object.entries(f.properties || {})
                .filter(([,v]) => v != null && v !== '')
                .map(([k,v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('');
              if (rows) l.bindPopup(`<table class="forest-popup">${rows}</table>`);
            }
          },
        });
        _geoLayers[lc.name] = layer;
        window.overlays[lc.name] = layer;
      }
      _onLayerLoaded();
    })
    .catch(err => {
      console.warn('[GeoLayer] 読み込み失敗:', lc.url, err);
      _onLayerLoaded(); /* エラーでもカウントは進める */
    });
});

/* ─── レイヤコントロール ─── */
function renderLayerControl() {
  const mkLegend = (items) => {
    const rows = items.map(([color, label, type]) => {
      const cls   = type === 'line' ? 'lgnd-line' : 'lgnd-poly';
      const style = type === 'line'
        ? `background:${color}`
        : `background:${color};border:1px solid rgba(0,0,0,0.3)`;
      return `<span class="lgnd-row"><span class="lgnd-swatch ${cls}" style="${style}"></span>${label}</span>`;
    }).join('');
    return `<span class="layer-legend">${rows}</span>`;
  };

  const overlayMaps = {};

  /* GeoJSON レイヤ */
  _GEO_LAYERS.forEach(function(lc) {
    if (!_geoLayers[lc.name]) return;
    const color = (lc.style && lc.style.color) || (lc.roadStyle ? '#ffe000' : '#0066cc');
    overlayMaps[lc.name + mkLegend([[color, lc.name, 'line']])] = _geoLayers[lc.name];
  });

  /* PMTiles レイヤ */
  _FOREST_LAYERS.forEach(function(lc) {
    const pm = window.pmLayers[lc.name];
    if (!pm) return;
    const color = lc.strokeColor || '#ff0000';
    overlayMaps[lc.name + mkLegend([[color, lc.name + '境界', 'line']])] = pm.layer;
  });

  L.control.layers({}, overlayMaps, { position: 'topright', collapsed: false }).addTo(map);

  const panel       = document.querySelector('.leaflet-control-layers');
  const lcList      = panel.querySelector('.leaflet-control-layers-list');
  const overlaysDiv = panel.querySelector('.leaflet-control-layers-overlays');

  /* ── ✕ 閉じるボタン ── */
  const closeBtn = document.createElement('button');
  closeBtn.className = 'lc-close-btn'; closeBtn.textContent = '✕';
  panel.insertBefore(closeBtn, panel.firstChild);

  /* ── 「レイヤメニュー」開くボタン ── */
  const openBtn = document.createElement('button');
  openBtn.className = 'lc-open-btn'; openBtn.textContent = 'レイヤメニュー';
  document.body.appendChild(openBtn);

  function openPanel() {
    panel.classList.remove('lc-hidden');
    openBtn.style.display = 'none';
    /* ゴーストクリック対策:
       ① pointer-events:none でhit-testから除外（disabledはiOSで無効）
       ② 次の click をキャプチャ段階で飲み込む */
    closeBtn.style.pointerEvents = 'none';
    document.addEventListener('click', function swallow(e) {
      e.stopPropagation(); e.preventDefault();
      document.removeEventListener('click', swallow, true);
    }, true);
    setTimeout(function() { closeBtn.style.pointerEvents = ''; }, 600);
  }
  function closePanel() { panel.classList.add('lc-hidden');    openBtn.style.display = 'block'; }
  L.DomEvent
    .on(closeBtn, 'mousedown dblclick touchstart', L.DomEvent.stopPropagation)
    .on(closeBtn, 'click', L.DomEvent.stop)
    .on(closeBtn, 'click', closePanel)
    .on(closeBtn, 'touchend', function(e) { L.DomEvent.stop(e); closePanel(); });
  openBtn.addEventListener('click', openPanel);
  openBtn.addEventListener('touchend', function(e) { e.preventDefault(); openPanel(); });

  /* ── ツールボックス ── */
  const tbDiv = document.createElement('div'); tbDiv.id = 'tbLayers';

  const curBtn = document.createElement('button');
  curBtn.className = 'tb-btn'; curBtn.id = 'btnCurrentLoc';
  curBtn.innerHTML = '<span class="ico">📍</span><span>現在地</span>';
  curBtn.addEventListener('click', function() {
    const btn = this;
    if (_follow) {
      _follow = false;
      btn.classList.remove('active');
      toast('現在地の追従を解除しました', 1500);
      return;
    }
    if (!navigator.geolocation) {
      toast('この端末では現在地を取得できません', 3000); return;
    }
    _follow = true;
    btn.classList.add('active');
    if (_gpsInitDone && _lastKnownPos) {
      const latlng = [_lastKnownPos.coords.latitude, _lastKnownPos.coords.longitude];
      _lastProgrammaticPan = Date.now();
      map.setView(latlng, Math.max(map.getZoom(), currentLocationZoom), { animate: true });
      return;
    }
    btn.classList.add('loading');
    _startGPS();
  });

  const xlsxBtn = document.createElement('button');
  xlsxBtn.className = 'tb-btn'; xlsxBtn.id = 'btnExcelLink';
  xlsxBtn.innerHTML = '<span class="ico">📊</span><span>Excel連携</span>';
  xlsxBtn.addEventListener('click', () => { if (window.xlsxOpenFile) window.xlsxOpenFile(); });

  tbDiv.appendChild(curBtn);
  lcList.insertBefore(tbDiv, lcList.firstChild);

  /* Excel連携は気象レイヤの後に追加 */
  const xlsxObserver = new MutationObserver(() => {
    if (!document.getElementById('wxLayerLabel')) return;
    xlsxObserver.disconnect();
    const xlsxSep = document.createElement('div');
    xlsxSep.className = 'leaflet-control-layers-separator';
    overlaysDiv.appendChild(xlsxSep);
    const xlsxWrap = document.createElement('div');
    xlsxWrap.style.padding = '2px 0 4px';
    xlsxWrap.appendChild(xlsxBtn);
    overlaysDiv.appendChild(xlsxWrap);
  });
  xlsxObserver.observe(overlaysDiv, { childList: true });

  /* ── ベースマップ セクション ── */
  const bmSep = document.createElement('div'); bmSep.className = 'leaflet-control-layers-separator';
  const bmLbl = document.createElement('div'); bmLbl.className = 'lc-section-label'; bmLbl.textContent = 'ベースマップ';
  lcList.insertBefore(bmSep, tbDiv.nextSibling);
  lcList.insertBefore(bmLbl, bmSep.nextSibling);

  const bmContainer = document.createElement('div');
  const bmDefs = [
    { id: 'bmStd', label: '地理院標準地図', layer: gsiStandard, defVal: 1.0 },
    { id: 'bmAir', label: '航空写真',       layer: gsiAirPhoto, defVal: 0.0 },
  ];
  bmDefs.forEach(def => {
    const item   = document.createElement('div'); item.className = 'bm-item';
    const row    = document.createElement('div'); row.className  = 'bm-row';
    const chk    = document.createElement('input'); chk.type = 'checkbox'; chk.id = def.id; chk.checked = def.defVal > 0;
    const lbl    = document.createElement('label'); lbl.setAttribute('for', def.id); lbl.textContent = def.label;
    const pct    = document.createElement('span'); pct.className = 'bm-pct'; pct.id = def.id + 'Pct'; pct.textContent = Math.round(def.defVal * 100) + '%';
    const slider = document.createElement('input'); slider.type = 'range'; slider.className = 'bm-slider';
    slider.min = 0; slider.max = 1; slider.step = 0.05; slider.value = def.defVal;
    if (def.defVal === 0) { slider.disabled = true; slider.style.opacity = '0.4'; }
    row.append(chk, lbl, pct); item.append(row, slider); bmContainer.appendChild(item);

    function applyBm(val) {
      def.layer.setOpacity(val);
      pct.textContent = Math.round(val * 100) + '%';
      chk.checked = val > 0; slider.value = val;
      slider.disabled = val === 0; slider.style.opacity = val === 0 ? '0.4' : '1';
    }
    chk.addEventListener('change', function() { applyBm(this.checked ? (parseFloat(slider.value) || 1.0) : 0); });
    slider.addEventListener('input', function() { applyBm(parseFloat(this.value)); });
  });

  /* ── CS立体図（都道府県ドロップダウン）── */
  (function() {
    const item = document.createElement('div'); item.className = 'bm-item';
    const row  = document.createElement('div'); row.className  = 'bm-row';
    const chk  = document.createElement('input'); chk.type = 'checkbox'; chk.id = 'bmCs';
    const lbl  = document.createElement('label'); lbl.setAttribute('for', 'bmCs'); lbl.textContent = 'CS立体図';
    const pct  = document.createElement('span'); pct.className = 'bm-pct'; pct.id = 'bmCsPct'; pct.textContent = Math.round(_csReliefOpacity * 100) + '%';
    row.append(chk, lbl, pct);

    const selRow = document.createElement('div'); selRow.className = 'bm-cs-sel-row'; selRow.style.display = 'none';
    const sel = document.createElement('select'); sel.className = 'bm-cs-sel';
    CS_PRESETS.forEach((p, i) => {
      const opt = document.createElement('option'); opt.value = i; opt.textContent = p.label; sel.appendChild(opt);
    });
    selRow.appendChild(sel);

    const slider = document.createElement('input'); slider.type = 'range'; slider.className = 'bm-slider';
    slider.min = 0; slider.max = 1; slider.step = 0.05; slider.value = _csReliefOpacity;
    slider.disabled = true; slider.style.opacity = '0.4';

    item.append(row, selRow, slider); bmContainer.appendChild(item);

    function applyCs(val) {
      _csReliefOpacity = val;
      pct.textContent = Math.round(val * 100) + '%';
      slider.value = val;
      if (_csReliefLayer) _csReliefLayer.setOpacity(val);
    }

    chk.addEventListener('change', function() {
      if (this.checked) {
        selRow.style.display = ''; slider.disabled = false; slider.style.opacity = '1';
        _switchCsRelief(CS_PRESETS[parseInt(sel.value)]);
        applyCs(_csReliefOpacity);
      } else {
        selRow.style.display = 'none'; slider.disabled = true; slider.style.opacity = '0.4';
        _switchCsRelief(null);
        pct.textContent = Math.round(_csReliefOpacity * 100) + '%';
      }
    });
    sel.addEventListener('change', function() {
      if (chk.checked) _switchCsRelief(CS_PRESETS[parseInt(this.value)]);
    });
    slider.addEventListener('input', function() { applyCs(parseFloat(this.value)); });
  })();

  lcList.insertBefore(bmContainer, bmLbl.nextSibling);

  /* ── オーバーレイ セクションラベル（折り畳み式） ── */
  if (Object.keys(overlayMaps).length > 0) {
    const ovLbl = document.createElement('div');
    ovLbl.className = 'lc-section-label lc-section-collapsed';
    ovLbl.style.display = 'flex';
    ovLbl.style.alignItems = 'center';
    ovLbl.style.justifyContent = 'space-between';
    ovLbl.innerHTML = '<div><span class="lc-section-arrow">▾</span> 森林レイヤ</div><button class="lc-colorize-btn" title="施業班を属性で色分け">🎨</button>';
    ovLbl.querySelector('.lc-colorize-btn').addEventListener('click', function(e) {
      e.stopPropagation();
      if (window.openColorizePanel) window.openColorizePanel();
    });
    ovLbl.style.cursor = 'pointer';
    ovLbl.addEventListener('click', function() {
      const collapsed = this.classList.toggle('lc-section-collapsed');
      if (collapsed) {
        // 全体を閉じる
        overlaysDiv.querySelectorAll(':scope > .lc-group-label, :scope > label').forEach(function(el) {
          el.style.display = 'none';
        });
      } else {
        // グループヘッダーは表示、ラベルは各グループの開閉状態に従う
        let currentGroupCollapsed = false;
        Array.from(overlaysDiv.children).forEach(function(el) {
          if (el.classList.contains('lc-group-label')) {
            el.style.display = '';
            currentGroupCollapsed = el.classList.contains('lc-group-collapsed');
          } else if (el.tagName === 'LABEL') {
            el.style.display = currentGroupCollapsed ? 'none' : '';
          }
        });
      }
    });
    overlaysDiv.insertBefore(ovLbl, overlaysDiv.firstChild);
  }

  /* ── 市町村グループヘッダー挿入（折り畳み式） ── */
  (function() {
    const allLabels = Array.from(overlaysDiv.querySelectorAll(':scope > label'));
    const geoCount  = _GEO_LAYERS.filter(lc => _geoLayers[lc.name]).length;
    const forestLabels = allLabels.slice(geoCount);
    const active = _FOREST_LAYERS.filter(lc => window.pmLayers && window.pmLayers[lc.name]);
    let currentGroup = null;
    active.forEach(function(lc, i) {
      const label = forestLabels[i];
      if (!label || !lc.group) return;
      if (lc.group !== currentGroup) {
        currentGroup = lc.group;
        const grpDiv = document.createElement('div');
        grpDiv.className = 'lc-group-label lc-group-collapsed';
        grpDiv.innerHTML = '<span class="lc-group-arrow">▾</span><span>' + currentGroup + '</span>';
        grpDiv.addEventListener('click', function() {
          const collapsed = this.classList.toggle('lc-group-collapsed');
          let el = this.nextElementSibling;
          while (el && !el.classList.contains('lc-group-label')) {
            if (el.tagName === 'LABEL') el.style.display = collapsed ? 'none' : '';
            el = el.nextElementSibling;
          }
        });
        overlaysDiv.insertBefore(grpDiv, label);
      }
      // 初期状態：全ラベルを閉じておく
      label.style.display = 'none';
    });
    // セクション自体も初期状態で閉じているのでグループヘッダーも非表示
    overlaysDiv.querySelectorAll(':scope > .lc-group-label').forEach(function(el) {
      el.style.display = 'none';
    });
  })();

  /* ── 属性表示チェックボックスを各レイヤ行に追加 ── */
  (function() {
    const allLabels = Array.from(overlaysDiv.querySelectorAll(':scope > label'));
    const geoCount  = _GEO_LAYERS.filter(lc => _geoLayers[lc.name]).length;
    const forestLabels = allLabels.slice(geoCount);
    const active = _FOREST_LAYERS.filter(lc => window.pmLayers && window.pmLayers[lc.name]);
    window.attrActiveLayer = null;

    active.forEach(function(lc, i) {
      const label = forestLabels[i];
      if (!label) return;

      const wrap = document.createElement('span');
      wrap.className = 'attr-chk-wrap';

      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.className = 'attr-chk';
      chk.title = 'この属性を表示対象にする';
      chk.addEventListener('change', function(e) {
        e.stopPropagation();
        if (this.checked) {
          overlaysDiv.querySelectorAll('.attr-chk').forEach(function(c) { if (c !== chk) c.checked = false; });
          window.attrActiveLayer = lc.name;
        } else {
          window.attrActiveLayer = null;
        }
      });
      chk.addEventListener('click', function(e) { e.stopPropagation(); });

      const txt = document.createElement('span');
      txt.textContent = '属性';
      txt.className = 'attr-chk-txt';

      wrap.appendChild(chk);
      wrap.appendChild(txt);
      const innerDiv = label.querySelector('div') || label;
      innerDiv.appendChild(wrap);
    });
  })();

  /* ── 業務レイヤセレクター（森林レイヤと気象レイヤの間） ── */
  if (window.initTaskSelector) initTaskSelector(overlaysDiv);

  if (window.innerWidth < 768) closePanel();
}

/* ─── GeoTIFF 任意CRS対応: GeoKey解析 + proj4定義生成 ─── */
function _parseTiffCRS(buf) {
  const dv  = new DataView(buf);
  const le  = (dv.getUint8(0) === 0x49); // II = little-endian
  let ifdOff = dv.getUint32(4, le);
  const nEnt = dv.getUint16(ifdOff, le);
  ifdOff += 2;

  let scale = null, tp = null, gkdOff = null, gdblOff = null;
  for (let i = 0; i < nEnt; i++) {
    const pos  = ifdOff + i * 12;
    const tag  = dv.getUint16(pos,   le);
    const type = dv.getUint16(pos+2, le);
    const voff = dv.getUint32(pos+8, le);
    if (tag === 33550 && type === 12) { // ModelPixelScale (3 doubles)
      scale = [dv.getFloat64(voff, le), dv.getFloat64(voff+8, le), dv.getFloat64(voff+16, le)];
    } else if (tag === 33922 && type === 12) { // ModelTiepoint (6 doubles)
      tp = [];
      for (let j = 0; j < 6; j++) tp.push(dv.getFloat64(voff + j*8, le));
    } else if (tag === 34735 && type === 3) { // GeoKeyDirectory
      gkdOff = voff;
    } else if (tag === 34736 && type === 12) { // GeoDoubleParams
      gdblOff = voff;
    }
  }
  if (!gkdOff || !scale || !tp) return null;

  // GeoKeyDirectory: header[3] = NumberOfKeys
  const nkeys = dv.getUint16(gkdOff + 6, le);
  const km = {};
  for (let i = 1; i <= nkeys; i++) {
    const off  = gkdOff + i * 8;
    const kId  = dv.getUint16(off,   le);
    const kLoc = dv.getUint16(off+2, le);
    const kCnt = dv.getUint16(off+4, le);
    const kVal = dv.getUint16(off+6, le);
    if (kLoc === 0) {
      km[kId] = kVal; // inline SHORT
    } else if (kLoc === 34736 && gdblOff !== null) {
      const vals = [];
      for (let j = 0; j < kCnt; j++)
        vals.push(dv.getFloat64(gdblOff + (kVal + j) * 8, le));
      km[kId] = kCnt === 1 ? vals[0] : vals;
    }
  }
  return { km, scale, tp };
}

function _geokeyToProj4(km) {
  const ELLPS = { 7019: 'GRS80', 6019: 'GRS80', 7030: 'WGS84', 7001: 'airy', 7004: 'bessel' };
  const modelType = km[1024];
  if (modelType === 2) return '+proj=longlat +datum=WGS84 +no_defs';
  if (modelType !== 1) return null;

  const trans = km[3075];
  const lon0  = km[3080] ?? 0;  const lat0 = km[3081] ?? 0;
  const fe    = km[3082] ?? 0;  const fn   = km[3083] ?? 0;
  const k0    = km[3092] ?? 1;
  const sp1   = km[3078];       const sp2  = km[3079];
  const ellps = ELLPS[km[2056]] || 'WGS84';

  if (trans === 1)  return `+proj=tmerc +lat_0=${lat0} +lon_0=${lon0} +k=${k0} +x_0=${fe} +y_0=${fn} +ellps=${ellps} +units=m +no_defs`;
  if (trans === 8)  return `+proj=lcc +lat_1=${sp1??lat0} +lat_0=${lat0} +lon_0=${lon0} +k_0=${k0} +x_0=${fe} +y_0=${fn} +ellps=${ellps} +units=m +no_defs`;
  if (trans === 9)  return `+proj=lcc +lat_1=${sp1} +lat_2=${sp2} +lat_0=${lat0} +lon_0=${lon0} +x_0=${fe} +y_0=${fn} +ellps=${ellps} +units=m +no_defs`;
  if (trans === 11) return `+proj=aea +lat_1=${sp1} +lat_2=${sp2} +lat_0=${lat0} +lon_0=${lon0} +x_0=${fe} +y_0=${fn} +ellps=${ellps} +units=m +no_defs`;
  if (trans === 17) return `+proj=merc +lat_ts=${sp1??0} +lon_0=${lon0} +x_0=${fe} +y_0=${fn} +ellps=${ellps} +units=m +no_defs`;
  if (trans === 24) return `+proj=stere +lat_0=${lat0} +lon_0=${lon0} +k=${k0} +x_0=${fe} +y_0=${fn} +ellps=${ellps} +units=m +no_defs`;
  return null;
}

/* ─── GeoTIFF読込 ─── */
let _geotiffLayer = null;
let _geotiffPaneName = null;
let _geotiffSeq = 0;

function _nukeGeotiffLayers() {
  if (_geotiffPaneName) {
    const old = map.getPane(_geotiffPaneName);
    if (old) { old.style.display = 'none'; const snap = old; setTimeout(() => { try { snap.remove(); } catch (_) {} }, 3000); }
    _geotiffPaneName = null;
  }
  if (_geotiffLayer) { try { map.removeLayer(_geotiffLayer); } catch (_) {} _geotiffLayer = null; }
}

async function _loadGeoTIFF(file) {
  if (!file) return;
  const seq = ++_geotiffSeq;
  _nukeGeotiffLayers();
  _showGeotiffCard('\u{1F504} 読み込み中...');
  try {
    const buf = await file.arrayBuffer();
    if (seq !== _geotiffSeq) return;
    // CRS情報はparseGeorasterより先に読む（bufが転送される可能性があるため）
    const crsInfo = _parseTiffCRS(buf);
    const georaster = await parseGeoraster(buf);
    if (seq !== _geotiffSeq) return;

    // 未知の投影座標系（32767=ユーザー定義 or 未設定）をGeoKeyから再構築
    const proj = georaster.projection;
    const needsCustom = typeof proj4 !== 'undefined' && crsInfo && (
      !proj || proj === 32767 || proj === 0 ||
      (proj !== 4326 && proj !== 3857 && !proj4.defs('EPSG:' + proj))
    );
    if (needsCustom) {
      const p4str = _geokeyToProj4(crsInfo.km);
      if (p4str) {
        proj4.defs('EPSG:900001', p4str);
        georaster.projection = 900001;
        console.info('[GeoTIFF] custom CRS registered:', p4str);
      }
    }

    const paneName = `gtPane_${seq}`;
    map.createPane(paneName).style.zIndex = '250';
    _geotiffPaneName = paneName;
    _geotiffLayer = new GeoRasterLayer({ georaster, opacity: 0.75, resolution: 256, pane: paneName });
    _geotiffLayer.addTo(map);
    map.fitBounds(_geotiffLayer.getBounds());
    _showGeotiffCard(file.name);
    toast('GeoTIFF読み込み完了', 2000);
  } catch (err) {
    if (seq !== _geotiffSeq) return;
    const card = document.getElementById('geotiffCard');
    if (card) card.remove();
    toast('GeoTIFFの読み込みに失敗しました', 2500);
    console.error(err);
  }
}

function _showGeotiffCard(name) {
  let card = document.getElementById('geotiffCard');
  if (!card) { card = document.createElement('div'); card.id = 'geotiffCard'; document.body.appendChild(card); }
  clearTimeout(card._miniTimer);
  const short = name.length > 24 ? name.slice(0, 21) + '...' : name;
  const doRemove = () => { _nukeGeotiffLayers(); card.remove(); };
  const showFull = () => {
    clearTimeout(card._miniTimer);
    card.classList.remove('geotiff-card-mini'); card.onclick = null;
    card.innerHTML = `<span>🗺 ${short}</span><button id="geotiffCardClose">✕ 解除</button>`;
    document.getElementById('geotiffCardClose').onclick = doRemove;
    card._miniTimer = setTimeout(() => {
      card.classList.add('geotiff-card-mini'); card.textContent = '🗺'; card.onclick = showFull;
    }, 5000);
  };
  showFull();
}

/* ─── GeoJSON / GeoPackage 読込 ─── */
let _vectorDropLayer = null;

function _loadScript(url) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = url; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
}

function _renderVectorLayer(geojson, filename) {
  if (_vectorDropLayer) { map.removeLayer(_vectorDropLayer); }
  _vectorDropLayer = L.geoJSON(geojson, {
    style: { color: '#9c27b0', weight: 2, fillOpacity: 0.15, opacity: 0.9 },
    pointToLayer: (f, ll) => L.circleMarker(ll, { radius: 5, color: '#9c27b0', fillOpacity: 0.8 }),
    onEachFeature: (f, layer) => {
      if (!f.properties) return;
      const rows = Object.entries(f.properties)
        .filter(([, v]) => v !== null && v !== undefined)
        .map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('');
      if (rows) layer.bindPopup(`<table class="forest-popup">${rows}</table>`);
    }
  }).addTo(map);
  const bounds = _vectorDropLayer.getBounds();
  if (bounds.isValid()) map.fitBounds(bounds, { padding: [40, 40] });
  _showVectorCard(filename);
}

function _showVectorCard(name) {
  let card = document.getElementById('vectorDropCard');
  if (!card) { card = document.createElement('div'); card.id = 'vectorDropCard'; document.body.appendChild(card); }
  const short = name.length > 24 ? name.slice(0, 21) + '...' : name;
  card.innerHTML = `<span>📋 ${short}</span><button id="vectorDropClose">✕ 解除</button>`;
  document.getElementById('vectorDropClose').onclick = () => {
    if (_vectorDropLayer) { map.removeLayer(_vectorDropLayer); _vectorDropLayer = null; }
    card.remove();
  };
}

async function _loadGeoJSON(file) {
  if (!file) return;
  try {
    const raw = JSON.parse(await file.text());
    let fc = raw.type === 'FeatureCollection' ? raw
           : raw.type === 'Feature' ? { type: 'FeatureCollection', features: [raw] }
           : { type: 'FeatureCollection', features: [] };

    let epsgId = null;
    const crsName = raw.crs?.properties?.name || '';
    const m = crsName.match(/EPSG[::]+(\d+)/i);
    if (m) epsgId = parseInt(m[1]);

    if (fc.features.length > 0) {
      let tc = fc.features[0].geometry?.coordinates;
      if (tc) {
        while (Array.isArray(tc[0])) tc = tc[0];
        if (Math.abs(tc[0]) > 180 || Math.abs(tc[1]) > 90) {
          toast('座標系を判定中...', 5000);
          const result = await _resolveJpPlaneTransform(tc, epsgId);
          if (!result) { toast('⚠ 座標系を判別できません。WGS84 に変換してから読み込んでください。', 6000); return; }
          fc.features = fc.features.map(f => f.geometry ? { ...f, geometry: _applyCoordTransform(f.geometry, result.fn) } : f);
          toast(`GeoJSON読み込み完了（${fc.features.length}件, EPSG:${result.epsgId}→WGS84）`, 2500);
          _renderVectorLayer(fc, file.name);
          return;
        }
      }
    }
    _renderVectorLayer(fc, file.name);
    toast(`GeoJSON読み込み完了（${fc.features.length}件）`, 2000);
  } catch (e) { toast('GeoJSONの読み込みに失敗しました', 2500); console.error(e); }
}

/* 日本平面直角座標系 EPSG → [中央経線, 原点緯度] */
const _JP_PLANE = {
  6669:[129.5,33],  6670:[131,33],          6671:[132+10/60,36],
  6672:[133.5,33],  6673:[134+20/60,36],    6674:[136,36],
  6675:[137+10/60,36], 6676:[138.5,36],     6677:[139+50/60,36],
  6678:[140+50/60,40], 6679:[140.25,44],    6680:[142.25,44],
  6681:[144.25,44], 6682:[142,26],
  2443:[129.5,33],  2444:[131,33],          2445:[132+10/60,36],
  2446:[133.5,33],  2447:[134+20/60,36],    2448:[136,36],
  2449:[137+10/60,36], 2450:[138.5,36],     2451:[139+50/60,36],
  2452:[140+50/60,40], 2453:[140.25,44],    2454:[142.25,44],
  2455:[144.25,44], 2456:[142,26],
};

function _applyCoordTransform(geom, fn) {
  const t = coords => typeof coords[0] === 'number' ? fn(coords) : coords.map(t);
  return { ...geom, coordinates: t(geom.coordinates) };
}

async function _resolveJpPlaneTransform(testCoord, epsgId) {
  if (!window.proj4) { await _loadScript('https://unpkg.com/proj4@2.9.0/dist/proj4.js'); }
  const inJapan = lon => lon > 120 && lon < 155;
  const makeFn = (zone, swap) => {
    const pstr = `+proj=tmerc +lat_0=${zone[1]} +lon_0=${zone[0]} +k=0.9999 +x_0=0 +y_0=0 +ellps=GRS80 +units=m +no_defs`;
    const proj = c => proj4(pstr, '+proj=longlat +datum=WGS84').forward(c);
    return swap ? c => proj([c[1], c[0]]) : c => proj([c[0], c[1]]);
  };
  const tryZone = (id) => {
    const zone = _JP_PLANE[id]; if (!zone) return null;
    const pstr = `+proj=tmerc +lat_0=${zone[1]} +lon_0=${zone[0]} +k=0.9999 +x_0=0 +y_0=0 +ellps=GRS80 +units=m +no_defs`;
    const proj = c => proj4(pstr, '+proj=longlat +datum=WGS84').forward(c);
    const t1 = proj([testCoord[0], testCoord[1]]);
    if (inJapan(t1[0])) return { fn: makeFn(zone, false), epsgId: id };
    const t2 = proj([testCoord[1], testCoord[0]]);
    if (inJapan(t2[0])) return { fn: makeFn(zone, true), epsgId: id };
    return null;
  };
  if (epsgId) { const r = tryZone(epsgId); if (r) return r; }
  for (const id of Object.keys(_JP_PLANE)) { const r = tryZone(id); if (r) return r; }
  return null;
}

async function _loadGPKG(file) {
  if (!file) return;
  toast('GeoPackage読み込み中...', 10000);
  try {
    if (!window.initSqlJs) { await _loadScript('https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.2/sql-wasm.js'); }
    if (!window._sqlJs) {
      window._sqlJs = await window.initSqlJs({ locateFile: f => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.2/${f}` });
    }
    const db = new window._sqlJs.Database(new Uint8Array(await file.arrayBuffer()));
    let gcRes;
    try { gcRes = db.exec('SELECT table_name, column_name, srs_id FROM gpkg_geometry_columns'); }
    catch(e) { toast('GeoPackage形式が不正です', 2500); db.close(); return; }
    if (!gcRes.length || !gcRes[0].values.length) { toast('フィーチャレイヤが見つかりません', 2500); db.close(); return; }
    const features = [];
    for (const [tbl, geomCol, srsId] of gcRes[0].values) {
      const res = db.exec(`SELECT * FROM "${tbl}"`);
      if (!res.length) continue;
      const cols = res[0].columns; const gi = cols.indexOf(geomCol);
      for (const row of res[0].values) {
        if (!row[gi]) continue;
        try {
          const bytes = row[gi] instanceof Uint8Array ? row[gi] : new Uint8Array(row[gi]);
          const geom = _gpkgGeomToGeoJSON(bytes);
          if (!geom) continue;
          const props = { _srs_id: srsId };
          cols.forEach((c, i) => { if (i !== gi) props[c] = row[i]; });
          features.push({ type: 'Feature', geometry: geom, properties: props });
        } catch(e) { /* skip */ }
      }
    }
    db.close();
    if (!features.length) { toast('ジオメトリが見つかりません', 2500); return; }
    let testCoord = features[0].geometry.coordinates;
    while (Array.isArray(testCoord[0])) testCoord = testCoord[0];
    if (Math.abs(testCoord[0]) > 180 || Math.abs(testCoord[1]) > 90) {
      const srsId = gcRes[0].values[0][2];
      const result = await _resolveJpPlaneTransform(testCoord, srsId);
      if (!result) { toast(`⚠ 座標系(EPSG:${srsId})に対応していません。WGS84/JGD2011に変換してください。`, 6000); return; }
      for (let f of features) { f.geometry = _applyCoordTransform(f.geometry, result.fn); }
      toast(`GeoPackage読み込み完了（${features.length}件, EPSG:${result.epsgId}→WGS84）`, 2500);
    } else { toast(`GeoPackage読み込み完了（${features.length}件）`, 2000); }
    _renderVectorLayer({ type: 'FeatureCollection', features }, file.name);
  } catch (e) { toast('GeoPackageの読み込みに失敗しました', 2500); console.error(e); }
}

function _gpkgGeomToGeoJSON(bytes) {
  if (bytes[0] !== 0x47 || bytes[1] !== 0x50) return null;
  const flags = bytes[3];
  if ((flags >> 4) & 1) return null;
  const envSizes = [0, 32, 48, 48, 64];
  const wkbOff = 8 + (envSizes[(flags >> 1) & 7] || 0);
  const dv = new DataView(bytes.buffer, bytes.byteOffset + wkbOff);
  return _wkbParse(dv, { o: 0 }).geom;
}

function _wkbParse(dv, s) {
  const le = dv.getUint8(s.o) === 1; s.o++;
  const tc = le ? dv.getUint32(s.o, true) : dv.getUint32(s.o, false); s.o += 4;
  if (tc & 0x20000000) s.o += 4;
  const raw = tc & 0xFFFF;
  let bt = raw > 3000 ? raw - 3000 : raw > 2000 ? raw - 2000 : raw > 1000 ? raw - 1000 : raw;
  const nd = raw > 3000 ? 4 : (raw > 1000 || (tc & 0x80000000) || (tc & 0x40000000)) ? 3 : 2;
  const st = nd * 8;
  const rf = o => le ? dv.getFloat64(o, true) : dv.getFloat64(o, false);
  const ri = o => le ? dv.getUint32(o, true) : dv.getUint32(o, false);
  const rPt  = () => { const p = [rf(s.o), rf(s.o + 8)]; s.o += st; return p; };
  const rPts = () => { const n = ri(s.o); s.o += 4; const a = []; for(let i=0;i<n;i++) a.push(rPt()); return a; };
  switch (bt) {
    case 1: return { geom: { type: 'Point', coordinates: rPt() } };
    case 2: return { geom: { type: 'LineString', coordinates: rPts() } };
    case 3: { const n = ri(s.o); s.o += 4; const rings = []; for(let i=0;i<n;i++) rings.push(rPts()); return { geom: { type: 'Polygon', coordinates: rings } }; }
    case 4: { const n = ri(s.o); s.o += 4; const pts = []; for(let i=0;i<n;i++) pts.push(_wkbParse(dv,s).geom.coordinates); return { geom: { type: 'MultiPoint', coordinates: pts } }; }
    case 5: { const n = ri(s.o); s.o += 4; const ls = []; for(let i=0;i<n;i++) ls.push(_wkbParse(dv,s).geom.coordinates); return { geom: { type: 'MultiLineString', coordinates: ls } }; }
    case 6: { const n = ri(s.o); s.o += 4; const ps = []; for(let i=0;i<n;i++) ps.push(_wkbParse(dv,s).geom.coordinates); return { geom: { type: 'MultiPolygon', coordinates: ps } }; }
    default: return { geom: null };
  }
}

/* ─── GPSログ・GPXインポート ─── */
let _trackSegments = [], _trackLines = [], _trackActive = false, _importedTrackLine = null;
let currentLocationMarker = null, currentLocationCircle = null, _lastKnownPos = null;
let _watchId = null, _follow = false, _gpsInitDone = false, _lastProgrammaticPan = 0;
let _lastTrackPoint = null;
let _wakeLock = null;

const GPS_MAX_LOG_ACCURACY  = 50;
const GPS_MAX_JUMP_SPEED    = 50;
const GPS_GAP_THRESHOLD_MS  = 30000; /* 30秒以上空いたら新セグメント */

function _latLngDistM(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const φ1 = lat1 * Math.PI / 180, φ2 = lat2 * Math.PI / 180;
  const dφ = (lat2 - lat1) * Math.PI / 180, dλ = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dφ/2)**2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(dλ/2)**2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/* ─── ウェイポイント・調査セッション ─── */
let _waypoints = [];
let _surveyId = null, _surveyName = '', _surveyFolderId = null, _surveyStartedAt = null, _autoSaveTimer = null;

const _IDB_STORE = 'surveys', _IDB_FOLDER_STORE = 'folders';
let _idb = null;

function _openIDB() {
  if (_idb) return Promise.resolve(_idb);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(_IDB_NAME, 2);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(_IDB_STORE)) db.createObjectStore(_IDB_STORE, { keyPath: 'id', autoIncrement: true });
      if (!db.objectStoreNames.contains(_IDB_FOLDER_STORE)) db.createObjectStore(_IDB_FOLDER_STORE, { keyPath: 'id', autoIncrement: true });
    };
    req.onsuccess = e => { _idb = e.target.result; resolve(_idb); };
    req.onerror   = e => reject(e.target.error);
  });
}
async function _idbPut(obj) {
  const db = await _openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(_IDB_STORE, 'readwrite');
    const req = obj.id != null ? tx.objectStore(_IDB_STORE).put(obj) : tx.objectStore(_IDB_STORE).add(obj);
    req.onsuccess = e => { obj.id = e.target.result; resolve(obj); };
    req.onerror   = e => reject(e.target.error);
  });
}
async function _idbGetAll() {
  const db = await _openIDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(_IDB_STORE, 'readonly').objectStore(_IDB_STORE).getAll();
    req.onsuccess = e => resolve([...e.target.result].reverse());
    req.onerror   = e => reject(e.target.error);
  });
}
async function _idbDelete(id) {
  const db = await _openIDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(_IDB_STORE, 'readwrite').objectStore(_IDB_STORE).delete(id);
    req.onsuccess = () => resolve();
    req.onerror   = e => reject(e.target.error);
  });
}
async function _idbPutFolder(obj) {
  const db = await _openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(_IDB_FOLDER_STORE, 'readwrite');
    const req = obj.id != null ? tx.objectStore(_IDB_FOLDER_STORE).put(obj) : tx.objectStore(_IDB_FOLDER_STORE).add(obj);
    req.onsuccess = e => { obj.id = e.target.result; resolve(obj); };
    req.onerror   = e => reject(e.target.error);
  });
}
async function _idbGetAllFolders() {
  const db = await _openIDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(_IDB_FOLDER_STORE, 'readonly').objectStore(_IDB_FOLDER_STORE).getAll();
    req.onsuccess = e => resolve([...e.target.result]);
    req.onerror   = e => reject(e.target.error);
  });
}
async function _idbDeleteFolder(id) {
  const db = await _openIDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(_IDB_FOLDER_STORE, 'readwrite').objectStore(_IDB_FOLDER_STORE).delete(id);
    req.onsuccess = () => resolve();
    req.onerror   = e => reject(e.target.error);
  });
}
async function _idbOrphanSurveys(folderId) {
  const db = await _openIDB();
  const surveys = await _idbGetAll();
  const toUpdate = surveys.filter(s => s.folderId === folderId);
  if (!toUpdate.length) return;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(_IDB_STORE, 'readwrite');
    const store = tx.objectStore(_IDB_STORE);
    for (const s of toUpdate) { s.folderId = null; store.put(s); }
    tx.oncomplete = () => resolve();
    tx.onerror = e => reject(e.target.error);
  });
}

function _autoSaveSurvey() {
  clearTimeout(_autoSaveTimer);
  _autoSaveTimer = setTimeout(async () => {
    if (!_surveyName && !_totalPoints() && !_waypoints.length) return;
    try {
      const survey = {
        id: _surveyId ?? undefined,
        name: _surveyName || new Date().toLocaleString('ja-JP'),
        folderId: _surveyFolderId ?? null,
        startedAt: _surveyStartedAt || new Date().toISOString(),
        savedAt: new Date().toISOString(),
        segments: _trackSegments.map(s => s.map(p => ({ lat: p.lat, lng: p.lng, ts: p.ts }))),
        waypoints: _waypoints.map(w => ({ lat: w.lat, lng: w.lng, comment: w.comment, ts: w.ts, photoData: w.photoData || null })),
      };
      const saved = await _idbPut(survey);
      _surveyId = saved.id;
    } catch (e) { console.error('自動保存失敗:', e); }
  }, 500);
}

function _compressImage(file) {
  return new Promise(resolve => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const MAX = 1200; let w = img.width, h = img.height;
      if (w > MAX || h > MAX) { if (w > h) { h = Math.round(h * MAX / w); w = MAX; } else { w = Math.round(w * MAX / h); h = MAX; } }
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(img, 0, 0, w, h);
      resolve(cv.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
}

function _addWaypoint(latlng, comment, photoData) {
  photoData = photoData || null;
  const ts = new Date().toISOString();
  const hasPhoto = !!photoData;
  var marker;
  if (hasPhoto) {
    var photoIcon = L.divIcon({
      html: '<svg width="32" height="40" viewBox="0 0 32 40"><path d="M16 0C8 0 2 6.3 2 14c0 10 14 26 14 26s14-16 14-26C30 6.3 24 0 16 0z" fill="#1565c0" stroke="white" stroke-width="1.5"/><text x="16" y="20" text-anchor="middle" font-size="13" fill="white">📷</text></svg>',
      className: '', iconSize: [32, 40], iconAnchor: [16, 40], popupAnchor: [0, -38]
    });
    marker = L.marker([latlng.lat, latlng.lng], { icon: photoIcon, pane: 'gpxPane' }).addTo(map);
  } else {
    var pinIcon = L.divIcon({
      html: '📍', className: 'emoji-marker', iconSize: [28, 28], iconAnchor: [14, 28], popupAnchor: [0, -28]
    });
    marker = L.marker([latlng.lat, latlng.lng], { icon: pinIcon, pane: 'gpxPane' }).addTo(map);
  }
  let popup = comment ? `<b>${hasPhoto ? '📷' : '📍'} ${comment}</b>` : (hasPhoto ? '<b>📷 写真</b>' : '');
  if (hasPhoto) popup += `<br><img src="${photoData}" style="max-width:220px;border-radius:6px;margin-top:5px;display:block">`;
  if (popup) marker.bindPopup(popup);
  _waypoints.push({ lat: latlng.lat, lng: latlng.lng, comment, ts, photoData, marker });
  _autoSaveSurvey();
  _buildTrackCtrl();
}
function _clearWaypoints() {
  _waypoints.forEach(w => { try { map.removeLayer(w.marker); } catch (_) {} });
  _waypoints = [];
}

function _showWaypointDialog(latlng, initialPhoto) {
  initialPhoto = initialPhoto || null;
  let photoData = initialPhoto;
  const titleIcon = photoData ? '📷' : '📍';
  const titleText = photoData ? '写真ポイントを追加' : 'ポイントを追加';
  const ov = document.createElement('div');
  ov.className = 'survey-overlay';
  ov.innerHTML = `<div class="survey-dialog">
    <div class="survey-dialog-title">${titleIcon} ${titleText}</div>
    <input id="wptInput" type="text" placeholder="コメント（任意）" maxlength="80">
    <div id="wptPhotoWrap" style="${photoData ? '' : 'display:none;'}margin-top:6px">
      <img id="wptPhotoImg" style="max-width:100%;border-radius:8px;display:block" ${photoData ? `src="${photoData}"` : ''}>
      <button id="wptPhotoRemove" class="survey-hbtn survey-del" style="margin-top:5px;font-size:11px">✕ 写真を削除</button>
    </div>
    <div class="survey-dialog-btns">
      <button id="wptCancel">キャンセル</button>
      <button id="wptOk" class="survey-ok">追加</button>
    </div>
  </div>`;
  document.body.appendChild(ov);
  const inp = ov.querySelector('#wptInput');
  const wrap = ov.querySelector('#wptPhotoWrap');
  setTimeout(() => inp.focus(), 80);
  ov.querySelector('#wptPhotoRemove').onclick = () => { photoData = null; wrap.style.display = 'none'; };
  const doAdd = () => { const c = inp.value.trim(); ov.remove(); _addWaypoint(latlng, c, photoData); };
  ov.querySelector('#wptOk').onclick = doAdd;
  ov.querySelector('#wptCancel').onclick = () => ov.remove();
  inp.onkeydown = e => { if (e.key === 'Enter') doAdd(); if (e.key === 'Escape') ov.remove(); };
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

async function _showSurveyManager() {
  let surveys, folders;
  try { [surveys, folders] = await Promise.all([_idbGetAll(), _idbGetAllFolders()]); }
  catch (_) { toast('履歴の読み込みに失敗しました', 2000); return; }
  const ov = document.createElement('div');
  ov.className = 'survey-overlay';
  document.body.appendChild(ov);
  const hasCurrent = _totalPoints() > 0 || _waypoints.length > 0;
  const esc = s => (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const renderSurveyRow = s => {
    const pts = s.segments.reduce((n, sg) => n + sg.length, 0);
    const d = new Date(s.startedAt).toLocaleString('ja-JP', { month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit' });
    return `<div class="survey-row">
      <div class="survey-row-info"><b>${esc(s.name)}</b><span>${d} ｜ ${pts}pt ${s.waypoints.length}wpt</span></div>
      <div class="survey-row-btns">
        <button class="survey-hbtn" data-id="${s.id}" data-action="load">🗺 表示</button>
        <button class="survey-hbtn" data-id="${s.id}" data-action="gpx">💾 GPX</button>
        <button class="survey-hbtn survey-del" data-id="${s.id}" data-action="del">🗑</button>
      </div>
    </div>`;
  };
  const renderGrouped = () => {
    let html = '';
    for (const folder of folders) {
      const fs = surveys.filter(s => s.folderId === folder.id);
      html += `<div class="survey-folder-header"><span>📁 ${esc(folder.name)}</span>
        <div class="survey-folder-actions">
          ${fs.length ? `<button class="survey-hbtn" data-folder-id="${folder.id}" data-action="folder-zip">📥 ZIPダウンロード</button>` : ''}
          <button class="survey-hbtn survey-del" data-folder-id="${folder.id}" data-action="folder-del">🗑 削除</button>
        </div></div>`;
      html += fs.length ? fs.map(renderSurveyRow).join('') : '<div class="survey-empty-folder">（調査なし）</div>';
    }
    const unclassified = surveys.filter(s => !s.folderId);
    if (unclassified.length) { html += `<div class="survey-folder-header"><span>📁 未分類</span></div>`; html += unclassified.map(renderSurveyRow).join(''); }
    if (!html) html = '<div class="survey-empty">保存された調査はありません</div>';
    return html;
  };
  const folderOptions = () => folders.map(f => `<option value="${f.id}" ${_surveyFolderId === f.id ? 'selected' : ''}>${esc(f.name)}</option>`).join('');
  const buildContent = () => {
    const curHtml = hasCurrent ? `
      <div class="survey-section-title">現在の調査</div>
      <div class="survey-cur-row"><input id="surveyNameInp" type="text" placeholder="調査名（未設定）" maxlength="40" value="${esc(_surveyName)}"></div>
      <div class="survey-cur-row">
        <select id="surveyFolderSel" class="survey-folder-sel"><option value="">── 未分類 ──</option>${folderOptions()}</select>
        <button id="surveyNameSave" class="survey-ok survey-hbtn">保存</button>
      </div>` : '';
    return `<div class="survey-history-box">
      <div class="survey-history-title">🗂 調査管理</div>
      <button id="newFolderBtn" class="survey-hbtn survey-new-folder-btn">📁 新しいフォルダを作成</button>
      ${curHtml}
      <div class="survey-section-title" style="margin-top:6px">調査履歴</div>
      <div id="surveyGroupedList" class="survey-history-list">${renderGrouped()}</div>
      <button id="surveyManagerClose" class="survey-hbtn" style="margin-top:6px">閉じる</button>
    </div>`;
  };
  const refresh = () => { ov.innerHTML = buildContent(); bindEvents(); };
  refresh();
  function bindEvents() {
    ov.querySelector('#surveyManagerClose').onclick = () => ov.remove();
    ov.onclick = e => { if (e.target === ov) ov.remove(); };
    ov.querySelector('#newFolderBtn').onclick = () => {
      const btn = ov.querySelector('#newFolderBtn');
      const row = document.createElement('div'); row.className = 'survey-cur-row';
      row.innerHTML = `<input id="newFolderInp" type="text" placeholder="フォルダ名を入力" maxlength="40" style="flex:1">
        <button id="newFolderCancel" class="survey-hbtn">✕</button>
        <button id="newFolderOk" class="survey-ok survey-hbtn">作成</button>`;
      btn.replaceWith(row);
      const inp = row.querySelector('#newFolderInp'); setTimeout(() => inp.focus(), 50);
      const doCreate = async () => {
        const name = inp.value.trim(); if (!name) { inp.focus(); return; }
        const folder = await _idbPutFolder({ name, createdAt: new Date().toISOString() });
        folders.push(folder); refresh();
      };
      row.querySelector('#newFolderOk').onclick = doCreate;
      row.querySelector('#newFolderCancel').onclick = refresh;
      inp.onkeydown = e => { if (e.key === 'Enter') doCreate(); if (e.key === 'Escape') refresh(); };
    };
    if (hasCurrent) {
      ov.querySelector('#surveyNameSave').onclick = () => {
        const n = ov.querySelector('#surveyNameInp').value.trim();
        const fid = ov.querySelector('#surveyFolderSel').value;
        if (n) { _surveyName = n; if (!_surveyStartedAt) _surveyStartedAt = new Date().toISOString(); }
        _surveyFolderId = fid ? parseInt(fid) : null;
        _autoSaveSurvey(); toast('調査を保存しました', 1500); ov.remove(); _buildTrackCtrl();
      };
    }
    ov.querySelector('#surveyGroupedList').addEventListener('click', async e => {
      const btn = e.target.closest('[data-action]'); if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'load') { const s = surveys.find(x => x.id === parseInt(btn.dataset.id)); if (s) { ov.remove(); _loadSurveyOnMap(s); } }
      else if (action === 'gpx') { const s = surveys.find(x => x.id === parseInt(btn.dataset.id)); if (s) _exportSurveyGPX(s); }
      else if (action === 'del') {
        const id = parseInt(btn.dataset.id); const s = surveys.find(x => x.id === id);
        if (!s || !confirm(`「${s.name}」を削除しますか？`)) return;
        await _idbDelete(id); surveys = surveys.filter(x => x.id !== id);
        if (id === _surveyId) {
          _trackSegments = []; _trackLines.forEach(l => { try { map.removeLayer(l); } catch(_){} }); _trackLines = [];
          _clearWaypoints(); _surveyId = null; _surveyName = ''; _surveyFolderId = null; _surveyStartedAt = null;
          ov.remove(); _buildTrackCtrl(); return;
        }
        ov.querySelector('#surveyGroupedList').innerHTML = renderGrouped();
      } else if (action === 'folder-zip') {
        const fid = parseInt(btn.dataset.folderId); const fs = surveys.filter(s => s.folderId === fid);
        const folder = folders.find(f => f.id === fid); _exportFolderZip(fs, folder?.name || 'フォルダ');
      } else if (action === 'folder-del') {
        const fid = parseInt(btn.dataset.folderId); const folder = folders.find(f => f.id === fid);
        const fSurveys = surveys.filter(s => s.folderId === fid);
        const msg = fSurveys.length ? `「${folder?.name}」フォルダを削除しますか？\n（調査${fSurveys.length}件は未分類に移動します）` : `「${folder?.name}」フォルダを削除しますか？`;
        if (!confirm(msg)) return;
        await _idbOrphanSurveys(fid); await _idbDeleteFolder(fid);
        surveys.forEach(s => { if (s.folderId === fid) s.folderId = null; });
        folders = folders.filter(f => f.id !== fid);
        if (_surveyFolderId === fid) _surveyFolderId = null;
        ov.querySelector('#surveyGroupedList').innerHTML = renderGrouped();
      }
    });
  }
}

function _loadSurveyOnMap(survey) {
  _clearWaypoints();
  _trackLines.forEach(l => { try { map.removeLayer(l); } catch (_) {} });
  _trackLines = []; _trackSegments = [];
  _trackSegments = survey.segments.map(s => s.map(p => ({ lat: p.lat, lng: p.lng, ts: p.ts })));
  _trackSegments.forEach((seg, i) => {
    if (seg.length >= 2) _trackLines[i] = L.polyline(seg.map(p => [p.lat, p.lng]), { color: '#e53935', weight: 4, opacity: 0.85, pane: 'gpxPane' }).addTo(map);
  });
  survey.waypoints.forEach(w => _addWaypoint({ lat: w.lat, lng: w.lng }, w.comment, w.photoData || null));
  const allPts = _trackSegments.flat();
  if (allPts.length) map.fitBounds(L.latLngBounds(allPts.map(p => [p.lat, p.lng])), { padding: [20, 20] });
  _surveyId = survey.id; _surveyName = survey.name; _surveyFolderId = survey.folderId ?? null; _surveyStartedAt = survey.startedAt;
  toast(`「${survey.name}」を読み込みました`, 2000); _buildTrackCtrl();
}

function _buildGPX(survey) {
  const esc = s => (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="GeoForest Map" xmlns="http://www.topografix.com/GPX/1/1">\n`;
  for (const w of survey.waypoints) {
    xml += `  <wpt lat="${w.lat}" lon="${w.lng}">\n    <time>${w.ts}</time>\n`;
    if (w.comment) xml += `    <name>${esc(w.comment)}</name>\n    <cmt>${esc(w.comment)}</cmt>\n`;
    if (w.photoFile) xml += `    <link href="photos/${esc(w.photoFile)}"><text>${esc(w.comment || 'photo')}</text></link>\n`;
    xml += `  </wpt>\n`;
  }
  xml += `  <trk><name>${esc(survey.name)}</name>\n`;
  for (const seg of survey.segments) {
    if (!seg.length) continue;
    xml += `    <trkseg>\n`;
    for (const p of seg) xml += `      <trkpt lat="${p.lat}" lon="${p.lng}"><time>${p.ts}</time></trkpt>\n`;
    xml += `    </trkseg>\n`;
  }
  xml += `  </trk>\n</gpx>`;
  return xml;
}

function _buildSurveyZipContent(survey) {
  const photos = [];
  const waypoints = survey.waypoints.map((w, i) => {
    if (!w.photoData) return w;
    const safe = (w.comment || '').replace(/[^\w぀-鿿]/g, '_').slice(0, 20);
    const fname = `${String(i + 1).padStart(3, '0')}${safe ? '_' + safe : ''}.jpg`;
    photos.push({ fname, dataUrl: w.photoData });
    return { ...w, photoFile: fname };
  });
  return { gpxContent: _buildGPX({ ...survey, waypoints }), photos };
}

function _exportSurveyGPX(survey) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([_buildGPX(survey)], { type: 'application/gpx+xml' }));
  a.download = `${new Date(survey.startedAt).toISOString().slice(0,10)}_${survey.name.replace(/[^\w぀-鿿]/g,'_')}.gpx`;
  a.click();
}
function _exportCurrentGPX() {
  if (!_totalPoints() && !_waypoints.length) { toast('記録がありません', 1500); return; }
  _exportSurveyGPX({ name: _surveyName || new Date().toLocaleString('ja-JP'), startedAt: _surveyStartedAt || new Date().toISOString(), segments: _trackSegments, waypoints: _waypoints });
}

async function _exportFolderZip(surveys, folderName) {
  if (!surveys.length) { toast('調査データがありません', 1500); return; }
  toast('ZIP 作成中...', 3000);
  try {
    const zip = new JSZip();
    for (const s of surveys) {
      const date = new Date(s.startedAt).toISOString().slice(0, 10);
      const safeName = s.name.replace(/[^\w぀-鿿]/g, '_');
      const dir = `${date}_${safeName}`;
      const { gpxContent, photos } = _buildSurveyZipContent(s);
      zip.file(`${dir}/track.gpx`, gpxContent);
      for (const { fname, dataUrl } of photos) { zip.file(`${dir}/photos/${fname}`, dataUrl.split(',')[1], { base64: true }); }
    }
    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${folderName.replace(/[^\w぀-鿿]/g, '_')}_${new Date().toISOString().slice(0, 10)}.zip`;
    a.click();
    toast('ZIPダウンロード完了', 2000);
  } catch (e) { toast('ZIP作成に失敗しました', 2000); console.error(e); }
}

function _currentSeg() { return _trackSegments.length ? _trackSegments[_trackSegments.length - 1] : null; }
function _totalPoints() { return _trackSegments.reduce((s, seg) => s + seg.length, 0); }

function _updateTrackLine() {
  const seg = _currentSeg(); if (!seg || seg.length < 2) return;
  const idx = _trackSegments.length - 1; const latlngs = seg.map(p => [p.lat, p.lng]);
  if (_trackLines[idx]) { _trackLines[idx].setLatLngs(latlngs); }
  else { _trackLines[idx] = L.polyline(latlngs, { color: '#e53935', weight: 4, opacity: 0.85, pane: 'gpxPane' }).addTo(map); }
}

function _importGPX(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const gpx = new DOMParser().parseFromString(e.target.result, 'application/xml');
      const segs = Array.from(gpx.querySelectorAll('trkseg'));
      const latlngs = segs.map(seg => Array.from(seg.querySelectorAll('trkpt')).map(p => [parseFloat(p.getAttribute('lat')), parseFloat(p.getAttribute('lon'))])).filter(s => s.length > 0);
      const totalPts = latlngs.reduce((n, s) => n + s.length, 0);
      if (!totalPts) { toast('トラックポイントが見つかりません', 2500); return; }
      if (_importedTrackLine) map.removeLayer(_importedTrackLine);
      _importedTrackLine = L.polyline(latlngs, { color: '#e53935', weight: 4, opacity: 0.9, pane: 'gpxPane' }).addTo(map);
      map.fitBounds(_importedTrackLine.getBounds(), { padding: [40, 40] });
      toast(`GPX読み込み完了（${totalPts}点・${latlngs.length}区間）`, 2000); _buildTrackCtrl();
    } catch(_) { toast('GPXの読み込みに失敗しました', 2500); }
  };
  reader.readAsText(file);
}

function _appendImportBtn(div) {
  const lbl = document.createElement('label'); lbl.className = 'track-btn'; lbl.textContent = '📂 ファイル読込';
  const inp = document.createElement('input'); inp.type = 'file';
  inp.accept = '.gpx,.tif,.tiff,.geojson,.json,.gpkg,.zip'; inp.style.display = 'none';
  inp.onchange = e => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    const name = file.name.toLowerCase();
    if (name.endsWith('.gpx')) _importGPX(file);
    else if (name.endsWith('.tif') || name.endsWith('.tiff')) _loadGeoTIFF(file);
    else if (name.endsWith('.geojson') || name.endsWith('.json')) _loadGeoJSON(file);
    else if (name.endsWith('.gpkg')) _loadGPKG(file);
    else if (name.endsWith('.zip')) _loadSurveyZip(file);
  };
  lbl.appendChild(inp); div.appendChild(lbl);
}

async function _loadSurveyZip(file) {
  toast('ZIP 読み込み中...', 3000);
  try {
    const zip = await JSZip.loadAsync(file);
    const gpxPaths = Object.keys(zip.files).filter(p => p.endsWith('track.gpx'));
    if (!gpxPaths.length) { toast('調査データが見つかりません', 2500); return; }
    let loaded = 0;
    for (const gpxPath of gpxPaths) {
      const dir = gpxPath.replace('track.gpx', '');
      const dirBase = dir.replace(/\/$/, '');
      const surveyName = dirBase.replace(/^\d{4}-\d{2}-\d{2}_?/, '') || file.name.replace(/\.zip$/i, '');
      const dateMatch = dirBase.match(/^(\d{4}-\d{2}-\d{2})/);
      const gpxText = await zip.files[gpxPath].async('string');
      const gpx = new DOMParser().parseFromString(gpxText, 'application/xml');
      const segments = [];
      for (const trkseg of gpx.querySelectorAll('trkseg')) {
        const pts = Array.from(trkseg.querySelectorAll('trkpt')).map(p => ({ lat: parseFloat(p.getAttribute('lat')), lng: parseFloat(p.getAttribute('lon')), ts: p.querySelector('time')?.textContent || new Date().toISOString() }));
        if (pts.length) segments.push(pts);
      }
      const waypoints = [];
      for (const wpt of gpx.querySelectorAll('wpt')) {
        const lat = parseFloat(wpt.getAttribute('lat')), lng = parseFloat(wpt.getAttribute('lon'));
        const comment = wpt.querySelector('name')?.textContent || '';
        const ts = wpt.querySelector('time')?.textContent || new Date().toISOString();
        const href = wpt.querySelector('link')?.getAttribute('href') || '';
        let photoData = null;
        if (href) { const photoPath = dir + href; const photoFile = zip.files[photoPath]; if (photoFile) { const b64 = await photoFile.async('base64'); photoData = `data:image/jpeg;base64,${b64}`; } }
        waypoints.push({ lat, lng, comment, ts, photoData });
      }
      const survey = { name: surveyName || '読み込み調査', folderId: null, startedAt: dateMatch ? `${dateMatch[1]}T00:00:00.000Z` : new Date().toISOString(), savedAt: new Date().toISOString(), segments, waypoints };
      await _idbPut(survey); loaded++;
    }
    toast(`${loaded}件の調査を読み込みました`, 2500); _showSurveyManager();
  } catch (e) { toast('ZIP読み込みに失敗しました', 2500); console.error(e); }
}

function _buildTrackCtrl() {
  const div = document.getElementById('trackCtrl'); if (!div) return;
  div.innerHTML = '';
  if (_trackActive) {
    const info = document.createElement('div'); info.className = 'track-info'; info.id = 'trackInfo';
    const segCount = _trackSegments.length; const wptPart = _waypoints.length ? ` ${_waypoints.length}wpt` : '';
    info.textContent = `🔴 記録中 ${_totalPoints()}点${wptPart}${segCount > 1 ? ' (' + segCount + '区間)' : ''}`;
    div.appendChild(info);
    const stopBtn = document.createElement('button'); stopBtn.className = 'track-btn'; stopBtn.textContent = '⏹ 停止';
    stopBtn.onclick = () => { _trackActive = false; _releaseWakeLock(); _autoSaveSurvey(); _buildTrackCtrl(); };
    div.appendChild(stopBtn);
  } else if (_totalPoints() > 0 || _waypoints.length > 0) {
    const resumeBtn = document.createElement('button'); resumeBtn.className = 'track-btn'; resumeBtn.textContent = '⏺ 続けてログ開始';
    resumeBtn.onclick = () => { _trackSegments.push([]); _lastTrackPoint = null; _trackActive = true; _startGPS(); _acquireWakeLock(); toast('新しい区間を開始しました', 1500); _buildTrackCtrl(); };
    div.appendChild(resumeBtn);
    const gpxBtn = document.createElement('button'); gpxBtn.className = 'track-btn'; gpxBtn.textContent = '💾 GPX書き出し';
    gpxBtn.onclick = _exportCurrentGPX; div.appendChild(gpxBtn);
    const mgrBtn = document.createElement('button'); mgrBtn.className = 'track-btn'; mgrBtn.textContent = '🗂 管理';
    mgrBtn.onclick = _showSurveyManager; div.appendChild(mgrBtn);
    const clrBtn = document.createElement('button'); clrBtn.className = 'track-btn'; clrBtn.textContent = '🗑 消去';
    clrBtn.onclick = () => {
      _trackSegments = []; _trackLines.forEach(l => { if (l) map.removeLayer(l); }); _trackLines = [];
      _clearWaypoints(); _surveyId = null; _surveyName = ''; _surveyFolderId = null; _surveyStartedAt = null; _releaseWakeLock(); _buildTrackCtrl();
    };
    div.appendChild(clrBtn);
  } else {
    const startBtn = document.createElement('button'); startBtn.className = 'track-btn'; startBtn.textContent = '⏺ ログ開始';
    startBtn.onclick = () => { _surveyStartedAt = new Date().toISOString(); _surveyId = null; _trackSegments.push([]); _lastTrackPoint = null; _trackActive = true; _startGPS(); _acquireWakeLock(); toast('ログ記録を開始しました', 1500); _buildTrackCtrl(); };
    div.appendChild(startBtn);
    _appendImportBtn(div);
    const mgrBtn = document.createElement('button'); mgrBtn.className = 'track-btn'; mgrBtn.textContent = '🗂 管理';
    mgrBtn.onclick = _showSurveyManager; div.appendChild(mgrBtn);
    if (_importedTrackLine) {
      const clrBtn = document.createElement('button'); clrBtn.className = 'track-btn'; clrBtn.textContent = '🗑 GPX消去';
      clrBtn.onclick = () => { map.removeLayer(_importedTrackLine); _importedTrackLine = null; _buildTrackCtrl(); };
      div.appendChild(clrBtn);
    }
  }
}

const trackControl = L.control({ position: 'bottomright' });
trackControl.onAdd = function() {
  const div = L.DomUtil.create('div', 'track-ctrl'); div.id = 'trackCtrl';
  L.DomEvent.disableClickPropagation(div); L.DomEvent.disableScrollPropagation(div);
  return div;
};
trackControl.addTo(map);
setTimeout(_buildTrackCtrl, 0);

/* ─── カメラ・ポイント・印刷 ボタン群 ─── */
(function() {
  function _currentLatlng() {
    if (_lastKnownPos) return L.latLng(_lastKnownPos.coords.latitude, _lastKnownPos.coords.longitude);
    return map.getCenter();
  }
  function _onPointBtn() { _showWaypointDialog(_currentLatlng()); }
  const camInput = document.getElementById('cameraInput');
  function _onCameraBtn() {
    camInput.value = '';
    camInput.onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      const latlng = _currentLatlng(); const photoData = await _compressImage(file);
      _showWaypointDialog(latlng, photoData);
    };
    camInput.click();
  }
  function _onPrintBtn() { if (window._openPrintFrame) window._openPrintFrame(); }
  const actionControl = L.control({ position: 'topleft' });
  actionControl.onAdd = function() {
    const div = L.DomUtil.create('div', 'action-ctrl');
    [
      { id: 'btnCamera',      icon: '📷', title: '写真を撮る',       fn: _onCameraBtn    },
      { id: 'btnPoint',       icon: '📍', title: 'ポイントを追加',    fn: _onPointBtn     },
      { id: 'btnPrint',       icon: '🖨️', title: '印刷',             fn: _onPrintBtn     },
      { id: 'btnClearPhotos', icon: '🗑️', title: '写真ピンをクリア',  fn: _onClearPhotos  },
    ].forEach(b => {
      const btn = L.DomUtil.create('button', 'action-btn', div);
      btn.id = b.id; btn.title = b.title; btn.setAttribute('aria-label', b.title); btn.textContent = b.icon;
      L.DomEvent.on(btn, 'mousedown dblclick touchstart', L.DomEvent.stopPropagation)
               .on(btn, 'click', L.DomEvent.stop)
               .on(btn, 'click', b.fn);
    });
    return div;
  };
  actionControl.addTo(map);
  document.getElementById('btnClearPhotos').style.display = 'none';
})();

/* ─── GPS 制御 ─── */
function _startGPS() {
  if (_watchId !== null || !navigator.geolocation) return;
  _watchId = navigator.geolocation.watchPosition(
    pos => {
      _lastKnownPos = pos; window._lastKnownPos = pos;
      const latlng = [pos.coords.latitude, pos.coords.longitude];
      if (!_gpsInitDone) {
        _gpsInitDone = true; _lastProgrammaticPan = Date.now();
        map.setView(latlng, Math.max(map.getZoom(), currentLocationZoom), { animate: true });
        const btn = document.getElementById('btnCurrentLoc'); if (btn) btn.classList.remove('loading');
      } else if (_follow) {
        _lastProgrammaticPan = Date.now(); map.panTo(latlng, { animate: true, duration: 0.5 });
      }
      if (!currentLocationMarker) {
        currentLocationMarker = L.circleMarker(latlng, { radius: 8, color: '#2979ff', fillColor: '#3399ff', fillOpacity: 0.9, weight: 2 }).addTo(map);
      } else { currentLocationMarker.setLatLng(latlng); }
      if (currentLocationCircle) map.removeLayer(currentLocationCircle);
      if (pos.coords.accuracy) { currentLocationCircle = L.circle(latlng, { radius: pos.coords.accuracy, color: '#2979ff', weight: 1, fillColor: '#2979ff', fillOpacity: 0.1 }).addTo(map); }
      if (_trackActive) {
        const acc = pos.coords.accuracy || 999, lat = pos.coords.latitude, lng = pos.coords.longitude, ts = pos.timestamp;
        /* ③ギャップ検出: 前点から30秒以上空いたら自動で新セグメント */
        if (_lastTrackPoint) {
          const gapMs = ts - new Date(_lastTrackPoint.ts).getTime();
          if (gapMs > GPS_GAP_THRESHOLD_MS) {
            _trackSegments.push([]);
            _lastTrackPoint = null;
            toast(`${Math.round(gapMs / 1000)}秒のギャップを検出、新区間を開始`, 2000);
            _buildTrackCtrl();
          }
        }
        const seg = _currentSeg();
        if (seg) {
          const info = document.getElementById('trackInfo'); const segCount = _trackSegments.length; let skip = false;
          if (acc > GPS_MAX_LOG_ACCURACY) skip = true;
          if (!skip && _lastTrackPoint) {
            const dt = (ts - _lastTrackPoint.ts) / 1000;
            if (dt > 0 && _latLngDistM(_lastTrackPoint.lat, _lastTrackPoint.lng, lat, lng) / dt > GPS_MAX_JUMP_SPEED) skip = true;
          }
          const wptPart = _waypoints.length ? ` ${_waypoints.length}wpt` : '';
          if (skip) { if (info) info.textContent = `🔴 記録中 ${_totalPoints()}点${wptPart}${segCount > 1 ? ' (' + segCount + '区間)' : ''} ⚠️${Math.round(acc)}m`; }
          else { seg.push({ lat, lng, ts: new Date(ts).toISOString() }); _lastTrackPoint = { lat, lng, ts }; _updateTrackLine(); _autoSaveSurvey(); if (info) info.textContent = `🔴 記録中 ${_totalPoints()}点${wptPart}${segCount > 1 ? ' (' + segCount + '区間)' : ''}`; }
        }
      }
    },
    () => { toast('現在地を取得できませんでした', 3000); const btn = document.getElementById('btnCurrentLoc'); if (btn) btn.classList.remove('loading'); _watchId = null; },
    { enableHighAccuracy: _isMobile, timeout: 30000, maximumAge: 5000 }
  );
}

/* ─── Wake Lock ─── */
async function _acquireWakeLock() {
  if (!('wakeLock' in navigator) || _wakeLock) return;
  try {
    _wakeLock = await navigator.wakeLock.request('screen');
    _wakeLock.addEventListener('release', () => { _wakeLock = null; });
  } catch (_) {}
}
function _releaseWakeLock() {
  if (_wakeLock) { try { _wakeLock.release(); } catch (_) {} _wakeLock = null; }
}

/* ② バックグラウンド復帰時にGPSウォッチを再起動 */
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (_trackActive) _acquireWakeLock();
  if (!navigator.geolocation) return;
  /* watchPositionはバックグラウンドで止まることがあるため再起動 */
  if (_watchId !== null) { navigator.geolocation.clearWatch(_watchId); _watchId = null; }
  _startGPS();
});

/* ─── スケールバー ─── */
L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);

/* 版数ラベル */
(function() {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;bottom:4px;right:6px;font-size:10px;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000;z-index:9999;pointer-events:none;';
  el.textContent = APP_VER;
  document.body.appendChild(el);
})();

/* ─── 印刷機能 ─── */
(function() {
  var _pfLandscape = false, _pfCenter = null, _pfBounds = null;
  var A4_W = 794, A4_H = 1123;
  function _pfUpdateFrame() {
    var box = document.getElementById('printFrameBox');
    var vw = window.innerWidth, vh = window.innerHeight, margin = 36, barH = 70;
    var aw = vw - margin * 2, ah = vh - barH - margin * 2, ratio = 297 / 210;
    var fw, fh;
    if (_pfLandscape) { if (aw / ratio <= ah) { fw = aw; fh = fw / ratio; } else { fh = ah; fw = fh * ratio; } }
    else { if (aw * ratio <= ah) { fw = aw; fh = fw * ratio; } else { fh = ah; fw = fh / ratio; } }
    box.style.width = fw + 'px'; box.style.height = fh + 'px';
    box.style.left = ((vw - fw) / 2) + 'px'; box.style.top = margin + 'px';
  }
  function _buildPrintMeta(title) {
    var now = new Date(); var pad = n => String(n).padStart(2, '0');
    var dateStr = now.getFullYear() + '/' + pad(now.getMonth() + 1) + '/' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes());
    var center = map.getCenter(), zoom = map.getZoom();
    document.getElementById('printHeaderMapTitle').textContent = title || APP_TITLE;
    document.getElementById('printHeaderMeta').textContent = dateStr + ' | 緯度 ' + center.lat.toFixed(5) + ' 経度 ' + center.lng.toFixed(5) + ' | Zoom ' + zoom;
    var scaleRaw = parseInt(document.getElementById('printScaleInput').value, 10);
    var scaleDom = document.getElementById('printHeaderScale'), mapScale = document.getElementById('printMapScale');
    if (scaleRaw > 0) { var txt = '縮尺 1/' + scaleRaw.toLocaleString(); scaleDom.textContent = txt; scaleDom.style.display = ''; mapScale.textContent = txt; mapScale.style.display = ''; }
    else { scaleDom.textContent = ''; scaleDom.style.display = 'none'; mapScale.textContent = ''; mapScale.style.display = 'none'; }
  }
  window._openPrintFrame = function() {
    _pfLandscape = false; _pfCenter = null; _pfBounds = null;
    document.getElementById('printFrameOrient').textContent = '横向き';
    document.getElementById('printFrame').classList.add('show'); _pfUpdateFrame();
  };
  document.getElementById('printFrameOrient').addEventListener('click', function() {
    _pfLandscape = !_pfLandscape;
    document.getElementById('printFrameOrient').textContent = _pfLandscape ? '縦向き' : '横向き';
    _pfUpdateFrame();
  });
  document.getElementById('printFrameCancel').addEventListener('click', function() { document.getElementById('printFrame').classList.remove('show'); });
  document.getElementById('printFrameNext').addEventListener('click', function() {
    var box = document.getElementById('printFrameBox'), mapEl = map.getContainer();
    var bRect = box.getBoundingClientRect(), mRect = mapEl.getBoundingClientRect();
    var tl = map.containerPointToLatLng(L.point(bRect.left - mRect.left, bRect.top - mRect.top));
    var br = map.containerPointToLatLng(L.point(bRect.right - mRect.left, bRect.bottom - mRect.top));
    _pfBounds = L.latLngBounds(tl, br); _pfCenter = _pfBounds.getCenter();
    document.getElementById('printFrame').classList.remove('show');
    document.getElementById('printMapTitle').value = ''; document.getElementById('printScaleInput').value = '';
    document.getElementById('printModal').classList.add('show');
    setTimeout(function() { document.getElementById('printMapTitle').focus(); }, 100);
  });
  window.addEventListener('resize', function() { if (document.getElementById('printFrame').classList.contains('show')) _pfUpdateFrame(); });
  document.getElementById('printCancel').addEventListener('click', function() { document.getElementById('printModal').classList.remove('show'); });
  document.getElementById('printOk').addEventListener('click', function() {
    var title = document.getElementById('printMapTitle').value.trim();
    document.getElementById('printModal').classList.remove('show');
    _buildPrintMeta(title);
    var hdr = document.getElementById('printHeader'); hdr.style.display = 'flex'; var hdrH = hdr.offsetHeight; hdr.style.display = '';
    document.getElementById('printNorthOnMap').style.top = (hdrH + 6) + 'px';
    var ds = document.getElementById('_pfDynStyle');
    if (!ds) { ds = document.createElement('style'); ds.id = '_pfDynStyle'; document.head.appendChild(ds); }
    ds.textContent = '@media print{#map{top:' + hdrH + 'px !important;height:calc(100vh - ' + hdrH + 'px) !important;}}';
    var s = document.getElementById('_pfOrientStyle');
    if (!s) { s = document.createElement('style'); s.id = '_pfOrientStyle'; document.head.appendChild(s); }
    s.textContent = _pfLandscape ? '@page{size:A4 landscape;}' : '@page{size:A4 portrait;}';
    var origCenter = map.getCenter(), origZoom = map.getZoom();
    var _isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (_pfBounds && _pfCenter && !_isIOS) {
      var paperW = _pfLandscape ? A4_H : A4_W, paperH = (_pfLandscape ? A4_W : A4_H) - hdrH;
      var mapEl = map.getContainer(), origW = mapEl.style.width, origH = mapEl.style.height, origSnap = map.options.zoomSnap;
      mapEl.style.width = paperW + 'px'; mapEl.style.height = paperH + 'px';
      map.invalidateSize({ animate: false }); map.options.zoomSnap = 0; map.fitBounds(_pfBounds, { animate: false, padding: [0, 0] });
      setTimeout(function() {
        window.print();
        window.addEventListener('afterprint', function() { map.options.zoomSnap = origSnap; _fitMapToVisualVP(); map.setView(origCenter, origZoom, { animate: false }); document.getElementById('printNorthOnMap').style.top = ''; ds.textContent = ''; }, { once: true });
      }, 600);
    } else if (_pfBounds && _pfCenter && _isIOS) {
      map.options.zoomSnap = 0; map.fitBounds(_pfBounds, { animate: false, padding: [0, 0] });
      var doneBtn = document.createElement('button');
      doneBtn.textContent = '✓ 完了・地図に戻る';
      doneBtn.style.cssText = 'position:fixed;bottom:calc(env(safe-area-inset-bottom) + 16px);left:50%;transform:translateX(-50%);z-index:99999;background:#0066ff;color:#fff;border:none;border-radius:22px;padding:13px 26px;font-size:14px;font-weight:bold;font-family:sans-serif;box-shadow:0 2px 12px rgba(0,0,0,0.3);white-space:nowrap;';
      document.body.appendChild(doneBtn);
      doneBtn.onclick = function() { doneBtn.remove(); map.options.zoomSnap = map.options.zoomSnap || 1; map.setView(origCenter, origZoom, { animate: false }); document.getElementById('printNorthOnMap').style.top = ''; ds.textContent = ''; };
      setTimeout(function() { window.print(); }, 400);
    } else { setTimeout(function() { window.print(); }, 80); }
  });
  document.getElementById('printMapTitle').addEventListener('keydown', function(e) {
    if (e.key === 'Enter') document.getElementById('printOk').click();
    if (e.key === 'Escape') document.getElementById('printCancel').click();
  });
})();

/* ─── CRS表示 ─── */
const crsControl = L.control({ position: 'bottomleft' });
crsControl.onAdd = function() {
  const div = L.DomUtil.create('div', 'crs-display');
  div.innerHTML = '<span class="crs-label">EPSG:4326</span><span class="crs-coords" id="crsCoords"></span>';
  L.DomEvent.disableClickPropagation(div); return div;
};
crsControl.addTo(map);
function _updateCrsCoords(latlng) {
  const el = document.getElementById('crsCoords'); if (!el) return;
  el.textContent = `${latlng.lat.toFixed(5)}, ${latlng.lng.toFixed(5)}`;
}
map.on('mousemove', e => _updateCrsCoords(e.latlng));
map.on('move', () => _updateCrsCoords(map.getCenter()));

map.on('dragstart', () => {
  if (Date.now() - _lastProgrammaticPan < 300) return;
  if (_follow) { _follow = false; const btn = document.getElementById('btnCurrentLoc'); if (btn) btn.classList.remove('active'); }
});

window.addEventListener('pageshow', function() { _fitMapToVisualVP(); });

(function() {
  var mv = document.querySelector('meta[name="viewport"]');
  if (mv) { var c = mv.content; mv.content = ''; mv.content = c; }
  window.scrollTo(0, 0);
})();

/* ─── ファイルドロップ（PC）─── */
(function() {
  const mapEl = map.getContainer();
  mapEl.addEventListener('dragover', e => { e.preventDefault(); mapEl.classList.add('drag-over'); });
  mapEl.addEventListener('dragleave', e => { if (!mapEl.contains(e.relatedTarget)) mapEl.classList.remove('drag-over'); });
  mapEl.addEventListener('drop', e => {
    e.preventDefault(); mapEl.classList.remove('drag-over');
    const file = e.dataTransfer.files[0]; if (!file) return;
    const name = file.name.toLowerCase();
    if (name.endsWith('.tif') || name.endsWith('.tiff')) _loadGeoTIFF(file);
    else if (name.endsWith('.gpx')) _importGPX(file);
    else if (name.endsWith('.geojson') || name.endsWith('.json')) _loadGeoJSON(file);
    else if (name.endsWith('.gpkg')) _loadGPKG(file);
    else toast('対応形式: GeoTIFF / GPX / GeoJSON / GeoPackage', 3000);
  });
})();

/* ─── ジオタグ付き写真のD&D表示 ─── */
function dmsToDecimal(dms, ref) {
  const [d, m, s] = dms;
  const dec = d[0]/d[1] + m[0]/m[1]/60 + s[0]/s[1]/3600;
  return (ref === 'S' || ref === 'W') ? -dec : dec;
}

function openPhoto(src) {
  document.getElementById('lightboxImg').src = src;
  document.getElementById('lightbox').classList.add('open');
}

document.getElementById('lightbox').addEventListener('click', () => {
  document.getElementById('lightbox').classList.remove('open');
});

let _loadedPhotoMarkers = [];

async function _processPhotoFiles(files) {
  let added = 0, skipped = 0;
  for (const file of files) {
    if (!file.type.startsWith('image/')) continue;
    await new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = e => {
        try {
          const exif = piexif.load(e.target.result);
          const gps = exif['GPS'];
          if (!gps || !gps[piexif.GPSIFD.GPSLatitude]) { skipped++; resolve(); return; }
          const lat = dmsToDecimal(gps[piexif.GPSIFD.GPSLatitude],  gps[piexif.GPSIFD.GPSLatitudeRef]);
          const lng = dmsToDecimal(gps[piexif.GPSIFD.GPSLongitude], gps[piexif.GPSIFD.GPSLongitudeRef]);
          const imgURL = URL.createObjectURL(file);
          const marker = L.marker([lat, lng], {
            icon: L.divIcon({ html: '<div style="font-size:22px;margin:-22px 0 0 -11px">🖼️</div>', iconSize: [22,22], className: '', popupAnchor: [0, -30] })
          }).addTo(map).bindPopup(`
            <div style="text-align:center">
              <img src="${imgURL}" class="photo-thumb" onclick="openPhoto('${imgURL}')"><br>
              <div style="font-size:11px;margin-top:4px;color:#666">${file.name}</div>
              <div style="font-size:11px;">${lat.toFixed(6)}, ${lng.toFixed(6)}</div>
            </div>`);
          _loadedPhotoMarkers.push(marker);
          added++;
        } catch(err) { skipped++; }
        resolve();
      };
      reader.readAsDataURL(file);
    });
  }
  if (_loadedPhotoMarkers.length > 0) {
    document.getElementById('btnClearPhotos').style.display = '';
    if (added > 0) map.fitBounds(L.featureGroup(_loadedPhotoMarkers).getBounds(), { padding: [40,40] });
  }
  toast(skipped > 0 ? `${added}枚表示（${skipped}枚は位置情報なし）` : `${added}枚を地図に表示しました`, 3000);
}

function _onClearPhotos() {
  _loadedPhotoMarkers.forEach(m => map.removeLayer(m));
  _loadedPhotoMarkers = [];
  document.getElementById('btnClearPhotos').style.display = 'none';
  toast('写真ピンをクリアしました');
}

// 画像ファイルのみを捕捉する capture フェーズリスナー（既存D&Dの前に実行）
// ※ image/tiff は GeoTIFF として扱うため除外
(function() {
  const mapEl = map.getContainer();
  const isPhoto = i => i.type.startsWith('image/') && i.type !== 'image/tiff';
  mapEl.addEventListener('dragover', e => {
    if ([...e.dataTransfer.items].some(i => i.kind === 'file' && isPhoto(i))) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    }
  }, true);
  mapEl.addEventListener('drop', async e => {
    const imgFiles = [...e.dataTransfer.files].filter(f => isPhoto(f));
    if (!imgFiles.length) return;
    e.preventDefault();
    e.stopPropagation();
    mapEl.classList.remove('drag-over');
    await _processPhotoFiles(imgFiles);
  }, true);
})();
