"use strict";
/* ====================================================================== utilidades */
const $ = s => document.querySelector(s);
const NF = new Intl.NumberFormat('pt-BR');
const fInt = v => (v == null || Number.isNaN(v)) ? '–' : NF.format(Math.round(v));
const fDec = (v, c = 2) => (v == null || Number.isNaN(v)) ? '–' : v.toLocaleString('pt-BR', {minimumFractionDigits: c, maximumFractionDigits: c});
/* somas de TAC/TSAC: 4 casas quando o valor é pequeno, 2 nos demais */
const fSoma = v => fDec(v, v != null && Math.abs(v) < 1 ? 4 : 2);
const fPct = v => (Number.isFinite(v) ? v : 0).toLocaleString('pt-BR', {minimumFractionDigits: 2, maximumFractionDigits: 2}) + '%';
const fAuto = v => Math.abs(v) >= 100 ? fInt(v) : fDec(v, Math.abs(v) >= 10 ? 1 : 2);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MESES = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const MESES_N = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const COR = {roxo:'#65266D', lilas:'#8443B2', off:'#D9D9D2', lar:'#FF834F', txt2:'#5F5A63', grade:'#ECEAE6', cinza:'#B9B5BC', txt:'#1A1A1A', card:'#FFFFFF', eixo:'#CFCBD2', escuro:'#3E1543', mortos:'#1A1A1A'};
const COR_FASE = ['#B48AC4', '#8443B2', '#FF834F', '#65266D'];
const COR_SEXO = ['#65266D', '#FF834F', '#C9C3CC'];
const SEV = [['ile','Ilesos','#C9C3CC'], ['fl','Feridos leves','#B48AC4'], ['fg','Feridos graves','#8443B2'], ['mor','Mortos','#65266D'], ['ign','Ignorados','#E4DFE6']];
const ESCALA = ['#DCC6E0', '#BE97C6', '#9A5FA8', '#65266D', '#3E1543'];
/* ---------- temas de cor (claro, escuro e alto contraste); a escolha fica salva no navegador */
const PALETAS = {
  claro: {COR: {roxo:'#65266D', lilas:'#8443B2', off:'#D9D9D2', lar:'#FF834F', txt2:'#5F5A63', grade:'#ECEAE6', cinza:'#B9B5BC', txt:'#1A1A1A', card:'#FFFFFF', eixo:'#CFCBD2', escuro:'#3E1543', mortos:'#1A1A1A'},
    fase: ['#B48AC4', '#8443B2', '#FF834F', '#65266D'], sexo: ['#65266D', '#FF834F', '#C9C3CC'], sev: ['#C9C3CC', '#B48AC4', '#8443B2', '#65266D', '#E4DFE6']},
  escuro: {COR: {roxo:'#B98AD6', lilas:'#9C6CC9', off:'#3A3440', lar:'#FF9A6B', txt2:'#B7AFBE', grade:'#332D38', cinza:'#6E6674', txt:'#ECE8EF', card:'#211D25', eixo:'#5A5260', escuro:'#E3C7F0', mortos:'#F4F1F6'},
    fase: ['#E0C8EC', '#9C6CC9', '#FF9A6B', '#7B3F92'], sexo: ['#B98AD6', '#FF9A6B', '#7A7280'], sev: ['#7A7280', '#8C66A8', '#B98AD6', '#E9D5F3', '#4A4350']},
  contraste: {COR: {roxo:'#FFE600', lilas:'#00E5FF', off:'#333333', lar:'#00E5FF', txt2:'#FFFFFF', grade:'#4D4D4D', cinza:'#8A8A8A', txt:'#FFFFFF', card:'#000000', eixo:'#FFFFFF', escuro:'#FF5C5C', mortos:'#FF5C5C'},
    fase: ['#FFE600', '#00E5FF', '#FF7AD9', '#7CFF6B'], sexo: ['#FFE600', '#00E5FF', '#A0A0A0'], sev: ['#BDBDBD', '#00E5FF', '#FF7AD9', '#FF5C5C', '#6B6B6B']},
};
const NOMES_TEMA = {claro: 'Claro', escuro: 'Escuro', contraste: 'Alto contraste'};
let TEMA = 'claro';
try { const t = localStorage.getItem('painel_v5_tema'); if (PALETAS[t]) TEMA = t; } catch {}
function usarPaleta(nome) {
  const p = PALETAS[nome]; Object.assign(COR, p.COR);
  COR_FASE.splice(0, COR_FASE.length, ...p.fase); COR_SEXO.splice(0, COR_SEXO.length, ...p.sexo); p.sev.forEach((c, i) => SEV[i][2] = c);
}
function aplicarTema(nome, redesenhar = true) {
  TEMA = nome; usarPaleta(nome);
  if (nome === 'claro') document.documentElement.removeAttribute('data-tema'); else document.documentElement.setAttribute('data-tema', nome);
  try { localStorage.setItem('painel_v5_tema', nome); } catch {}
  document.querySelectorAll('#segTema button').forEach(b => b.classList.toggle('on', b.dataset.v === nome));
  if (redesenhar && typeof painelIniciado !== 'undefined' && painelIniciado) atualizar('resize');
}
/* desenha temporariamente no tema claro (relatório e imagens exportadas são documentos de fundo branco) */
function noTemaClaro(f) { if (TEMA === 'claro') return f(); usarPaleta('claro'); try { return f(); } finally { usarPaleta(TEMA); } }
aplicarTema(TEMA, false);
const SVGNS = 'http://www.w3.org/2000/svg';
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
function tipShow(html, e) { const t = $('#tip'); t.innerHTML = html; t.style.display = 'block'; tipMove(e); }
function tipMove(e) { const t = $('#tip'); const w = t.offsetWidth, h = t.offsetHeight;
  let x = e.clientX + 14, y = e.clientY + 14; if (x + w > innerWidth - 8) x = e.clientX - w - 14; if (y + h > innerHeight - 8) y = e.clientY - h - 14;
  t.style.left = x + 'px'; t.style.top = y + 'px'; }
function tipHide() { $('#tip').style.display = 'none'; }
function el(tag, attrs = {}, parent) { const n = document.createElementNS(SVGNS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
const brTxt = b => b ? 'BR-' + String(b).padStart(3, '0') : 'BR não informada';

/* ====================================================================== dados */
const META = JSON.parse($('#meta').textContent);
const CAT = META.cats, ANO0 = META.ano0, SEM_MUN = 65535;
const MUN_COD = META.mun.map(m => m[0]), MUN_NOME = META.mun.map(m => m[1]), MUN_UF = META.mun.map(m => m[2]);
let D = {}, N = 0, NREC = 0, REC = null, RS = null, TAC = null, TSAC = null, VMDA = null, ID = null, YM = null, YR = {}, ANOS = [], YM_MIN = 0, YM_MAX = 0;

async function gunzipB64(id) {
  const bin = Uint8Array.from(atob($('#' + id).textContent.trim()), c => c.charCodeAt(0));
  return new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
async function carregarDados() {
  const buf = await gunzipB64('blob');
  const T = {u1: Uint8Array, u2: Uint16Array, u4: Uint32Array, i4: Int32Array};
  for (const c of META.cols) D[c.n] = new T[c.t](buf, c.o, c.l);
  N = META.n;
  REC = new Uint16Array(await gunzipB64('recblob')); NREC = REC.length;
  RS = new Int32Array(N + 1); for (let i = 0; i < N; i++) RS[i + 1] = RS[i] + D.nvp[i];
  if (RS[N] !== NREC) throw new Error('inconsistência na base de envolvidos');
  TAC = new Float64Array(N); TSAC = new Float64Array(N); VMDA = new Uint32Array(N); ID = new Uint32Array(N); YM = new Uint16Array(N);
  let id = 0;
  for (let i = 0; i < N; i++) {
    const s = D.seg[i], v = D.seg_vmda[s], e = D.seg_ext[s] / 1000;
    VMDA[i] = v; TAC[i] = 1e6 / (365 * v * e); TSAC[i] = TAC[i] * D.peso[i];
    id += D.idd[i]; ID[i] = id;
    YM[i] = D.ano[i] * 12 + D.mes[i] - 1;
    const a = D.ano[i] + ANO0; if (!YR[a]) YR[a] = [i, i + 1]; else YR[a][1] = i + 1;
  }
  ANOS = Object.keys(YR).map(Number).sort((a, b) => a - b);
  tabelasEnv();
  YM_MIN = YM[0]; YM_MAX = YM[N - 1];
}
const munLabel = i => i === SEM_MUN ? 'Sem município (fora da malha)' : MUN_NOME[i] + ' – ' + MUN_UF[i];
const extV = i => D.seg_ext[D.seg[i]] / 1000;
const dataTxt = i => String(D.dd[i]).padStart(2, '0') + '/' + String(D.mes[i]).padStart(2, '0') + '/' + (D.ano[i] + ANO0);
const ymTxt = ym => MESES[ym % 12] + '/' + String(ANO0 + Math.floor(ym / 12)).slice(2);
const ymLongo = ym => MESES_N[ym % 12] + ' de ' + (ANO0 + Math.floor(ym / 12));

/* dimensões dos envolvidos. Veículo (base veiculo.csv): máscara de tipos por acidente (D.vm).
   Envolvimento, faixa e sexo (base pessoa.csv): registro empacotado em 16 bits. As duas bases só se ligam pelo acidente. */
const PD = [
  {k: 'veic', get: () => 0, cats: () => CAT.veic, nome: 'Tipo de veículo'},
  {k: 'env', get: r => (r >> 3) & 7, cats: () => CAT.env, nome: 'Envolvimento'},
  {k: 'faixa', get: r => (r >> 6) & 15, cats: () => CAT.faixa, nome: 'Faixa etária'},
  {k: 'sexo', get: r => (r >> 10) & 3, cats: () => CAT.sexo, nome: 'Sexo'},
];

/* ====================================================================== estado e filtros */
let S;
const DIMS_GRAF = ['meses', 'anomes', 'pista', 'fase', 'dia', 'sev', 'veic', 'env', 'faixa', 'sexo'];
function estadoPadrao() { return {anos: new Set([ANOS[ANOS.length - 1]]), ufs: new Set(), muns: new Set(), brs: new Set(), vmda: null,
  meses: new Set(), anomes: new Set(), pista: new Set(), fase: new Set(), dia: new Set(), sev: new Set(),
  veic: new Set(), env: new Set(), faixa: new Set(), sexo: new Set()}; }
function toggle(set, v) { set.has(v) ? set.delete(v) : set.add(v); }
function sanear() {
  if (S.ufs.size) { const cods = new Set([...S.ufs].map(u => CAT.uf.indexOf(u)));
    for (const m of [...S.muns]) if (m !== SEM_MUN && !S.ufs.has(MUN_UF[m])) S.muns.delete(m); }
}
let CACHE = new Map();
/* tabela de consulta (4096 combinações) dos registros de pessoas que atendem aos filtros de pessoas */
function lutEnv(ig) {
  const dims = PD.filter(d => d.k !== 'veic' && S[d.k].size && !ig.has(d.k));
  if (!dims.length) return null;
  const key = 'lut|' + dims.map(d => d.k).join();
  if (CACHE.has(key)) return CACHE.get(key);
  const lut = new Uint8Array(4096);
  for (let r = 0; r < 4096; r++) { let ok = 1; for (const d of dims) if (!S[d.k].has(d.get(r))) { ok = 0; break; } lut[r] = ok; }
  CACHE.set(key, lut); return lut;
}
/* acidentes com ao menos um veículo dos tipos escolhidos e ao menos uma pessoa que atende, sozinha, a todos os filtros de pessoas */
function acidEnv(ig) {
  const lut = lutEnv(ig); let mv = 0;
  if (!ig.has('veic')) for (const b of S.veic) mv |= 1 << b;
  if (!lut && !mv) return null;
  const key = 'acc|' + PD.filter(d => S[d.k].size && !ig.has(d.k)).map(d => d.k).join();
  if (CACHE.has(key)) return CACHE.get(key);
  const out = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (mv && !(D.vm[i] & mv)) continue;
    if (!lut) { out[i] = 1; continue; }
    for (let j = RS[i], e = RS[i + 1]; j < e; j++) if (lut[REC[j]]) { out[i] = 1; break; }
  }
  CACHE.set(key, out); return out;
}
function faixasAno() {
  const anos = S.anos.size ? [...S.anos].sort((a, b) => a - b) : null;
  if (!anos) return [[0, N]];
  return anos.filter(a => YR[a]).map(a => YR[a]);
}
function contexto(ignorar = '', soGlobais = false) {
  const ig = new Set(ignorar.split(',').filter(Boolean));
  const ckey = 'ctx|' + [...ig].sort().join() + '|' + soGlobais;
  if (CACHE.has(ckey)) return CACHE.get(ckey);
  const on = k => S[k].size && !ig.has(k);
  const fUF = on('ufs') ? new Set([...S.ufs].map(u => CAT.uf.indexOf(u))) : null;
  const fMun = on('muns') ? S.muns : null, fBR = on('brs') ? S.brs : null;
  const fV = S.vmda && !ig.has('vmda') ? S.vmda : null, vLo = fV ? fV[0] : 0, vHi = fV ? fV[1] : 0;
  const G = !soGlobais;
  const fMes = G && on('meses') ? S.meses : null, fYM = G && on('anomes') ? S.anomes : null;
  const fPista = G && on('pista') ? S.pista : null, fFase = G && on('fase') ? S.fase : null, fDia = G && on('dia') ? S.dia : null;
  const fSev = G && on('sev') ? [...S.sev].map(k => D[k]) : null;
  const fEnv = G ? acidEnv(ig) : null;
  const out = new Int32Array(N); let n = 0;
  for (const [a0, a1] of (ig.has('anos') ? [[0, N]] : faixasAno())) for (let i = a0; i < a1; i++) {
    if (fUF && !fUF.has(D.uf[i])) continue;
    if (fMun && !fMun.has(D.mun[i])) continue;
    if (fBR && !fBR.has(D.br[i])) continue;
    if (fV && (VMDA[i] < vLo || VMDA[i] > vHi)) continue;
    if (fMes && !fMes.has(D.mes[i])) continue;
    if (fYM && !fYM.has(YM[i])) continue;
    if (fPista && !fPista.has(D.pista[i])) continue;
    if (fFase && !fFase.has(D.fase[i])) continue;
    if (fDia && !fDia.has(D.dia[i])) continue;
    if (fSev) { let ok = false; for (const a of fSev) if (a[i] > 0) { ok = true; break; } if (!ok) continue; }
    if (fEnv && !fEnv[i]) continue;
    out[n++] = i;
  }
  const r = out.slice(0, n); CACHE.set(ckey, r); return r;
}

/* ====================================================================== agregações */
function kpis(ix) { let tac = 0, tsac = 0, pes = 0, nvp = 0;
  for (const i of ix) { tac += TAC[i]; tsac += TSAC[i]; pes += D.pes[i]; nvp += D.nvp[i]; }
  const n = ix.length;
  return {total: n, tac, tsac, mtac: n ? tac / n : NaN, mtsac: n ? tsac / n : NaN, pes, nvp}; }
function porCat(ix, col, ncat) { const a = new Array(ncat).fill(0); for (const i of ix) a[D[col][i]]++; return a; }
function porMes(ix) { const z = () => new Array(12).fill(0), c = z(), t = z(), s = z(), fl = z(), fg = z(), mor = z();
  for (const i of ix) { const k = D.mes[i] - 1; c[k]++; t[k] += TAC[i]; s[k] += TSAC[i]; fl[k] += D.fl[i]; fg[k] += D.fg[i]; mor[k] += D.mor[i]; }
  return {c, t, s, fl, fg, fer: fl.map((v, k) => v + fg[k]), mor}; }
/* ranking de rodovias (BR informada) */
function porBR(ix) { const M = new Map();
  for (const i of ix) { const b = D.br[i]; if (!b) continue; let r = M.get(b); if (!r) { r = {br: b, acid: 0, fer: 0, mor: 0, tsac: 0}; M.set(b, r); }
    r.acid++; r.fer += D.fl[i] + D.fg[i]; r.mor += D.mor[i]; r.tsac += TSAC[i]; }
  return [...M.values()]; }
function porYM(ix, y0, y1) { const n = y1 - y0 + 1, c = new Array(n).fill(0), t = new Array(n).fill(0), s = new Array(n).fill(0);
  for (const i of ix) { const k = YM[i] - y0; if (k < 0 || k >= n) continue; c[k]++; t[k] += TAC[i]; s[k] += TSAC[i]; } return {c, t, s}; }
function sevSoma(ix) { return SEV.map(([k]) => { let s = 0; const a = D[k]; for (const i of ix) s += a[i]; return s; }); }
/* contagem de envolvidos: registros de pessoas dos acidentes do contexto que atendem aos demais filtros de pessoas.
   Tipo de veículo conta acidentes distintos por tipo (pares acidente × tipo). */
let GET = null;
function tabelasEnv() { GET = PD.map(d => { const t = new Uint8Array(4096); for (let r = 0; r < 4096; r++) t[r] = d.get(r); return t; }); }
function contaEnvDims(dims, ix, lut) {
  const res = {};
  for (const k of dims) res[k] = {cnt: new Array(PD.find(d => d.k === k).cats().length).fill(0), univ: 0, nacc: ix.length};
  const pos = dims.map(k => PD.findIndex(d => d.k === k)), tabs = pos.map(p => GET[p]), arrs = dims.map(k => res[k].cnt);
  const iV = dims.indexOf('veic'), outros = pos.map((p, q) => q).filter(q => q !== iV);
  let nrec = 0;
  for (const i of ix) {
    const m = iV >= 0 ? D.vm[i] : 0;
    if (outros.length) for (let j = RS[i], e = RS[i + 1]; j < e; j++) { const r = REC[j]; if (lut && !lut[r]) continue;
      nrec++; for (const q of outros) arrs[q][tabs[q][r]]++; }
    if (m) for (let b = 0; b < 7; b++) if (m & (1 << b)) { arrs[iV][b]++; res.veic.univ++; }
  }
  for (const q of outros) res[dims[q]].univ = nrec;
  return res;
}
function contaEnvTodos() {
  if (PD.every(d => !S[d.k].size)) return contaEnvDims(PD.map(d => d.k), contexto(), null);
  const out = {};
  for (const d of PD) Object.assign(out, contaEnvDims([d.k], contexto(d.k), lutEnv(new Set([d.k]))));
  return out;
}
function porMun(ix) { const M = new Map();
  for (const i of ix) { const k = D.mun[i]; let r = M.get(k); if (!r) { r = {tot: 0, tac: 0, tsac: 0, pes: 0, mor: 0}; M.set(k, r); }
    r.tot++; r.tac += TAC[i]; r.tsac += TSAC[i]; r.pes += D.pes[i]; r.mor += D.mor[i]; }
  return M; }

/* opções interdependentes dos filtros globais */
function opcoes(dim) {
  const key = 'opt|' + dim; if (CACHE.has(key)) return CACHE.get(key);
  const ign = dim === 'ufs' ? 'ufs,muns' : dim;
  const ix = contexto(ign, true), set = new Set();
  const col = {anos: i => D.ano[i] + ANO0, ufs: i => CAT.uf[D.uf[i]], muns: i => D.mun[i], brs: i => D.br[i]}[dim];
  for (const i of ix) set.add(col(i));
  for (const v of S[dim]) set.add(v);
  CACHE.set(key, set); return set;
}

/* ====================================================================== componente multiselect */
function multiSelect(root, {placeholder, getOptions, getSel, label, onChange}) {
  root.innerHTML = '<button class="ms-btn" type="button"></button><div class="ms-pop"><input type="search" placeholder="Pesquisar…"><div class="ms-list"></div><div class="ms-foot"><a data-a="all">Selecionar visíveis</a><a data-a="none">Limpar</a></div></div>';
  const btn = root.querySelector('.ms-btn'), pop = root.querySelector('.ms-pop'), q = root.querySelector('input'), list = root.querySelector('.ms-list');
  function desenhaLista() {
    const sel = getSel(), t = norm(q.value);
    const ops = getOptions().filter(v => !t || norm(label(v)).includes(t)).slice(0, 2500);
    list.innerHTML = ops.map(v => `<label><input type="checkbox" value="${v}" ${sel.has(v) ? 'checked' : ''}>${esc(label(v))}</label>`).join('') || '<div class="note">Nenhuma opção com os filtros atuais</div>';
    list._ops = ops;
  }
  function atualizaBotao() { const sel = getSel(); btn.textContent = sel.size === 0 ? placeholder() : sel.size === 1 ? label([...sel][0]) : sel.size + ' selecionados'; btn.title = [...sel].map(label).join(', '); }
  btn.onclick = e => { e.stopPropagation(); document.querySelectorAll('.ms.open').forEach(m => m !== root && m.classList.remove('open')); root.classList.toggle('open'); if (root.classList.contains('open')) { q.value = ''; desenhaLista(); q.focus(); } };
  pop.onclick = e => e.stopPropagation();
  q.oninput = desenhaLista;
  list.onchange = e => { const v = e.target.value; const num = /^\d+$/.test(v) ? +v : v; const sel = getSel(); toggle(sel, num); onChange(); atualizaBotao(); desenhaLista(); };
  root.querySelector('[data-a=all]').onclick = () => { const sel = getSel(); for (const v of list._ops || []) sel.add(v); onChange(); desenhaLista(); atualizaBotao(); };
  root.querySelector('[data-a=none]').onclick = () => { getSel().clear(); onChange(); desenhaLista(); atualizaBotao(); };
  return {refresh: () => { atualizaBotao(); if (root.classList.contains('open')) desenhaLista(); }};
}
document.addEventListener('click', () => document.querySelectorAll('.ms.open').forEach(m => m.classList.remove('open')));

/* ====================================================================== gráficos SVG */
function svgBox(node) { node.innerHTML = ''; const w = node.clientWidth || 600, h = node.clientHeight || 320; const s = el('svg', {width: w, height: h, viewBox: `0 0 ${w} ${h}`}, node); return {s, w, h}; }

function barras(node, {cats, series, selCats, selSeries, fmtY, fmtTip, onCat, rotulos, total, cores, rotCat, linhas, fmtY2, folga = 1, rotDentro = false}) {
  const {s, w, h} = svgBox(node);
  const band0 = (w - 66) / Math.max(1, cats.length), duasLinhas = rotulos && total && band0 >= 54;
  const nEixos = linhas ? new Set(linhas.map(l => l.eixo || 0)).size : 0;
  const L = 56, R = linhas ? 8 + 46 * nEixos : 10, T = rotulos ? (duasLinhas ? 34 : 22) : 12, B = 28, pw = w - L - R, ph = h - T - B;
  let mx = 0; for (const se of series) for (const v of se.values) if (v != null && v > mx) mx = v;
  mx *= folga;
  const raw = (mx > 0 ? mx * 1.04 : 1) / 4, p10 = Math.pow(10, Math.floor(Math.log10(raw))), fr = raw / p10;
  const step = (fr <= 1 ? 1 : fr <= 2 ? 2 : fr <= 2.5 ? 2.5 : fr <= 5 ? 5 : 10) * p10;
  const ticks = Math.max(1, Math.ceil((mx > 0 ? mx * 1.04 : 1) / step)), top = step * ticks;
  for (let k = 0; k <= ticks; k++) { const v = top * k / ticks, y = T + ph - ph * v / top;
    el('line', {x1: L, x2: w - R, y1: y, y2: y, stroke: k ? COR.grade : COR.eixo}, s);
    const t = el('text', {x: L - 8, y: y + 4, 'text-anchor': 'end', 'font-size': 11, fill: COR.txt2}, s); t.textContent = fmtY(v); }
  const band = pw / cats.length, gw = band * (cats.length > 40 ? 0.86 : 0.74), bw = gw / series.length;
  if (!mx) { const t = el('text', {x: L + pw / 2, y: T + ph / 2, 'text-anchor': 'middle', fill: COR.txt2}, s); t.textContent = 'Sem dados no contexto selecionado'; }
  cats.forEach((c, ci) => {
    const x0 = L + band * ci + (band - gw) / 2;
    const catOn = !selCats || selCats.size === 0 || selCats.has(ci);
    series.forEach((se, si) => {
      const v = se.values[ci]; if (v == null) return;
      const serOn = !selSeries || selSeries.size === 0 || selSeries.has(si);
      const bh = ph * v / top, x = x0 + bw * si, y = T + ph - bh;
      const r = el('rect', {x: x + (bw > 4 ? 1 : 0), y, width: Math.max(1, bw - (bw > 4 ? 2 : 0)), height: Math.max(0, bh), rx: bw > 6 ? 2 : 0,
        fill: cores ? cores[ci] : se.color, 'fill-opacity': catOn && serOn ? 1 : .25, class: onCat ? 'clickable' : ''}, s);
      r.addEventListener('mousemove', e => tipShow(fmtTip(ci, si, v), e)); r.addEventListener('mouseleave', tipHide);
      if (onCat) r.addEventListener('click', () => { tipHide(); onCat(ci, si); });
      if (rotulos && v > 0) { const t = el('text', {x: x + bw / 2, y: rotDentro ? T + ph - 8 : y - (duasLinhas ? 19 : 6), 'text-anchor': 'middle', 'font-size': 11.5, fill: rotDentro ? '#fff' : COR.txt, 'pointer-events': 'none', 'fill-opacity': catOn ? 1 : .45}, s);
        t.textContent = rotulos(v);
        if (duasLinhas) { const t2 = el('text', {x: x + bw / 2, y: y - 6, 'text-anchor': 'middle', 'font-size': 10.5, fill: COR.txt2, 'pointer-events': 'none', 'fill-opacity': catOn ? 1 : .45}, s); t2.textContent = fPct(v / total * 100); } }
    });
    const hit = el('rect', {x: L + band * ci, y: T + ph, width: band, height: B, fill: 'transparent', class: onCat ? 'clickable' : ''}, s);
    if (onCat) hit.addEventListener('click', () => onCat(ci, -1));
    const rot = rotCat ? rotCat(ci) : c;
    if (rot) { const t = el('text', {x: L + band * ci + band / 2, y: h - 9, 'text-anchor': 'middle', 'font-size': 11.5, fill: catOn ? COR.txt : COR.cinza, 'font-weight': selCats && selCats.has(ci) ? 700 : 400, 'pointer-events': 'none'}, s); t.textContent = rot; }
  });
  if (linhas) {   // séries em linha, cada grupo (eixo) com escala própria à direita
    const eixos = [...new Set(linhas.map(l => l.eixo || 0))].sort();
    eixos.forEach((ex, ei) => {
      const ls = linhas.filter(l => (l.eixo || 0) === ex), x0 = w - R + 8 + 46 * ei, corEixo = ls.length > 1 ? COR.txt2 : ls[0].color;
      let lm = 0; for (const li of ls) for (const v of li.values) if (v != null && v > lm) lm = v;
      lm *= ls[0].fator || 1;
      const raw2 = (lm > 0 ? lm * 1.04 : 1) / ticks, q10 = Math.pow(10, Math.floor(Math.log10(raw2))), f2 = raw2 / q10;
      const top2 = (f2 <= 1 ? 1 : f2 <= 2 ? 2 : f2 <= 2.5 ? 2.5 : f2 <= 5 ? 5 : 10) * q10 * ticks;
      el('line', {x1: x0 - 4, x2: x0 - 4, y1: T, y2: T + ph, stroke: corEixo, 'stroke-width': ls.length > 1 ? 1 : 2, 'stroke-opacity': .6}, s);
      for (let k = 0; k <= ticks; k++) { const v = top2 * k / ticks, y = T + ph - ph * v / top2;
        const t = el('text', {x: x0, y: y + 4, 'text-anchor': 'start', 'font-size': 11, fill: corEixo}, s); t.textContent = fInt(v); }
      const tt = el('text', {x: x0 - 4, y: T - 6, 'text-anchor': 'start', 'font-size': 10, 'font-weight': 600, fill: corEixo}, s); tt.textContent = ls[0].eixoNome || ls[0].name;
      for (const li of ls) {
        const pts = li.values.map((v, ci) => v == null ? null : [L + band * ci + band / 2, T + ph - ph * v / top2]);
        el('polyline', {points: pts.filter(Boolean).map(p => p.join(',')).join(' '), fill: 'none', stroke: li.color, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'pointer-events': 'none'}, s);
        pts.forEach((p, ci) => { if (!p) return;
          const c = el('circle', {cx: p[0], cy: p[1], r: 4, fill: li.color, stroke: COR.card, 'stroke-width': 1.5, class: onCat ? 'clickable' : ''}, s);
          c.addEventListener('mousemove', e => tipShow(fmtTip(ci, -1, null), e)); c.addEventListener('mouseleave', tipHide);
          if (onCat) c.addEventListener('click', () => { tipHide(); onCat(ci, -1); });
          if (li.rotulo) { const t = el('text', {x: p[0], y: p[1] - 9, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: li.color, stroke: COR.card, 'stroke-width': 3, 'paint-order': 'stroke', 'pointer-events': 'none'}, s); t.textContent = fInt(li.values[ci]); } });
      }
    });
    const t2 = el('text', {x: L - 8, y: T - 6, 'text-anchor': 'end', 'font-size': 10, 'font-weight': 600, fill: COR.roxo}, s); t2.textContent = 'Acidentes';
  }
}
/* barras horizontais (ranking) */
function barrasH(node, {cats, values, sel, fmtV, fmtTip, onCat, cor}) {
  const {s, w, h} = svgBox(node);
  const L = 70, R = 118, T = 4, n = cats.length, band = (h - T - 4) / Math.max(1, n), bh = Math.min(26, band * 0.72), pw = w - L - R;
  const mx = Math.max(0, ...values);
  if (!n || !mx) { const t = el('text', {x: w / 2, y: h / 2, 'text-anchor': 'middle', fill: COR.txt2}, s); t.textContent = 'Sem dados no contexto selecionado'; return; }
  el('line', {x1: L, x2: L, y1: T, y2: h - 4, stroke: COR.eixo}, s);
  cats.forEach((c, i) => {
    const v = values[i], y = T + band * i + (band - bh) / 2, bw = pw * v / mx, on = !sel.size || sel.has(i);
    const r = el('rect', {x: L, y, width: Math.max(1, bw), height: bh, rx: 2, fill: cor, 'fill-opacity': on ? 1 : .25, class: 'clickable'}, s);
    r.addEventListener('mousemove', e => tipShow(fmtTip(i), e)); r.addEventListener('mouseleave', tipHide);
    r.addEventListener('click', () => { tipHide(); onCat(i); });
    const t = el('text', {x: L - 8, y: y + bh / 2 + 4, 'text-anchor': 'end', 'font-size': 11.5, fill: on ? COR.txt : COR.cinza, 'font-weight': sel.has(i) ? 700 : 500, class: 'clickable'}, s); t.textContent = c;
    t.addEventListener('click', () => onCat(i));
    const tv = el('text', {x: L + bw + 6, y: y + bh / 2 + 4, 'font-size': 11, fill: on ? COR.txt : COR.cinza, 'pointer-events': 'none'}, s); tv.textContent = fmtV(v);
  });
}

function legenda(node, itens, sel, onClick) {
  node.innerHTML = itens.map((it, i) => `<span data-i="${i}" class="${sel && sel.size && !sel.has(i) ? 'off' : ''}"><i style="background:${it.color}"></i>${esc(it.name)}</span>`).join('');
  if (onClick) node.querySelectorAll('span').forEach(sp => sp.onclick = () => onClick(+sp.dataset.i)); else node.querySelectorAll('span').forEach(sp => sp.style.cursor = 'default');
}

function rosca(node, {cats, values, cores, sel, onClick, unidade = 'acidentes', pizza = false}) {
  const {s, w, h} = svgBox(node);
  const total = values.reduce((a, b) => a + b, 0), cx = w / 2, cy = h / 2, R = Math.max(20, Math.min(h / 2 - 34, w / 4)), r0 = pizza ? 0 : R * 0.6;
  if (!total) { const t = el('text', {x: cx, y: cy, 'text-anchor': 'middle', fill: COR.txt2}, s); t.textContent = 'Sem dados'; return; }
  let a = -Math.PI / 2;
  values.forEach((v, i) => {
    if (!v) return; const ang = v / total * Math.PI * 2, a1 = a + ang, on = !sel.size || sel.has(i), mid = a + ang / 2;
    const off = sel.has(i) ? 8 : 0, ox = Math.cos(mid) * off, oy = Math.sin(mid) * off;
    const p = (rr, t) => [cx + ox + rr * Math.cos(t), cy + oy + rr * Math.sin(t)];
    const big = ang > Math.PI ? 1 : 0, [x1, y1] = p(R, a), [x2, y2] = p(R, a1 - 1e-6), [x3, y3] = p(r0, a1 - 1e-6), [x4, y4] = p(r0, a);
    const d = pizza ? `M${cx + ox},${cy + oy} L${x1},${y1} A${R},${R} 0 ${big} 1 ${x2},${y2} Z` : `M${x1},${y1} A${R},${R} 0 ${big} 1 ${x2},${y2} L${x3},${y3} A${r0},${r0} 0 ${big} 0 ${x4},${y4} Z`;
    const path = el('path', {d, fill: on ? cores[i] : COR.off, stroke: COR.card, 'stroke-width': 2, class: 'clickable'}, s);
    const pct = v / total * 100;
    path.addEventListener('mousemove', e => tipShow(`<b>${esc(cats[i])}</b><br>${fInt(v)} ${unidade}<br>${fPct(pct)} do total selecionado`, e));
    path.addEventListener('mouseleave', tipHide); path.addEventListener('click', () => { tipHide(); onClick(i); });
    if (pct >= 2) { const [lx, ly] = p(R + 16, mid), anchor = Math.cos(mid) >= 0 ? 'start' : 'end';
      const t = el('text', {x: lx, y: ly, 'text-anchor': anchor, 'font-size': 11.5, fill: on ? COR.txt : COR.cinza, 'pointer-events': 'none'}, s);
      const t1 = el('tspan', {x: lx, dy: -2}, t); t1.textContent = cats[i];
      const t2 = el('tspan', {x: lx, dy: 14, fill: COR.txt2}, t); t2.textContent = fPct(pct) + ' · ' + fInt(v); }
    a = a1;
  });
  if (!pizza) {
    const t = el('text', {x: cx, y: cy - 2, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: COR.roxo, 'pointer-events': 'none'}, s); t.textContent = fInt(total);
    const t2 = el('text', {x: cx, y: cy + 16, 'text-anchor': 'middle', 'font-size': 11, fill: COR.txt2, 'pointer-events': 'none'}, s); t2.textContent = unidade;
  }
}

/* ====================================================================== mapa (malha municipal da base, cd_mun) */
const URL_MALHA_UF = 'https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo+json&qualidade=minima&intrarregiao=UF';
const UF_COD = {11:'RO',12:'AC',13:'AM',14:'RR',15:'PA',16:'AP',17:'TO',21:'MA',22:'PI',23:'CE',24:'RN',25:'PB',26:'PE',27:'AL',28:'SE',29:'BA',31:'MG',32:'ES',33:'RJ',35:'SP',41:'PR',42:'SC',43:'RS',50:'MS',51:'MT',52:'GO',53:'DF'};
const G = {pronto: false, has: [], geom: [], path: [], bbox: [], ufPath: {}, ufGeom: {}, tr: {k: 1, x: 0, y: 0}, svg: null, g: null, els: [], lyr: [], op: {base: 1, mun: .9, snv: .75, uf: .7}, vis: {rot: true}, snv: []};
const LEAF = () => typeof window.L !== 'undefined' && !!L.map;

function idb() { return new Promise((res, rej) => { const r = indexedDB.open('painel_acidentes_geo', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbGet(k) { try { const db = await idb(); return await new Promise(r => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); } catch { return null; } }
async function idbSet(k, v) { try { const db = await idb(); db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch {} }

async function carregarMalhaMun() {
  const d = new Int32Array(await gunzipB64('geoblob')); let k = 0;
  for (const [mi, aneis] of META.geo) {
    const polys = []; let poly = [];
    for (const n of aneis) {
      if (n === -1) { polys.push(poly); poly = []; continue; }
      const ring = []; let x = 0, y = 0;
      for (let j = 0; j < n; j++) { x += d[k++]; y += d[k++]; ring.push([x / 1e4, y / 1e4]); }
      poly.push(ring);
    }
    if (poly.length) polys.push(poly);
    G.has[mi] = true; G.geom[mi] = {type: 'MultiPolygon', coordinates: polys};
  }
}
async function carregarUF() {
  let malhaUF = await idbGet('malhaUF');
  if (!malhaUF) { try { malhaUF = await fetch(URL_MALHA_UF).then(r => { if (!r.ok) throw new Error(); return r.json(); }); idbSet('malhaUF', malhaUF); } catch { malhaUF = null; } }
  if (malhaUF && malhaUF.features) for (const ft of malhaUF.features) { const uf = UF_COD[ft.properties.codarea]; if (uf) G.ufGeom[uf] = ft.geometry; }
}

function proj(lon, lat) { return [(lon + 74.5) * 20 * 0.966, (5.8 - lat) * 20]; }
function geomPath(g, bb) {
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  let d = '';
  for (const poly of polys) for (const ring of poly) {
    ring.forEach(([lon, lat], k) => { const [x, y] = proj(lon, lat); if (bb) { bb[0] = Math.min(bb[0], x); bb[1] = Math.min(bb[1], y); bb[2] = Math.max(bb[2], x); bb[3] = Math.max(bb[3], y); }
      d += (k ? 'L' : 'M') + x.toFixed(2) + ',' + y.toFixed(2); }); d += 'Z'; }
  return d;
}

function iniciarMapa() {
  if (!LEAF()) { for (const i in G.geom) { const bb = [1e9, 1e9, -1e9, -1e9]; G.path[i] = geomPath(G.geom[i], bb); G.bbox[i] = bb; }
    for (const uf in G.ufGeom) G.ufPath[uf] = geomPath(G.ufGeom[uf]); iniciarSVG(); }
  else iniciarLeaflet();
  G.pronto = true;
}
function iniciarLeaflet() {
  const box = $('#map');
  if (G.map) { G.map.remove(); G.map = null; }
  box.innerHTML = '';
  const map = L.map(box, {zoomSnap: 0.25, minZoom: 3, maxZoom: 18, attributionControl: true}).setView([-14.5, -52], 4);
  G.map = map;
  map.createPane('rotulos'); map.getPane('rotulos').style.zIndex = 450; map.getPane('rotulos').style.pointerEvents = 'none';
  map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
  const esri = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
  const ruas = L.tileLayer(esri + 'World_Street_Map/MapServer/tile/{z}/{y}/{x}', {maxZoom: 19, crossOrigin: 'anonymous', attribution: 'Mapa &copy; Esri, HERE, Garmin, &copy; OpenStreetMap'});
  const satelite = L.layerGroup([
    L.tileLayer(esri + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', {maxZoom: 19, crossOrigin: 'anonymous', attribution: 'Imagens &copy; Esri, Maxar, Earthstar Geographics'}),
    L.tileLayer(esri + 'Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}', {maxZoom: 19, crossOrigin: 'anonymous', pane: 'rotulos'}),
    L.tileLayer(esri + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {maxZoom: 19, crossOrigin: 'anonymous', pane: 'rotulos'}),
  ]);
  ruas.addTo(map);
  G.render = L.canvas({padding: 0.5, tolerance: 3});
  G.bases = {ruas, satelite};
  const fit = L.control({position: 'topleft'});
  fit.onAdd = () => { const b = L.DomUtil.create('div', 'leaflet-bar'); b.innerHTML = '<a href="#" title="Enquadrar os municípios exibidos" role="button" style="font-size:15px">⤢</a>';
    L.DomEvent.on(b, 'click', ev => { L.DomEvent.preventDefault(ev); L.DomEvent.stopPropagation(ev); enquadrar(true); }); return b; };
  fit.addTo(map);
  const limpa = L.control({position: 'topleft'});
  limpa.onAdd = () => { const b = L.DomUtil.create('div', 'leaflet-bar mlimpa'); b.innerHTML = '<a href="#" title="Limpar a seleção de municípios do mapa" role="button">✕</a>'; b.style.display = 'none';
    L.DomEvent.on(b, 'click', ev => { L.DomEvent.preventDefault(ev); L.DomEvent.stopPropagation(ev); S.muns.clear(); atualizar(); enquadrar(true); }); G.bLimpaMapa = b; return b; };
  limpa.addTo(map);
  const render = G.render;
  if (Object.keys(G.ufGeom).length) {
    G.ufLayer = L.geoJSON({type: 'FeatureCollection', features: Object.entries(G.ufGeom).map(([uf, g]) => ({type: 'Feature', properties: {uf}, geometry: g}))},
      {interactive: false, renderer: render, style: {color: '#5F5A63', weight: 1, fill: false, opacity: G.op.uf}}).addTo(map);
  }
  G.grp = L.featureGroup().addTo(map);
  G.lyr = [];
  for (const k in G.geom) {
    const i = +k;
    const ly = L.geoJSON({type: 'Feature', properties: {}, geometry: G.geom[i]}, {renderer: render, bubblingMouseEvents: false});
    ly.on('mouseover', e => { ly.setStyle({weight: 2.5, color: '#1A1A1A'}); tipMun(i, e.originalEvent); });
    ly.on('mousemove', e => tipMove(e.originalEvent));
    ly.on('mouseout', () => { tipHide(); estiloMun(i); });
    ly.on('click', () => { tipHide(); toggle(S.muns, i); atualizar('mapa'); });
    G.lyr[i] = ly;
  }
  G.snvLayer = criarSNV(map);
  if (G.snvLayer) G.snvLayer.addTo(map);
  painelCamadas(map); opacidadeBase();
  setTimeout(() => map.invalidateSize(), 50);
}
function painelCamadas(map) {
  const C = L.control({position: 'topright'});
  C.onAdd = () => {
    const d = L.DomUtil.create('div', 'lyr-panel min');
    const sl = (id, v) => `<input type="range" min="0" max="100" value="${Math.round(v * 100)}" data-op="${id}" title="Opacidade"><span class="pct" data-pct="${id}">${Math.round(v * 100)}%</span>`;
    d.innerHTML = `<div class="lp-h"><b>Camadas</b><button type="button" class="lp-t" title="Recolher/expandir">+</button></div>
      <div class="lp-b">
        <div class="lp-g">Mapa de fundo</div>
        <label class="lp-r"><input type="radio" name="lpbase" value="ruas" checked> Ruas</label>
        <label class="lp-r"><input type="radio" name="lpbase" value="satelite"> Satélite com rótulos</label>
        <div class="lp-s">${sl('base', G.op.base)}</div>
        <div class="lp-g">Camadas temáticas</div>
        <label class="lp-r"><input type="checkbox" data-vis="mun" checked> Municípios (acidentes)</label>
        <div class="lp-s">${sl('mun', G.op.mun)}</div>
        ${G.snvLayer ? `<label class="lp-r"><input type="checkbox" data-vis="snv" checked> Rodovias (SNV 2024.01)</label>
        <div class="lp-s">${sl('snv', G.op.snv)}</div>
        <label class="lp-r lp-sub"><input type="checkbox" data-vis="rot" checked> Nomes das BRs (ao aproximar)</label>` : ''}
        ${G.ufLayer ? `<label class="lp-r"><input type="checkbox" data-vis="uf" checked> Limites estaduais</label>
        <div class="lp-s">${sl('uf', G.op.uf)}</div>` : ''}
      </div>`;
    L.DomEvent.disableClickPropagation(d); L.DomEvent.disableScrollPropagation(d);
    d.querySelector('.lp-t').onclick = e => { d.classList.toggle('min'); e.target.textContent = d.classList.contains('min') ? '+' : '–'; };
    d.querySelectorAll('input[name=lpbase]').forEach(r => r.onchange = () => {
      const alvo = G.bases[r.value], outro = G.bases[r.value === 'ruas' ? 'satelite' : 'ruas'];
      if (map.hasLayer(outro)) map.removeLayer(outro); if (!map.hasLayer(alvo)) alvo.addTo(map); opacidadeBase(); });
    d.querySelectorAll('input[data-vis]').forEach(c => c.onchange = () => visibilidade(c.dataset.vis, c.checked));
    let raf = null;
    d.querySelectorAll('input[data-op]').forEach(rg => rg.oninput = () => {
      const k = rg.dataset.op; G.op[k] = rg.value / 100; d.querySelector(`[data-pct=${k}]`).textContent = rg.value + '%';
      if (raf) cancelAnimationFrame(raf); raf = requestAnimationFrame(() => aplicarOpacidade(k)); });
    return d;
  };
  C.addTo(map);
}
function camadasBase(grupo) { const out = []; if (grupo.eachLayer) grupo.eachLayer(l => out.push(l)); else out.push(grupo); return out; }
function opacidadeBase() { for (const k of ['ruas', 'satelite']) for (const l of camadasBase(G.bases[k])) if (l.setOpacity) l.setOpacity(G.op.base); }
function aplicarOpacidade(k) {
  if (k === 'base') opacidadeBase();
  else if (k === 'mun') { for (const i in G.lyr) estiloMun(+i); }
  else if (k === 'snv') { for (const {ly} of G.snv) ly.setStyle({opacity: G.op.snv}); }
  else if (k === 'uf' && G.ufLayer) G.ufLayer.setStyle({opacity: G.op.uf});
}
function visibilidade(k, on) {
  const m = G.map, ly = {mun: G.grp, snv: G.snvLayer, uf: G.ufLayer, rot: G.rotulos}[k];
  if (!ly) return;
  if (k === 'rot') { G.vis.rot = on; rotularSNV(); return; }
  if (on && !m.hasLayer(ly)) ly.addTo(m); else if (!on && m.hasLayer(ly)) m.removeLayer(ly);
  if (k === 'mun' && on) snvNaFrente();
  if (k === 'snv') rotularSNV();
}

/* ---------- malha rodoviária SNV (DNIT 2024.01), simplificada e embutida (mesma da v4) */
let SNV = null;
async function carregarSNV() {
  if (SNV) return SNV;
  if (!$('#snvmeta')) return null;
  const meta = JSON.parse($('#snvmeta').textContent);
  const d = new Int32Array(await gunzipB64('snvblob')); let k = 0;
  const feats = meta.f.map(([br, l, a, uf, lens]) => {
    const parts = lens.map(n => { const p = []; let x = 0, y = 0; for (let j = 0; j < n; j++) { x += d[k++]; y += d[k++]; p.push([y / 1e4, x / 1e4]); } return p; });
    return {br: +br, brTxt: br, leg: meta.leg[l], adm: meta.adm[a], uf, parts};
  });
  SNV = feats; return feats;
}
const ZOOM_ROTULO = 8;
function criarSNV(map) {
  if (!SNV) return null;
  const rend = G.render;
  const grp = L.layerGroup();
  G.snv = SNV.filter(f => f.br > 0).map(f => {
    const ly = L.polyline(f.parts, {renderer: rend, color: '#D7191C', weight: f.leg === 'Duplicada' ? 2.6 : 1.8, opacity: G.op.snv,
      dashArray: f.leg.startsWith('Em obra') || f.leg === 'Leito Natural' || f.leg === 'Implantada' ? '4 4' : null});
    ly.on('mouseover', e => { ly.setStyle({weight: 5}); tipShow(`<b>BR-${esc(f.brTxt)}</b> · ${esc(f.uf)}<br>Situação: ${esc(f.leg)}<br>Administração: ${esc(f.adm)}<br>Concessão: <b>${f.adm === 'Concessão Federal' ? 'Sim' : 'Não'}</b>`, e.originalEvent); });
    ly.on('mousemove', e => tipMove(e.originalEvent));
    ly.on('mouseout', () => { ly.setStyle({weight: f.leg === 'Duplicada' ? 2.6 : 1.8}); tipHide(); });
    grp.addLayer(ly);
    let n = 0; for (const p of f.parts) n += p.length;
    let mid = null, k = Math.floor(n / 2); for (const p of f.parts) { if (k < p.length) { mid = p[k]; break; } k -= p.length; }
    return {f, ly, mid};
  });
  G.rotulos = L.layerGroup().addTo(map);
  map.on('zoomend moveend', rotularSNV);
  map.on('overlayadd overlayremove', rotularSNV);
  return grp;
}
function rotularSNV() {
  if (!G.rotulos || !G.map) return;
  G.rotulos.clearLayers();
  if (!G.vis.rot || G.map.getZoom() < ZOOM_ROTULO || !G.map.hasLayer(G.snvLayer)) return;
  const b = G.map.getBounds().pad(0.05), usados = new Set(); let qt = 0;
  for (const {f, ly, mid} of G.snv) {
    if (!mid || !G.snvLayer.hasLayer(ly) || !b.contains(mid)) continue;
    const p = G.map.latLngToContainerPoint(mid), cel = f.br + '|' + Math.floor(p.x / 170) + '|' + Math.floor(p.y / 110);
    if (usados.has(cel)) continue; usados.add(cel);
    L.marker(mid, {interactive: false, keyboard: false, pane: 'rotulos',
      icon: L.divIcon({className: 'br-rot', html: 'BR-' + esc(f.brTxt), iconSize: null})}).addTo(G.rotulos);
    if (++qt > 250) break;
  }
}
function snvNaFrente() { if (G.snvLayer && G.map.hasLayer(G.snvLayer)) G.snvLayer.eachLayer(l => l.bringToFront()); }
function filtrarSNV() {
  if (!G.snvLayer) return;
  for (const {f, ly} of G.snv) {
    const ok = (!S.brs.size || S.brs.has(f.br)) && (!S.ufs.size || S.ufs.has(f.uf));
    if (ok && !G.snvLayer.hasLayer(ly)) G.snvLayer.addLayer(ly); else if (!ok && G.snvLayer.hasLayer(ly)) G.snvLayer.removeLayer(ly);
  }
  rotularSNV();
}

function tipMunHtml(i) { const r = G.info && G.info.get(i); if (!r) return '';
  return `<b>${esc(MUN_NOME[i])}</b> – ${MUN_UF[i]} <span style="color:var(--txt2)">(cd_mun ${MUN_COD[i]})</span><br>Acidentes: <b>${fInt(r.tot)}</b> (${fPct(G.totCtx ? r.tot / G.totCtx * 100 : 0)} do contexto)<br>Soma TAC PNCT: ${fSoma(r.tac)}<br>Soma TSAC PNCT: ${fSoma(r.tsac)}<br>Pessoas: ${fInt(r.pes)} · Mortos: ${fInt(r.mor)}`; }
function tipMun(i, e) { const h = tipMunHtml(i); if (h) tipShow(h, e); }
function estiloLeaflet(i) {
  const ly = G.lyr[i], r = G.info && G.info.get(i);
  if (!r) { if (G.grp.hasLayer(ly)) G.grp.removeLayer(ly); return; }
  if (!G.grp.hasLayer(ly)) G.grp.addLayer(ly);
  const sel = S.muns.has(i);
  ly.setStyle({fillColor: cor(r.tot, G.lim), fillOpacity: G.op.mun, color: sel ? COR.lar : '#FFFFFF', weight: sel ? 3 : 0.5, opacity: sel ? 1 : .8});
  if (sel) ly.bringToFront();
}
function enquadrarLeaflet(tudo) {
  const alvo = (!tudo && S.muns.size) ? [...S.muns] : [...(G.info ? G.info.keys() : [])];
  let b = null;
  for (const i of alvo) { const ly = G.lyr[i]; if (!ly) continue; const lb = ly.getBounds(); b = b ? b.extend(lb) : L.latLngBounds(lb.getSouthWest(), lb.getNorthEast()); }
  if (b && b.isValid()) G.map.fitBounds(b, {padding: [18, 18], maxZoom: 12});
  else G.map.setView([-14.5, -52], 4);
}

function iniciarSVG() {
  const box = $('#map'); box.innerHTML = '';
  const svg = el('svg', {}, box); G.svg = svg; const g = el('g', {}, svg); G.g = g;
  G.gUF = el('g', {'pointer-events': 'none'}, g); G.gM = el('g', {}, g);
  for (const uf in G.ufPath) el('path', {d: G.ufPath[uf], fill: '#fff', stroke: '#A8A2AD', 'stroke-width': .8, 'vector-effect': 'non-scaling-stroke', 'data-uf': uf}, G.gUF);
  G.els = [];
  for (const k in G.path) { const p = el('path', {d: G.path[k], 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round'}, G.gM); p.dataset.i = k; G.els[+k] = p; }
  const ctl = document.createElement('div'); ctl.className = 'mapctl';
  ctl.innerHTML = '<button title="Aproximar">+</button><button title="Afastar">−</button><button title="Enquadrar" style="font-size:12px">⤢</button>';
  box.appendChild(ctl);
  const [bIn, bOut, bFit] = ctl.querySelectorAll('button');
  bIn.onclick = () => zoomEm(1.6); bOut.onclick = () => zoomEm(1 / 1.6); bFit.onclick = () => enquadrar(true);
  svg.addEventListener('wheel', e => { e.preventDefault(); const r = svg.getBoundingClientRect(); zoomEm(e.deltaY < 0 ? 1.25 : 0.8, e.clientX - r.left, e.clientY - r.top); }, {passive: false});
  let drag = null;
  svg.addEventListener('pointerdown', e => { drag = {x: e.clientX, y: e.clientY, tx: G.tr.x, ty: G.tr.y, moved: false}; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointermove', e => {
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; svg.classList.add('drag'); tipHide(); }
      if (drag.moved) { G.tr.x = drag.tx + dx; G.tr.y = drag.ty + dy; aplicarTr(); return; } }
    const t = document.elementFromPoint(e.clientX, e.clientY); const i = t && t.dataset && t.dataset.i;
    if (i != null && G.info && G.info.has(+i)) { tipMun(+i, e);
      if (G.hover !== +i) { if (G.hover != null && G.els[G.hover]) estiloMun(G.hover); G.hover = +i; t.setAttribute('stroke', '#1A1A1A'); t.setAttribute('stroke-width', 2); }
    } else { tipHide(); if (G.hover != null && G.els[G.hover]) estiloMun(G.hover); G.hover = null; }
  });
  svg.addEventListener('pointerup', e => { const d = drag; drag = null; svg.classList.remove('drag');
    if (d && !d.moved) { const t = document.elementFromPoint(e.clientX, e.clientY); const i = t && t.dataset && t.dataset.i;
      if (i != null && G.info && G.info.has(+i)) { tipHide(); toggle(S.muns, +i); atualizar('mapa'); } } });
  svg.addEventListener('pointerleave', () => { tipHide(); });
}
function aplicarTr() { G.g.setAttribute('transform', `translate(${G.tr.x},${G.tr.y}) scale(${G.tr.k})`); }
function zoomEm(f, px, py) { const r = G.svg.getBoundingClientRect(); if (px == null) { px = r.width / 2; py = r.height / 2; }
  const k = Math.min(400, Math.max(0.5, G.tr.k * f)); f = k / G.tr.k; G.tr.x = px - (px - G.tr.x) * f; G.tr.y = py - (py - G.tr.y) * f; G.tr.k = k; aplicarTr(); }
function enquadrar(tudo) {
  if (G.map) return enquadrarLeaflet(tudo);
  const r = G.svg.getBoundingClientRect(); if (!r.width) return;
  let bb = [1e9, 1e9, -1e9, -1e9], n = 0;
  const alvo = (!tudo && S.muns.size) ? [...S.muns] : [...(G.info ? G.info.keys() : [])];
  for (const i of alvo) { const b = G.bbox[i]; if (!b) continue; n++; bb = [Math.min(bb[0], b[0]), Math.min(bb[1], b[1]), Math.max(bb[2], b[2]), Math.max(bb[3], b[3])]; }
  if (!n) bb = [0, 0, ...proj(-34, -34)];
  const pad = 20, w = Math.max(bb[2] - bb[0], 2), h = Math.max(bb[3] - bb[1], 2);
  const k = Math.min((r.width - 2 * pad) / w, (r.height - 2 * pad) / h, 300);
  G.tr = {k, x: (r.width - w * k) / 2 - bb[0] * k, y: (r.height - h * k) / 2 - bb[1] * k}; aplicarTr();
}
function cor(v, lim) { for (let i = 1; i < lim.length; i++) if (v <= lim[i]) return ESCALA[Math.min(i - 1, ESCALA.length - 1)]; return ESCALA[ESCALA.length - 1]; }
function estiloMun(i) { if (G.map) return estiloLeaflet(i);
  const p = G.els[i], r = G.info && G.info.get(i);
  if (!p) return;
  if (!r) { p.setAttribute('display', 'none'); return; }
  p.removeAttribute('display'); p.setAttribute('fill', cor(r.tot, G.lim)); p.setAttribute('fill-opacity', .9);
  const sel = S.muns.has(i); p.setAttribute('stroke', sel ? COR.lar : '#fff'); p.setAttribute('stroke-width', sel ? 2.5 : .4);
  if (sel) p.parentNode.appendChild(p); }
/* classes por quantis arredondados (5 classes) */
function classes(vals) {
  if (!vals.length) return [0, Infinity];
  const v = vals.slice().sort((a, b) => a - b), q = p => v[Math.min(v.length - 1, Math.floor(p * v.length))];
  const nice = x => { if (x < 10) return Math.max(1, Math.round(x)); const p = Math.pow(10, Math.floor(Math.log10(x)) - 1); return Math.round(x / p) * p; };
  const lim = [0]; for (const p of [.2, .4, .6, .8]) { const c = nice(q(p)); if (c > lim[lim.length - 1]) lim.push(c); }
  lim.push(Infinity); return lim;
}
let ultimoEnquadre = '';
function desenharMapa(ixMapa, origem) {
  if (!G.pronto) return;
  const M = porMun(ixMapa); G.info = new Map(); G.totCtx = ixMapa.length; let semGeo = 0;
  for (const [k, r] of M) { if (G.has[k]) G.info.set(k, r); else semGeo += r.tot; }
  G.lim = classes([...G.info.values()].map(r => r.tot));
  if (G.map) { for (const i in G.lyr) estiloMun(+i); filtrarSNV(); snvNaFrente(); } else for (const i in G.els) estiloMun(+i);
  if (!G.map && G.gUF) for (const p of G.gUF.children) p.setAttribute('fill', S.ufs.size && !S.ufs.has(p.dataset.uf) ? '#F1EFF2' : '#fff');
  const leg = []; for (let i = 1; i < G.lim.length; i++) { const lo = G.lim[i - 1] + 1, hi = G.lim[i]; leg.push(`<span><i style="background:${ESCALA[Math.min(i - 1, 4)]}"></i>${hi === Infinity ? '&gt; ' + fInt(lo - 1) : (lo === hi ? fInt(hi) : fInt(lo) + ' – ' + fInt(hi))}</span>`); }
  $('#mleg').innerHTML = '<span>Acidentes por município:</span>' + leg.join('') + (G.snvLayer ? '<span style="margin-left:12px"><i style="background:#D7191C;height:3px"></i>Rodovias (SNV) — nomes das BRs aparecem ao aproximar o mapa</span>' : '');
  $('#mnote').textContent = semGeo ? `${fInt(semGeo)} acidente(s) do contexto sem município associado (sem cd_mun, fora da malha municipal) não aparecem no mapa, mas entram nos cartões e gráficos.` : '';
  if (G.bLimpaMapa) G.bLimpaMapa.style.display = S.muns.size ? '' : 'none';
  const chave = [...S.anos].sort() + '|' + [...S.ufs].sort() + '|' + [...S.muns].sort() + '|' + [...S.brs].sort();
  if (chave !== ultimoEnquadre && origem !== 'mapa') { enquadrar(false); }
  ultimoEnquadre = chave;
}
async function carregarMapa() {
  $('#map').innerHTML = '<div class="mapmsg"><div class="spin"></div>Preparando a malha municipal…</div>';
  try { await carregarMalhaMun(); } catch (e) { $('#map').innerHTML = `<div class="mapmsg">Mapa indisponível: ${esc(e.message)}</div>`; return; }
  try { await carregarSNV(); } catch (e) { console.warn('SNV', e); }
  await carregarUF();
  iniciarMapa(); ultimoEnquadre = ''; desenharMapa(contexto('muns'));
}

/* ====================================================================== tabela */
const COLS = [
  ['data', 'Data', i => i, 'd'], ['id', 'ID', i => ID[i], 'n'],
  ['uf', 'UF', i => CAT.uf[D.uf[i]], 's'], ['mun', 'Município', i => D.mun[i] === SEM_MUN ? '(sem município)' : MUN_NOME[D.mun[i]], 's'], ['br', 'BR', i => D.br[i], 'n'],
  ['km', 'km', i => D.km[i] / 10, 'n'], ['pista', 'Tipo de pista', i => CAT.pista[D.pista[i]], 's'],
  ['fase', 'Fase do dia', i => CAT.fase[D.fase[i]], 's'], ['dia', 'Dia da semana', i => CAT.dia[D.dia[i]], 's'],
  ['vmda', 'VMDA PNCT', i => VMDA[i], 'n'], ['ext', 'Extensão PNCT (km)', extV, 'n'], ['pes', 'Pessoas', i => D.pes[i], 'n'], ['ile', 'Ilesos', i => D.ile[i], 'n'],
  ['fl', 'Feridos leves', i => D.fl[i], 'n'], ['fg', 'Feridos graves', i => D.fg[i], 'n'], ['mor', 'Mortos', i => D.mor[i], 'n'], ['ign', 'Ignorados', i => D.ign[i], 'n'],
  ['nvp', 'Reg. pessoas', i => D.nvp[i], 'n'], ['peso', 'Peso UPS', i => D.peso[i], 'n'], ['tac', 'TAC PNCT', i => TAC[i], 'n'], ['tsac', 'TSAC PNCT', i => TSAC[i], 'n'],
];
const TB = {ord: null, dir: -1, pag: 1, tam: 50, q: '', linhas: []};
function linhasTabela(ix) {
  let L = ix; const q = norm(TB.q);
  if (q) L = ix.filter(i => norm(MUN_NOME[D.mun[i]] + CAT.uf[D.uf[i]]).includes(q) || ('BR' + D.br[i]).includes(q) || String(ID[i]) === TB.q ||
    norm(CAT.pista[D.pista[i]] + CAT.fase[D.fase[i]] + CAT.dia[D.dia[i]]).includes(q));
  if (!TB.ord) return Int32Array.from(L).reverse();   // base em ordem cronológica: padrão = mais recente primeiro
  const c = COLS.find(c => c[0] === TB.ord), get = c[2], d = TB.dir;
  const key = Array.from(L, get);
  const ord = Array.from(L, (_, k) => k).sort((a, b) => { const x = key[a], y = key[b];
    if (typeof x === 'string') return x.localeCompare(y, 'pt-BR') * d || L[a] - L[b];
    return (x - y) * d || L[a] - L[b]; });
  return ord.map(k => L[k]);
}
function fmtCel(c, v) { if (c[0] === 'tac' || c[0] === 'tsac') return fDec(v, 4); if (c[0] === 'ext' || c[0] === 'km') return fDec(v, 1);
  if (c[0] === 'data') return dataTxt(v); if (c[0] === 'br') return v || '–'; if (c[0] === 'id') return v; if (c[3] === 'n') return fInt(v); return esc(v); }
function renderTabela(ix) {
  TB.linhas = linhasTabela(ix);
  const n = TB.linhas.length, pags = Math.max(1, Math.ceil(n / TB.tam)); TB.pag = Math.min(TB.pag, pags);
  $('#tbl thead').innerHTML = '<tr>' + COLS.map(c => `<th data-c="${c[0]}" class="${c[3] === 'n' ? 'num' : ''}">${c[1]}${TB.ord === c[0] ? (TB.dir > 0 ? ' ▲' : ' ▼') : (!TB.ord && c[0] === 'data' ? ' ▼' : '')}</th>`).join('') + '</tr>';
  const ini = (TB.pag - 1) * TB.tam, page = Array.from(TB.linhas.slice(ini, ini + TB.tam));
  $('#tbl tbody').innerHTML = page.map(i => `<tr data-i="${i}" class="${S.muns.has(D.mun[i]) ? 'sel' : ''}">` + COLS.map(c => `<td class="${c[3] === 'n' ? 'num' : ''}">${fmtCel(c, c[2](i))}</td>`).join('') + '</tr>').join('')
    || `<tr><td colspan="${COLS.length}" style="text-align:center;color:var(--txt2);padding:18px">Nenhum acidente no contexto selecionado</td></tr>`;
  $('#tInfo').innerHTML = `<b>${fInt(n)}</b> acidentes encontrados` + (TB.q ? ' · pesquisa textual aplicada só à tabela' : '');
  $('#pPag').textContent = `Página ${fInt(TB.pag)} de ${fInt(pags)}`;
  $('#pPrev').disabled = TB.pag <= 1; $('#pNext').disabled = TB.pag >= pags;
}

/* ====================================================================== exportação */
function baixar(blob, nome) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }
const EXP = [['id', i => ID[i]], ['data', i => (D.ano[i] + ANO0) + '-' + String(D.mes[i]).padStart(2, '0') + '-' + String(D.dd[i]).padStart(2, '0')],
  ['uf', i => CAT.uf[D.uf[i]]], ['cd_mun', i => D.mun[i] === SEM_MUN ? '' : MUN_COD[D.mun[i]]], ['municipio', i => D.mun[i] === SEM_MUN ? '' : MUN_NOME[D.mun[i]]],
  ['br', i => D.br[i]], ['km', i => D.km[i] / 10], ['tipo_pista', i => CAT.pista[D.pista[i]]], ['fase_dia', i => CAT.fase[D.fase[i]]], ['dia_semana', i => CAT.dia[D.dia[i]]],
  ['vmda_pnct_total', i => VMDA[i]], ['vl_extensao_pnct', extV], ['pessoas', i => D.pes[i]], ['ilesos', i => D.ile[i]], ['feridos_leves', i => D.fl[i]],
  ['feridos_graves', i => D.fg[i]], ['mortos', i => D.mor[i]], ['ignorados', i => D.ign[i]], ['registros_pessoas', i => D.nvp[i]], ['valor_peso', i => D.peso[i]], ['tac_pnct', i => TAC[i]], ['tsac_pnct', i => TSAC[i]]];
function exportarCSV() {
  const partes = ['﻿' + EXP.map(e => e[0]).join(';') + '\n']; let buf = [];
  for (const i of TB.linhas) { buf.push(EXP.map(([, f]) => { const v = f(i); return typeof v === 'number' ? (Number.isNaN(v) ? '' : String(v).replace('.', ',')) : '"' + String(v).replace(/"/g, '""') + '"'; }).join(';'));
    if (buf.length === 5000) { partes.push(buf.join('\n') + '\n'); buf = []; } }
  if (buf.length) partes.push(buf.join('\n') + '\n');
  baixar(new Blob(partes, {type: 'text/csv;charset=utf-8'}), 'acidentes_filtrados.csv');
}
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(crc, b) { crc = ~crc >>> 0; for (let i = 0; i < b.length; i++) crc = CRC[(crc ^ b[i]) & 255] ^ (crc >>> 8); return ~crc >>> 0; }
async function entradaZip(nome, geradorTexto) {
  const enc = new TextEncoder(); let crc = 0, tam = 0; const chunks = [];
  const usaDeflate = typeof CompressionStream !== 'undefined';
  let writer, leitura;
  if (usaDeflate) { const cs = new CompressionStream('deflate-raw'); writer = cs.writable.getWriter(); leitura = new Response(cs.readable).arrayBuffer(); }
  for (const txt of geradorTexto()) { const b = enc.encode(txt); crc = crc32(crc, b); tam += b.length; if (usaDeflate) await writer.write(b); else chunks.push(b); }
  let dados; if (usaDeflate) { await writer.close(); dados = new Uint8Array(await leitura); } else dados = new Uint8Array(await new Blob(chunks).arrayBuffer());
  return {nome: enc.encode(nome), crc, tam, comp: dados.length, dados, metodo: usaDeflate ? 8 : 0};
}
function zip(entradas) {
  const partes = [], central = []; let off = 0;
  for (const e of entradas) {
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, e.metodo, true);
    h.setUint32(14, e.crc, true); h.setUint32(18, e.comp, true); h.setUint32(22, e.tam, true); h.setUint16(26, e.nome.length, true);
    partes.push(h.buffer, e.nome, e.dados);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, e.metodo, true);
    c.setUint32(16, e.crc, true); c.setUint32(20, e.comp, true); c.setUint32(24, e.tam, true); c.setUint16(28, e.nome.length, true); c.setUint32(42, off, true);
    central.push(c.buffer, e.nome); off += 30 + e.nome.length + e.comp;
  }
  const tamC = central.reduce((s, p) => s + p.byteLength, 0);
  const f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, entradas.length, true); f.setUint16(10, entradas.length, true); f.setUint32(12, tamC, true); f.setUint32(16, off, true);
  return new Blob([...partes, ...central, f.buffer], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
async function exportarXLSX() {
  const btn = $('#bXlsx');
  if (TB.linhas.length > 1048575) { alert('O Excel aceita no máximo 1.048.575 linhas. Aplique filtros ou use a exportação em CSV.'); return; }
  btn.disabled = true; btn.textContent = 'Gerando…';
  try {
    const xe = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    const col = n => { let s = ''; n++; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
    const linhas = TB.linhas;
    function* sheet() {
      yield '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>';
      yield '<row r="1">' + EXP.map((e, c) => `<c r="${col(c)}1" t="inlineStr"><is><t>${e[0]}</t></is></c>`).join('') + '</row>';
      let buf = '';
      for (let k = 0; k < linhas.length; k++) { const i = linhas[k], r = k + 2; let s = `<row r="${r}">`;
        EXP.forEach(([, f], c) => { const v = f(i); if (typeof v === 'number') { if (!Number.isNaN(v)) s += `<c r="${col(c)}${r}"><v>${v}</v></c>`; } else s += `<c r="${col(c)}${r}" t="inlineStr"><is><t>${xe(v)}</t></is></c>`; });
        buf += s + '</row>'; if (k % 2000 === 1999) { yield buf; buf = ''; } }
      yield buf + '</sheetData></worksheet>';
    }
    const fixo = (txt) => function* () { yield txt; };
    const ents = [
      await entradaZip('[Content_Types].xml', fixo('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>')),
      await entradaZip('_rels/.rels', fixo('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')),
      await entradaZip('xl/workbook.xml', fixo('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="acidentes" sheetId="1" r:id="rId1"/></sheets></workbook>')),
      await entradaZip('xl/_rels/workbook.xml.rels', fixo('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>')),
      await entradaZip('xl/worksheets/sheet1.xml', sheet),
    ];
    baixar(zip(ents), 'acidentes_filtrados.xlsx');
  } catch (e) { alert('Falha ao gerar o Excel: ' + e.message); console.error(e); }
  finally { btn.disabled = false; btn.textContent = 'Exportar Excel'; }
}

/* ====================================================================== orquestração */
let ordemPista = 'desc', modoTempo = 'mes', critBR = 'acid', topBR = 10, msUF, msMun, msBR;
function chips() {
  const it = [];
  const x = (nome, vals, dim) => { if (vals.length) it.push({nome, vals, dim}); };
  it.push('Ano: ' + [...S.anos][0]);
  x('UF', [...S.ufs].sort(), 'ufs'); x('Município', [...S.muns].map(munLabel), 'muns'); x('BR', [...S.brs].sort((a, b) => a - b).map(brTxt), 'brs');
  if (S.vmda) it.push({nome: 'VMDA', vals: [fInt(S.vmda[0]) + ' a ' + fInt(S.vmda[1])], dim: 'vmda'});
  x('Mês', [...S.meses].sort((a, b) => a - b).map(m => MESES[m - 1]), 'meses'); x('Mês/ano', [...S.anomes].sort((a, b) => a - b).map(ymTxt), 'anomes');
  x('Pista', [...S.pista].map(i => CAT.pista[i]), 'pista'); x('Fase do dia', [...S.fase].map(i => CAT.fase[i]), 'fase'); x('Dia', [...S.dia].sort().map(i => CAT.dia[i]), 'dia');
  x('Severidade', [...S.sev].map(k => SEV.find(s => s[0] === k)[1]), 'sev');
  for (const d of PD) x(d.nome, [...S[d.k]].sort((a, b) => a - b).map(i => d.cats()[i]), d.k);
  $('#chips').innerHTML = '<span class="lbl">Filtros ativos:</span>' + it.map(c => typeof c === 'string' ? `<span class="chip">${esc(c)}</span>` : `<span class="chip">${esc(c.nome)}: ${esc(c.vals.join(', '))}<b data-d="${c.dim}" title="Remover">×</b></span>`).join('');
  $('#chips').querySelectorAll('b[data-d]').forEach(b => b.onclick = () => { if (b.dataset.d === 'vmda') S.vmda = null; else S[b.dataset.d].clear(); atualizar(); });
}

const AGG = {};   // últimos agregados (usado nas validações)
function atualizar(origem) {
  sanear(); CACHE = new Map();
  const ix = contexto(), k = kpis(ix);
  Object.assign(AGG, {kpis: k});
  $('#kTot').textContent = fInt(k.total); $('#kTotS').textContent = fInt(k.pes) + ' pessoas envolvidas · ' + fInt(k.nvp) + ' registros de pessoas';
  $('#kTac').textContent = fSoma(k.tac); $('#kTacS').textContent = 'soma de ' + fInt(k.total) + ' acidentes';
  $('#kTsac').textContent = fSoma(k.tsac); $('#kTsacS').textContent = 'soma de ' + fInt(k.total) + ' acidentes';

  // temporal: mês do ano ou série mensal (ignora as próprias seleções de mês)
  const ixT = contexto('meses,anomes');
  let cats, cnt, tac, tsac, selT, clickT, tipT, rotCat = null;
  if (modoTempo === 'mes') {
    const m = porMes(ixT); cats = MESES; cnt = m.c; tac = m.t; tsac = m.s;
    selT = new Set([...S.meses].map(x => x - 1)); clickT = c => { toggle(S.meses, c + 1); atualizar(); }; tipT = c => MESES_N[c];
    $('#subMes').textContent = 'Ano ' + [...S.anos][0] + ([...S.anos][0] === 2026 ? ' (dados até outubro)' : '') + '. Clique em um mês para filtrar.';
  } else {
    const anos = S.anos.size ? [...S.anos].sort((a, b) => a - b) : ANOS;
    const y0 = Math.max(YM_MIN, (anos[0] - ANO0) * 12), y1 = Math.min(YM_MAX, (anos[anos.length - 1] - ANO0) * 12 + 11);
    const m = porYM(ixT, y0, y1); cnt = m.c; tac = m.t; tsac = m.s; cats = cnt.map((_, k2) => ymTxt(y0 + k2));
    const anosSet = new Set(anos);
    cnt = cnt.map((v, k2) => anosSet.has(ANO0 + Math.floor((y0 + k2) / 12)) ? v : null);
    tac = tac.map((v, k2) => cnt[k2] == null ? null : v); tsac = tsac.map((v, k2) => cnt[k2] == null ? null : v);
    selT = new Set([...S.anomes].map(x => x - y0)); clickT = c => { toggle(S.anomes, y0 + c); atualizar(); }; tipT = c => ymLongo(y0 + c);
    const passo = cats.length > 48 ? 12 : cats.length > 24 ? 6 : cats.length > 12 ? 3 : 1;
    rotCat = c => ((y0 + c) % 12) % passo === 0 ? (passo >= 12 ? String(ANO0 + Math.floor((y0 + c) / 12)) : cats[c]) : '';
    $('#subMes').textContent = 'Série mensal dos anos selecionados. Clique em um mês para filtrar.';
  }
  // soma do período; sem acidentes (ou mês ainda sem dados) fica vazio
  tac = tac.map((v, k2) => cnt[k2] ? v : null); tsac = tsac.map((v, k2) => cnt[k2] ? v : null);
  const totT = cnt.reduce((a, b) => a + (b || 0), 0);
  Object.assign(AGG, {mes: cnt, tacMes: tac, tsacMes: tsac});
  const mm = porMes(ixT), anoSel = [...S.anos][0], ultMes = anoSel === ANO0 + Math.floor(YM_MAX / 12) ? YM_MAX % 12 : 11;
  for (const k of ['fer', 'mor']) mm[k] = mm[k].map((v, c) => c > ultMes ? null : v);
  for (let c = ultMes + 1; c < 12; c++) cnt[c] = null;
  Object.assign(AGG, {ferMes: mm.fer, morMes: mm.mor});
  legenda($('#legMes'), [{name: 'Acidentes (barras, eixo esquerdo)', color: COR.roxo}, {name: 'Feridos leves + graves (eixo direito)', color: COR.lar}, {name: 'Mortos (eixo direito)', color: COR.mortos}], null, null);
  barras($('#cMes'), {cats, series: [{name: 'Acidentes', color: COR.roxo, values: cnt}], selCats: selT, fmtY: v => fInt(v), rotCat,
    rotulos: v => fInt(v), linhas: [{name: 'Feridos', color: COR.lar, values: mm.fer, eixoNome: 'Pessoas'}, {name: 'Mortos', color: COR.mortos, values: mm.mor, rotulo: true}],
    fmtTip: (c) => `<b>${tipT(c)}</b><br>${fInt(cnt[c])} acidentes (${fPct(totT ? cnt[c] / totT * 100 : 0)} do ano)<br>Feridos leves: ${fInt(mm.fl[c])} · graves: ${fInt(mm.fg[c])}<br>Total de feridos: <b>${fInt(mm.fer[c])}</b><br>Mortos: <b>${fInt(mm.mor[c])}</b>`, onCat: clickT});

  // rodovias mais perigosas (ignora a própria seleção de BR)
  const crit = {acid: ['acid', 'acidentes'], mor: ['mor', 'mortos'], fer: ['fer', 'feridos (leves + graves)']}[critBR];
  const rk = porBR(contexto('brs')), totCrit = rk.reduce((a, r) => a + r[crit[0]], 0);
  rk.sort((a, b) => b[crit[0]] - a[crit[0]] || b.acid - a.acid || a.br - b.br);
  const top = rk.slice(0, topBR); AGG.brRank = rk;
  $('#subBR').textContent = `Top ${topBR} BRs por nº de ${crit[1]} no contexto filtrado. Clique em uma barra para filtrar a rodovia.`;
  barras($('#cBR'), {cats: top.map(r => brTxt(r.br)), series: [{name: crit[1], color: critBR === 'mor' ? COR.escuro : critBR === 'fer' ? COR.lar : COR.roxo, values: top.map(r => r[crit[0]])}],
    selCats: new Set(top.map((r, i) => S.brs.has(r.br) ? i : -1).filter(i => i >= 0)), fmtY: v => fInt(v), rotulos: v => fInt(v), total: totCrit,
    fmtTip: i => { const r = top[i]; return `<b>${brTxt(r.br)}</b> · ${i + 1}º lugar<br>Acidentes: ${fInt(r.acid)}<br>Feridos (leves + graves): ${fInt(r.fer)}<br>Mortos: ${fInt(r.mor)}<br>Soma TSAC PNCT: ${fSoma(r.tsac)}<br>${fPct(totCrit ? r[crit[0]] / totCrit * 100 : 0)} do total de ${crit[1]} nas BRs`; },
    onCat: i => { toggle(S.brs, top[i].br); atualizar(); }});
  legenda($('#legInd'), [{name: 'Soma do TAC PNCT', color: COR.roxo}, {name: 'Soma do TSAC PNCT', color: COR.lar}], null, null);
  const mxInd = Math.max(0, ...tac, ...tsac), casasInd = mxInd > 0 ? Math.min(4, Math.max(0, Math.ceil(-Math.log10(mxInd / 20)))) : 0;
  barras($('#cInd'), {cats, series: [{name: 'TAC', color: COR.roxo, values: tac}, {name: 'TSAC', color: COR.lar, values: tsac}], selCats: selT, rotCat,
    fmtY: v => fDec(v, casasInd), fmtTip: (c, s, v) => `<b>${tipT(c)}</b><br>Soma do TAC PNCT: ${fSoma(tac[c])}<br>Soma do TSAC PNCT: ${fSoma(tsac[c])}<br>Soma de ${fInt(cnt[c])} acidentes`, onCat: clickT});

  // tipo de pista
  const pv = porCat(contexto('pista'), 'pista', CAT.pista.length), tp = pv.reduce((a, b) => a + b, 0);
  const ordP = CAT.pista.map((_, i) => i).sort((a, b) => (pv[a] - pv[b]) * (ordemPista === 'desc' ? -1 : 1));
  AGG.pista = pv;
  barras($('#cPista'), {cats: ordP.map(i => CAT.pista[i]), series: [{name: 'Acidentes', color: COR.roxo, values: ordP.map(i => pv[i])}], total: tp,
    selCats: new Set(ordP.map((i, k2) => S.pista.has(i) ? k2 : -1).filter(k2 => k2 >= 0)), fmtY: v => fInt(v), rotulos: v => fInt(v),
    fmtTip: (c, s, v) => `<b>${CAT.pista[ordP[c]]}</b><br>${fInt(v)} acidentes<br>${fPct(tp ? v / tp * 100 : 0)} do total`, onCat: c => { toggle(S.pista, ordP[c]); atualizar(); }});
  // fase do dia
  AGG.fase = porCat(contexto('fase'), 'fase', CAT.fase.length);
  rosca($('#cFase'), {cats: CAT.fase, values: AGG.fase, cores: COR_FASE, sel: S.fase, onClick: i => { toggle(S.fase, i); atualizar(); }});
  // dia da semana
  const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const dv = porCat(contexto('dia'), 'dia', CAT.dia.length), td = dv.reduce((a, b) => a + b, 0);
  AGG.dia = dv;
  barras($('#cDia'), {cats: DIAS, series: [{name: 'Acidentes', color: COR.roxo, values: dv}], selCats: S.dia, fmtY: v => fInt(v), rotulos: v => fInt(v), total: td,
    fmtTip: (c, s, v) => `<b>${CAT.dia[c]}</b><br>${fInt(v)} acidentes<br>${fPct(td ? v / td * 100 : 0)} do total`, onCat: c => { toggle(S.dia, c); atualizar(); }});
  // severidade (pessoas, base de acidentes)
  const sv = sevSoma(contexto('sev')), ts = sv.reduce((a, b) => a + b, 0), selSev = new Set(SEV.map(([k2], j) => S.sev.has(k2) ? j : -1).filter(j => j >= 0));
  AGG.sev = sv;
  barras($('#cSev'), {cats: SEV.map(s => s[1].replace('Feridos ', 'F. ')), series: [{name: 'Pessoas', color: COR.lilas, values: sv}], selCats: selSev, fmtY: v => fInt(v), rotulos: v => fInt(v), total: ts,
    cores: SEV.map(s => s[2]), fmtTip: (c, s, v) => `<b>${SEV[c][1]}</b><br>${fInt(v)} pessoas<br>${fPct(ts ? v / ts * 100 : 0)} das pessoas classificadas`, onCat: c => { toggle(S.sev, SEV[c][0]); atualizar(); }});

  // envolvidos
  const EN = contaEnvTodos(), ev = EN.veic, ee = EN.env, ef = EN.faixa, es = EN.sexo;
  Object.assign(AGG, {veic: ev, env: ee, faixa: ef, sexo: es});
  const ordV = CAT.veic.map((_, i) => i).sort((a, b) => (CAT.veic[a] === 'Outros') - (CAT.veic[b] === 'Outros') || ev.cnt[b] - ev.cnt[a]);
  barras($('#cVeic'), {cats: ordV.map(i => CAT.veic[i]), series: [{name: 'Acidentes', color: COR.roxo, values: ordV.map(i => ev.cnt[i])}], total: ev.univ,
    selCats: new Set(ordV.map((i, k2) => S.veic.has(i) ? k2 : -1).filter(k2 => k2 >= 0)), fmtY: v => fInt(v), rotulos: v => fInt(v),
    fmtTip: (c, s, v) => `<b>${CAT.veic[ordV[c]]}</b><br>${fInt(v)} acidentes com esse tipo de veículo<br>${fPct(ev.nacc ? v / ev.nacc * 100 : 0)} dos ${fInt(ev.nacc)} acidentes do contexto<br>${fPct(ev.univ ? v / ev.univ * 100 : 0)} dos ${fInt(ev.univ)} pares acidente × tipo`,
    onCat: c => { toggle(S.veic, ordV[c]); atualizar(); }});
  barras($('#cEnv'), {cats: CAT.env, series: [{name: 'Registros', color: COR.lilas, values: ee.cnt}], total: ee.univ, selCats: S.env, fmtY: v => fInt(v), rotulos: v => fInt(v),
    fmtTip: (c, s, v) => `<b>${CAT.env[c]}</b><br>${fInt(v)} registros de pessoas<br>${fPct(ee.univ ? v / ee.univ * 100 : 0)} do total`, onCat: c => { toggle(S.env, c); atualizar(); }});
  const fxCats = CAT.faixa.map(f => f === 'Não informada' ? 'Não inf.' : f.replace(' a ', '–').replace(' ou mais', '+'));
  barras($('#cFaixa'), {cats: fxCats, series: [{name: 'Registros', color: COR.roxo, values: ef.cnt}], total: ef.univ, selCats: S.faixa, fmtY: v => fInt(v), rotulos: v => fInt(v),
    cores: CAT.faixa.map(f => f === 'Não informada' || f === '0' ? COR.cinza : COR.roxo),
    fmtTip: (c, s, v) => { const ult = CAT.faixa.length - 1, val = ef.univ - ef.cnt[0] - ef.cnt[ult], fx = c > 0 && c < ult;
      return `<b>${c === 0 ? 'Idade 0' : CAT.faixa[c] + (fx ? ' anos' : '')}</b><br>${fInt(v)} registros de pessoas<br>${fPct(ef.univ ? v / ef.univ * 100 : 0)} do total` + (fx ? `<br>${fPct(val ? v / val * 100 : 0)} das idades de 1 a 110 anos` : c === 0 ? '<br>Em geral, idade não preenchida na origem' : ''); },
    onCat: c => { toggle(S.faixa, c); atualizar(); }});
  rosca($('#cSexo'), {cats: CAT.sexo, values: es.cnt, cores: COR_SEXO, sel: S.sexo, unidade: 'registros', pizza: true, onClick: i => { toggle(S.sexo, i); atualizar(); }});
  $('#notaEnv').innerHTML = `No contexto atual há <b>${fInt(ee.univ)}</b> registros de pessoas em <b>${fInt(ee.nacc)}</b> acidentes, frente a <b>${fInt(kpis(contexto('env')).pes)}</b> pessoas informadas na base de acidentes. ` +
    `Cada registro é um perfil distinto (acidente × envolvimento × idade × sexo): pessoas com características idênticas no mesmo acidente aparecem uma única vez, por isso o número de registros fica abaixo do de pessoas. ` +
    (S.faixa.size || S.sexo.size ? 'Com faixa etária ou sexo selecionados, são contados só os registros com essas características, e não todas as pessoas dos acidentes. ' : '') +
    `O gráfico de veículos usa uma base própria e conta <b>acidentes distintos</b> por tipo de veículo. As bases de veículos e de pessoas se ligam apenas pelo acidente: escolher um tipo de veículo mostra todas as pessoas dos acidentes com esse tipo.`;

  // mapa (ignora a própria seleção de município), tabela, chips, filtros
  desenharMapa(contexto('muns'), origem);
  renderTabela(ix);
  vmdaSync(); chips(); $('#fAno').value = [...S.anos][0]; msUF.refresh(); msMun.refresh(); msBR.refresh();
  document.querySelectorAll('.segTempo button').forEach(b => b.classList.toggle('on', b.dataset.v === modoTempo));
}

/* ---------- filtro de VMDA (escala logarítmica + campos numéricos) */
let VM_MIN = 1000, VM_MAX = 1000;
const vmVal = t => { const v = Math.exp(Math.log(VM_MIN) + t / 1000 * (Math.log(VM_MAX) - Math.log(VM_MIN))); const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return t >= 1000 ? VM_MAX : t <= 0 ? VM_MIN : Math.round(v / p) * p; };
const vmPos = v => Math.max(0, Math.min(1000, Math.round(1000 * (Math.log(v) - Math.log(VM_MIN)) / (Math.log(VM_MAX) - Math.log(VM_MIN)))));
function vmdaSync() { const lo = $('#vmLo'), hi = $('#vmHi'); if (!lo) return;
  if (!S.vmda) { lo.value = 0; hi.value = 1000; } else { lo.value = vmPos(S.vmda[0]); hi.value = vmPos(S.vmda[1]); }
  const a = S.vmda ? S.vmda[0] : VM_MIN, b = S.vmda ? S.vmda[1] : VM_MAX;
  if (document.activeElement !== $('#vmMinI')) $('#vmMinI').value = a; if (document.activeElement !== $('#vmMaxI')) $('#vmMaxI').value = b;
  $('#vmTxt').textContent = fInt(a) + ' – ' + fInt(b); }
function vmdaIniciar() {
  let mx = 0, mn = Infinity; for (let i = 0; i < N; i++) { if (VMDA[i] > mx) mx = VMDA[i]; if (VMDA[i] < mn) mn = VMDA[i]; }
  VM_MIN = mn; VM_MAX = mx;
  let tm = null;
  const aplicarFaixa = (a, b) => { a = Math.max(VM_MIN, Math.min(a, VM_MAX)); b = Math.max(VM_MIN, Math.min(b, VM_MAX)); if (a > b) [a, b] = [b, a];
    S.vmda = (a <= VM_MIN && b >= VM_MAX) ? null : [a, b]; TB.pag = 1; atualizar(); };
  const slider = () => { const lo = $('#vmLo'), hi = $('#vmHi'); let a = +lo.value, b = +hi.value;
    if (a > b) { if (document.activeElement === lo) lo.value = a = b; else hi.value = b = a; }
    $('#vmTxt').textContent = fInt(vmVal(a)) + ' – ' + fInt(vmVal(b)); clearTimeout(tm);
    tm = setTimeout(() => aplicarFaixa(vmVal(a), vmVal(b)), 220); };
  $('#vmLo').oninput = slider; $('#vmHi').oninput = slider;
  const campos = () => { const a = +$('#vmMinI').value || VM_MIN, b = +$('#vmMaxI').value || VM_MAX; aplicarFaixa(a, b); };
  $('#vmMinI').onchange = campos; $('#vmMaxI').onchange = campos;
  $('#vmMinI').min = $('#vmMaxI').min = VM_MIN; $('#vmMinI').max = $('#vmMaxI').max = VM_MAX;
  vmdaSync();
}
/* ---------- expandir gráfico/mapa para a tela inteira */
let FS = null;
function telaCheiaIniciar() {
  document.querySelectorAll('#pgPainel .card').forEach(card => {
    const alvo = card.querySelector(':scope > .chart, :scope > .map'); if (!alvo) return;
    card.classList.add('tem-fs');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'bfs'; b.title = 'Expandir para a tela inteira'; b.textContent = '⛶';
    b.onclick = e => { e.stopPropagation(); FS === card ? fecharTela() : abrirTela(card, alvo, b); };
    card.appendChild(b);
    const bi = document.createElement('button'); bi.type = 'button'; bi.className = 'bimg'; bi.title = 'Salvar como imagem (PNG), com os filtros aplicados'; bi.textContent = '⤓';
    bi.onclick = e => { e.stopPropagation(); salvarImagem(card, bi); };
    card.appendChild(bi);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && FS) fecharTela(); });
}
function abrirTela(card, alvo, b) {
  if (FS) fecharTela();
  FS = card; card._alvo = alvo; card._h = alvo.style.height;
  card.classList.add('cheia'); document.body.classList.add('fs-on');
  alvo.classList.add('fs-alvo'); alvo.style.height = '0px';
  alvo.style.height = Math.max(300, Math.floor(alvo.getBoundingClientRect().height)) + 'px';
  alvo.classList.remove('fs-alvo');
  b.textContent = '✕'; b.title = 'Fechar tela inteira (Esc)';
  redesenharTela();
}
function fecharTela() {
  const card = FS; if (!card) return; FS = null;
  card.classList.remove('cheia'); document.body.classList.remove('fs-on');
  card._alvo.style.height = card._h;
  const b = card.querySelector('.bfs'); b.textContent = '⛶'; b.title = 'Expandir para a tela inteira';
  redesenharTela();
}
function redesenharTela() { tipHide(); atualizar('resize'); if (G.map) setTimeout(() => G.map.invalidateSize(), 60); }
/* ====================================================================== relatório (prévia + PDF via impressão) */
function listaFiltros() {
  const it = [['Ano', [...S.anos][0] + ([...S.anos][0] === ANO0 + Math.floor(YM_MAX / 12) ? ' (dados até ' + MESES_N[YM_MAX % 12] + ')' : '')]];
  const x = (nome, vals) => { if (vals.length) it.push([nome, vals.join(', ')]); };
  x('UF', [...S.ufs].sort()); x('Município', [...S.muns].map(munLabel)); x('BR', [...S.brs].sort((a, b) => a - b).map(brTxt));
  if (S.vmda) it.push(['VMDA (veíc./dia)', fInt(S.vmda[0]) + ' a ' + fInt(S.vmda[1])]);
  x('Mês', [...S.meses].sort((a, b) => a - b).map(m => MESES_N[m - 1])); x('Mês/ano', [...S.anomes].sort((a, b) => a - b).map(ymLongo));
  x('Tipo de pista', [...S.pista].map(i => CAT.pista[i])); x('Fase do dia', [...S.fase].map(i => CAT.fase[i])); x('Dia da semana', [...S.dia].sort().map(i => CAT.dia[i]));
  x('Severidade', [...S.sev].map(k => SEV.find(s => s[0] === k)[1]));
  for (const d of PD) x(d.nome, [...S[d.k]].sort((a, b) => a - b).map(i => d.cats()[i]));
  return it;
}
const ordenar = (vals, nomes) => vals.map((v, i) => [nomes[i], v || 0, i]).sort((a, b) => b[1] - a[1]);
const pctDe = (v, t) => fPct(t ? v / t * 100 : 0);
const lista = arr => arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + ' e ' + arr[arr.length - 1];

/* desenha os gráficos do painel num tamanho fixo e copia o SVG resultante */
function capturarGraficos(W) {
  const alvos = {cMes: 330, cBR: 300, cInd: 270, cPista: 250, cFase: 250, cDia: 250, cSev: 250, cVeic: 290, cEnv: 260, cFaixa: 270, cSexo: 250};
  const salvos = {};
  for (const id in alvos) { const n = document.getElementById(id); salvos[id] = [n.style.width, n.style.height, n.style.maxWidth]; n.style.width = W + 'px'; n.style.maxWidth = 'none'; n.style.height = alvos[id] + 'px'; }
  atualizar('resize');
  const out = {};
  for (const id in alvos) { const svg = document.getElementById(id).querySelector('svg'); out[id] = svg ? svg.outerHTML : ''; }
  for (const id in alvos) { const n = document.getElementById(id); [n.style.width, n.style.height, n.style.maxWidth] = salvos[id]; }
  atualizar('resize');
  return out;
}

/* mapa coroplético em SVG (sem mosaico de fundo, funciona offline) */
function mapaRelatorio(W, H) {
  if (!G.pronto || !G.info) return '<p class="rel-aviso">O mapa ainda não terminou de carregar; feche a prévia e tente novamente em alguns segundos.</p>';
  const bb = [1e9, 1e9, -1e9, -1e9], paths = [];
  for (const [i, r] of G.info) { const g = G.geom[i]; if (!g) continue; const b = [1e9, 1e9, -1e9, -1e9]; const d = geomPath(g, b);
    if (!S.muns.size || S.muns.has(i)) { bb[0] = Math.min(bb[0], b[0]); bb[1] = Math.min(bb[1], b[1]); bb[2] = Math.max(bb[2], b[2]); bb[3] = Math.max(bb[3], b[3]); }
    paths.push(`<path d="${d}" fill="${cor(r.tot, G.lim)}" stroke="${S.muns.has(i) ? COR.lar : '#fff'}" stroke-width="${S.muns.has(i) ? 2 : .35}" vector-effect="non-scaling-stroke"/>`); }
  if (!paths.length) return '<p class="rel-aviso">Nenhum acidente com município associado no contexto filtrado.</p>';
  const pad = 10, w = Math.max(bb[2] - bb[0], 2), h = Math.max(bb[3] - bb[1], 2), k = Math.min((W - 2 * pad) / w, (H - 2 * pad) / h, 300);
  const tx = (W - w * k) / 2 - bb[0] * k, ty = (H - h * k) / 2 - bb[1] * k;
  const ufs = Object.keys(G.ufGeom).map(uf => `<path d="${geomPath(G.ufGeom[uf])}" fill="${S.ufs.size && !S.ufs.has(uf) ? '#F1EFF2' : '#FBFAFB'}" stroke="#A8A2AD" stroke-width=".8" vector-effect="non-scaling-stroke"/>`).join('');
  const ufsLinhas = Object.keys(G.ufGeom).map(uf => `<path d="${geomPath(G.ufGeom[uf])}" fill="none" stroke="#6E6873" stroke-width=".9" vector-effect="non-scaling-stroke"/>`).join('');
  const leg = []; for (let i = 1; i < G.lim.length; i++) { const lo = G.lim[i - 1] + 1, hi = G.lim[i]; leg.push(`<span><i style="background:${ESCALA[Math.min(i - 1, 4)]}"></i>${hi === Infinity ? '&gt; ' + fInt(lo - 1) : (lo === hi ? fInt(hi) : fInt(lo) + ' – ' + fInt(hi))}</span>`); }
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="background:#F6F4F7;border:1px solid #ECEAE6;border-radius:6px"><defs><clipPath id="relclip"><rect width="${W}" height="${H}"/></clipPath></defs>` +
    `<g clip-path="url(#relclip)"><g transform="translate(${tx},${ty}) scale(${k})">${ufs}${paths.join('')}${ufsLinhas}</g></g></svg>` +
    `<div class="rel-leg"><span>Acidentes por município:</span>${leg.join('')}</div>`;
}

function textosRelatorio() {
  const k = AGG.kpis, ano = [...S.anos][0], T = {};
  const ultMes = ano === ANO0 + Math.floor(YM_MAX / 12) ? YM_MAX % 12 : 11;
  // KPIs
  T.kpis = `No contexto filtrado foram registrados <b>${fInt(k.total)}</b> acidentes, com <b>${fInt(k.pes)}</b> pessoas envolvidas. ` +
    `A soma do TAC PNCT é <b>${fSoma(k.tac)}</b> e a soma do TSAC PNCT é <b>${fSoma(k.tsac)}</b>. ` +
    `Como o TSAC pondera cada acidente pela gravidade (peso UPS), a razão TSAC/TAC de <b>${fDec(k.mtac ? k.mtsac / k.mtac : NaN, 2)}</b> indica o peso médio de severidade dos acidentes do recorte.`;
  // mapa
  const ms = [...(G.info || new Map())].sort((a, b) => b[1].tot - a[1].tot), totMap = G.totCtx || 0;
  if (ms.length) { const t5 = ms.slice(0, 5), s10 = ms.slice(0, 10).reduce((a, [, r]) => a + r.tot, 0);
    T.mapa = `Os acidentes ocorreram em <b>${fInt(ms.length)}</b> municípios. Os que mais concentram ocorrências são ${lista(t5.map(([i, r]) => `<b>${esc(MUN_NOME[i])} (${MUN_UF[i]})</b>, com ${fInt(r.tot)} (${pctDe(r.tot, totMap)})`))}. ` +
      (ms.length > 10 ? `Os 10 municípios com mais acidentes somam ${pctDe(s10, totMap)} do total mapeado. ` : '') +
      `As cores seguem classes por quantis: tons mais escuros indicam mais acidentes.` + ($('#mnote').textContent ? ' ' + esc($('#mnote').textContent) : '');
  } else T.mapa = 'Não há acidentes com município associado no contexto filtrado.';
  // mês
  const m = porMes(contexto('meses,anomes')), idx = [...Array(ultMes + 1).keys()];
  const tm = idx.reduce((a, c) => a + m.c[c], 0);
  if (tm) { const mx = idx.reduce((a, c) => m.c[c] > m.c[a] ? c : a, 0), mn = idx.reduce((a, c) => m.c[c] < m.c[a] ? c : a, 0), mm = idx.reduce((a, c) => m.mor[c] > m.mor[a] ? c : a, 0);
    const fer = idx.reduce((a, c) => a + m.fer[c], 0), mor = idx.reduce((a, c) => a + m.mor[c], 0);
    T.mes = `Entre janeiro e ${MESES_N[ultMes]} de ${ano} a média foi de <b>${fInt(tm / idx.length)}</b> acidentes por mês. O mês com mais acidentes foi <b>${MESES_N[mx]}</b> (${fInt(m.c[mx])}) e o com menos foi <b>${MESES_N[mn]}</b> (${fInt(m.c[mn])}). ` +
      `No período houve <b>${fInt(fer)}</b> feridos (leves e graves) e <b>${fInt(mor)}</b> mortos, ou ${fDec(tm ? mor / tm * 100 : 0, 2)} mortos a cada 100 acidentes. O maior número de mortos ocorreu em <b>${MESES_N[mm]}</b> (${fInt(m.mor[mm])}).`;
  } else T.mes = 'Sem acidentes no contexto filtrado.';
  // rodovias
  const crit = {acid: ['acid', 'acidentes'], mor: ['mor', 'mortos'], fer: ['fer', 'feridos']}[critBR];
  const rk = (AGG.brRank || []).slice(), totC = rk.reduce((a, r) => a + r[crit[0]], 0), top = rk.slice(0, topBR), sTop = top.reduce((a, r) => a + r[crit[0]], 0);
  T.br = top.length ? `O ranking ordena as BRs pelo número de <b>${crit[1]}</b>. A <b>${brTxt(top[0].br)}</b> lidera, com ${fInt(top[0][crit[0]])} (${pctDe(top[0][crit[0]], totC)}), seguida por ` +
    lista(top.slice(1, 3).map(r => `<b>${brTxt(r.br)}</b> (${fInt(r[crit[0]])})`)) + `. As ${top.length} rodovias do gráfico concentram <b>${pctDe(sTop, totC)}</b> do total de ${crit[1]} nas ${fInt(rk.length)} BRs com registros.` : 'Sem rodovias no contexto filtrado.';
  // indicadores
  const tac = AGG.tacMes || [], tsac = AGG.tsacMes || [], vi = idx.filter(c => tac[c] != null);
  if (vi.length) { const a = vi.reduce((p, c) => tsac[c] > tsac[p] ? c : p, vi[0]), b = vi.reduce((p, c) => tsac[c] < tsac[p] ? c : p, vi[0]), at = vi.reduce((p, c) => tac[c] > tac[p] ? c : p, vi[0]);
    T.ind = `A soma mensal do TAC PNCT foi mais alta em <b>${MESES_N[at]}</b> (${fSoma(tac[at])}). A soma do TSAC PNCT, que incorpora a gravidade, atingiu o máximo em <b>${MESES_N[a]}</b> (${fSoma(tsac[a])}) e o mínimo em <b>${MESES_N[b]}</b> (${fSoma(tsac[b])}).`;
  } else T.ind = 'Sem dados para os indicadores no contexto filtrado.';
  // categorias
  const cat = (vals, nomes, uni, n = 3) => { const t = vals.reduce((a, b) => a + b, 0); if (!t) return null; const o = ordenar(vals, nomes).filter(r => r[1]);
    return {t, o, txt: lista(o.slice(0, n).map(r => `<b>${esc(r[0])}</b> (${fInt(r[1])}; ${pctDe(r[1], t)})`))}; };
  let c = cat(AGG.pista, CAT.pista, 'acidentes'); T.pista = c ? `Por tipo de pista, a distribuição dos ${fInt(c.t)} acidentes é liderada por ${c.txt}.` : 'Sem dados.';
  c = cat(AGG.fase, CAT.fase); T.fase = c ? `Quanto à fase do dia, predominam ${c.txt}.` : 'Sem dados.';
  c = cat(AGG.dia, CAT.dia, '', 7);
  if (c) { const o = c.o; T.dia = `O dia com mais acidentes foi <b>${o[0][0]}</b> (${fInt(o[0][1])}; ${pctDe(o[0][1], c.t)}) e o com menos foi <b>${o[o.length - 1][0]}</b> (${fInt(o[o.length - 1][1])}; ${pctDe(o[o.length - 1][1], c.t)}).`; } else T.dia = 'Sem dados.';
  const sv = AGG.sev || [], ts = sv.reduce((a, b) => a + b, 0);
  T.sev = ts ? `Das ${fInt(ts)} pessoas classificadas por severidade, ${lista(SEV.map(([, n], j) => `<b>${n.toLowerCase()}</b> somam ${fInt(sv[j])} (${pctDe(sv[j], ts)})`))}.` : 'Sem dados.';
  const ev = AGG.veic; if (ev && ev.nacc) { const o = ordenar(ev.cnt, CAT.veic).filter(r => r[1]).slice(0, 3);
    T.veic = `Considerando acidentes distintos, os tipos de veículo mais presentes são ${lista(o.map(r => `<b>${esc(r[0])}</b> (em ${fInt(r[1])} acidentes; ${pctDe(r[1], ev.nacc)})`))}. Um mesmo acidente entra em mais de um tipo quando envolve veículos diferentes, por isso os percentuais não somam 100%.`; } else T.veic = 'Sem dados.';
  const ee = AGG.env; c = ee && cat(ee.cnt, CAT.env); T.env = c ? `Entre os ${fInt(ee.univ)} registros distintos de pessoas, predominam ${c.txt}.` : 'Sem dados.';
  const ef = AGG.faixa; if (ef && ef.univ) { const ni = ef.cnt[ef.cnt.length - 1], z0 = ef.cnt[0], val = ef.univ - ni - z0, o = ordenar(ef.cnt.slice(1, -1), CAT.faixa.slice(1, -1));
    T.faixa = `Entre os registros com idade de 1 a 110 anos (${fInt(val)}), a faixa mais frequente é <b>${o[0][0]} anos</b> (${fInt(o[0][1])}; ${pctDe(o[0][1], val)}), seguida por <b>${o[1][0]} anos</b> (${pctDe(o[1][1], val)}). ${fInt(z0)} registros (${pctDe(z0, ef.univ)}) têm idade 0, em geral por falta de preenchimento na origem, e ${fInt(ni)} (${pctDe(ni, ef.univ)}) têm idade inválida ou inconsistente.`; } else T.faixa = 'Sem dados.';
  const es = AGG.sexo; c = es && cat(es.cnt, CAT.sexo); T.sexo = c ? `Por sexo, os registros de pessoas se dividem em ${c.txt}.` : 'Sem dados.';
  return T;
}

function montarRelatorio() {
  tipHide();
  const W = 700, svgs = capturarGraficos(W), T = textosRelatorio(), k = AGG.kpis, ano = [...S.anos][0];
  const filtros = listaFiltros();
  const sec = (titulo, sub, corpo, texto) => `<section class="rel-sec"><h3>${titulo}</h3>${sub ? `<div class="rel-sub">${sub}</div>` : ''}<div class="rel-fig">${corpo}</div><p>${texto}</p></section>`;
  const leg = itens => `<div class="rel-leg">${itens.map(([n, c]) => `<span><i style="background:${c}"></i>${n}</span>`).join('')}</div>`;
  const crit = {acid: 'acidentes', mor: 'mortos', fer: 'feridos (leves + graves)'}[critBR];
  const agora = new Date();
  const html = `
  <div class="rel-capa">
    <div class="rel-logo">${$('.hdr img.logo') ? $('.hdr img.logo').outerHTML : ''}</div>
    <h1>Relatório de acidentes em rodovias federais</h1>
    <div class="rel-meta">Gerado em ${agora.toLocaleDateString('pt-BR')} às ${agora.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})} a partir do Painel de Análise de Acidentes em Rodovias (versão 5). Base de análise: ${esc($('.periodo .base') ? $('.periodo .base').textContent.replace('Base de análise: ', '') : '')}.</div>
  </div>
  <section class="rel-sec"><h3>Filtros aplicados</h3>
    <table class="rel-filtros">${filtros.map(([n, v]) => `<tr><th>${esc(n)}</th><td>${esc(v)}</td></tr>`).join('')}</table>
    ${filtros.length === 1 ? '<div class="rel-sub">Nenhum outro filtro ou seleção ativo: todos os acidentes do ano.</div>' : ''}
  </section>
  <section class="rel-sec"><h3>Indicadores gerais</h3>
    <div class="rel-kpis"><div><span>Total de acidentes</span><b>${fInt(k.total)}</b></div><div><span>Soma do TAC PNCT</span><b>${fSoma(k.tac)}</b></div><div><span>Soma do TSAC PNCT</span><b>${fSoma(k.tsac)}</b></div></div>
    <p>${T.kpis}</p></section>
  ${sec('Distribuição territorial dos acidentes', 'Acidentes por município (associação por cd_mun).', mapaRelatorio(W, 470), T.mapa)}
  ${sec('Acidentes por mês, com feridos e mortos', 'Ano ' + ano + '. Barras: acidentes (eixo esquerdo); linhas: feridos e mortos (eixo direito, pessoas).', leg([['Acidentes', COR.roxo], ['Feridos leves + graves', COR.lar], ['Mortos', '#1A1A1A']]) + svgs.cMes, T.mes)}
  ${sec('Rodovias mais perigosas', `Top ${topBR} BRs por nº de ${crit}. BRs não informadas (BR 0) ficam fora do ranking.`, svgs.cBR, T.br)}
  ${sec('TAC e TSAC PNCT por mês', 'Soma mensal dos indicadores dos acidentes filtrados.', leg([['Soma do TAC PNCT', COR.roxo], ['Soma do TSAC PNCT', COR.lar]]) + svgs.cInd, T.ind)}
  ${sec('Acidentes por tipo de pista', '', svgs.cPista, T.pista)}
  ${sec('Acidentes por fase do dia', '', svgs.cFase, T.fase)}
  ${sec('Acidentes por dia da semana', '', svgs.cDia, T.dia)}
  ${sec('Pessoas envolvidas por severidade', 'Contagem de pessoas da base de acidentes.', svgs.cSev, T.sev)}
  <h2 class="rel-bloco">Pessoas e veículos envolvidos</h2>
  <p class="rel-nota">${$('#notaEnv').innerHTML}</p>
  ${sec('Acidentes por tipo de veículo', 'Acidentes distintos com ao menos um veículo do tipo.', svgs.cVeic, T.veic)}
  ${sec('Envolvidos por tipo de envolvimento', 'Registros distintos de pessoas.', svgs.cEnv, T.env)}
  ${sec('Envolvidos por faixa etária', 'A coluna “0” reúne os registros com idade 0, em geral não preenchida na origem. Idades acima de 110 anos ou inconsistentes ficam em “Não informada”.', svgs.cFaixa, T.faixa)}
  ${sec('Envolvidos por sexo', 'Participação percentual dos registros distintos de pessoas.', svgs.cSexo, T.sexo)}
  <section class="rel-sec rel-met"><h3>Notas metodológicas</h3>
    <p>Cada gráfico considera todos os filtros ativos, exceto a seleção feita nele mesmo (filtragem cruzada), assim como no painel. TAC PNCT = 10<sup>6</sup> / (365 × VMDA PNCT × extensão do trecho); TSAC PNCT = TAC PNCT × peso UPS (13 com morte; 6 atropelamento com feridos; 4 com feridos; 1 sem vítimas). Os cartões e o gráfico mensal mostram a soma dos valores dos acidentes. Os registros de pessoas são perfis distintos por acidente (envolvimento × idade × sexo) e não correspondem exatamente ao número de pessoas.</p></section>`;
  return html;
}

function abrirRelatorio() {
  if (FS) fecharTela();
  let r = $('#rel');
  if (!r) { r = document.createElement('div'); r.id = 'rel';
    r.innerHTML = `<div class="rel-bar"><div><b>Prévia do relatório</b><span>Para gerar o PDF, clique em “Baixar PDF” e escolha <b>Salvar como PDF</b> como destino na janela de impressão.</span></div>
      <div><button class="btn cta" id="relPdf" type="button">Baixar PDF</button><button class="btn" id="relFechar" type="button">Fechar</button></div></div><div class="rel-pg" id="relPg"></div>`;
    document.body.appendChild(r);
    $('#relFechar').onclick = fecharRelatorio;
    $('#relPdf').onclick = () => { const t = document.title; document.title = 'Relatorio_acidentes_' + [...S.anos][0] + '_' + new Date().toISOString().slice(0, 10); window.print(); setTimeout(() => document.title = t, 1000); };
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('rel-on')) fecharRelatorio(); });
  }
  $('#relPg').innerHTML = noTemaClaro(montarRelatorio); if (TEMA !== 'claro') atualizar('resize');
  document.body.classList.add('rel-on'); r.scrollTop = 0;
}
function fecharRelatorio() { document.body.classList.remove('rel-on'); $('#relPg').innerHTML = ''; }
/* ---------- salvar mapa e gráficos como imagem PNG (com título, filtros e legenda) */
const ESC_IMG = 3;   // fator de resolução das imagens exportadas (3 × o tamanho na tela)
function carregarImg(src) { return new Promise((ok, erro) => { const im = new Image(); im.onload = () => ok(im); im.onerror = erro; im.src = src; }); }
async function svgParaImg(svg) { const t = svgTexto(svg); return {im: await carregarImg(t.src), w: t.w, h: t.h}; }
function svgTexto(svg) {
  const c = svg.cloneNode(true), r = svg.getBoundingClientRect();
  c.setAttribute('xmlns', SVGNS); c.setAttribute('width', r.width * ESC_IMG); c.setAttribute('height', r.height * ESC_IMG);
  if (!c.getAttribute('viewBox')) c.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
  c.setAttribute('font-family', getComputedStyle(document.body).fontFamily); c.setAttribute('font-size', '12');
  const txt = new XMLSerializer().serializeToString(c);
  return {src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(txt), w: r.width, h: r.height};
}
/* recompõe o mapa em alta resolução: um mapa Leaflet fora da tela, K vezes maior, com mosaicos de zoom mais alto
   e as mesmas camadas (municípios, limites estaduais, SNV) com espessuras multiplicadas por K */
async function mapaParaCanvas() {
  const K = ESC_IMG, box = $('#map'), W = box.clientWidth, H = box.clientHeight, m0 = G.map;
  const div = document.createElement('div');
  div.style.cssText = `position:fixed;left:-${W * K + 500}px;top:0;width:${W * K}px;height:${H * K}px;background:#F6F4F7`;
  document.body.appendChild(div);
  const m = L.map(div, {zoomSnap: 0, zoomControl: false, attributionControl: false, fadeAnimation: false, zoomAnimation: false, markerZoomAnimation: false, inertia: false});
  try {
    m.createPane('rotulos'); m.getPane('rotulos').style.zIndex = 450;
    m.setView(m0.getCenter(), m0.getZoom() + Math.log2(K), {animate: false});
    const rend = L.canvas({padding: 0}), cargas = [];
    const mosaico = (l, pane) => { const t = L.tileLayer(l._url, {maxZoom: 19, crossOrigin: 'anonymous', opacity: l.options.opacity, pane: pane || 'tilePane'});
      cargas.push(new Promise(ok => { t.once('load', ok); setTimeout(ok, 12000); })); t.addTo(m); };
    m0.eachLayer(l => { if (l instanceof L.TileLayer) mosaico(l, l.options.pane); });
    const larg = o => Object.assign({}, o, {weight: (o.weight || 1) * K, renderer: rend, interactive: false, dashArray: o.dashArray ? String(o.dashArray).split(/[ ,]+/).map(v => v * K).join(' ') : null});
    if (G.ufLayer && m0.hasLayer(G.ufLayer)) G.ufLayer.eachLayer(l => L.geoJSON(l.toGeoJSON(), {style: () => larg(l.options)}).addTo(m));
    if (m0.hasLayer(G.grp)) for (const i in G.lyr) { const ly = G.lyr[i]; if (!G.grp.hasLayer(ly)) continue;
      ly.eachLayer(p => L.polygon(p.getLatLngs(), larg(p.options)).addTo(m)); }
    if (G.snvLayer && m0.hasLayer(G.snvLayer)) for (const {ly} of G.snv) if (G.snvLayer.hasLayer(ly)) L.polyline(ly.getLatLngs(), larg(ly.options)).addTo(m);
    await Promise.all(cargas); await new Promise(r => setTimeout(r, 150));
    const R = div.getBoundingClientRect(), cv = document.createElement('canvas'); cv.width = W * K; cv.height = H * K;
    const g = cv.getContext('2d'); g.fillStyle = '#F6F4F7'; g.fillRect(0, 0, cv.width, cv.height);
    const pos = n => { const r = n.getBoundingClientRect(); return [r.left - R.left, r.top - R.top, r.width, r.height]; };
    const desenha = sel => { for (const n of div.querySelectorAll(sel)) { let o = 1; for (let p = n; p && p !== div; p = p.parentElement) o *= +getComputedStyle(p).opacity; g.globalAlpha = o; g.drawImage(n, ...pos(n)); } g.globalAlpha = 1; };
    desenha('.leaflet-tile-pane img.leaflet-tile-loaded'); desenha('.leaflet-overlay-pane canvas'); desenha('.leaflet-rotulos-pane img.leaflet-tile-loaded');
    // rótulos das BRs (mesmas posições geográficas da tela)
    const amostra = box.querySelector('.br-rot'), cs = amostra ? getComputedStyle(amostra) : null;
    if (G.rotulos && cs) G.rotulos.eachLayer(mk => { const p = m.latLngToContainerPoint(mk.getLatLng()), txt = mk.options.icon.options.html.replace(/<[^>]+>/g, '');
      g.font = `${cs.fontWeight} ${parseFloat(cs.fontSize) * K}px ${cs.fontFamily}`; const w = g.measureText(txt).width + 8 * K, h = (parseFloat(cs.fontSize) + 6) * K;
      g.fillStyle = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? cs.backgroundColor : 'rgba(255,255,255,.85)'; g.fillRect(p.x - w / 2, p.y - h / 2, w, h);
      g.fillStyle = cs.color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, p.x, p.y); });
    g.font = `${10 * K}px ${getComputedStyle(document.body).fontFamily}`; g.fillStyle = '#5F5A63'; g.textAlign = 'right'; g.textBaseline = 'bottom';
    const at = box.querySelector('.leaflet-control-attribution'); if (at) g.fillText(at.textContent.replace(/\s+/g, ' ').trim(), cv.width - 6 * K, cv.height - 4 * K);
    cv.toDataURL(); // dispara SecurityError se algum mosaico não permitir exportação
    return {im: cv, w: W, h: H};
  } finally { m.remove(); div.remove(); }
}
async function mapaSVGImg() {   // alternativa sem mosaico de fundo
  const W = $('#map').clientWidth, H = $('#map').clientHeight, d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:-9999px;top:0'; d.innerHTML = mapaRelatorio(W, H); document.body.appendChild(d);
  try { return await svgParaImg(d.querySelector('svg')); } finally { d.remove(); }
}
function quebrar(g, txt, larg) { const out = []; let lin = '';
  for (const p of txt.split(/\s+/)) { const t = lin ? lin + ' ' + p : p; if (g.measureText(t).width > larg && lin) { out.push(lin); lin = p; } else lin = t; }
  if (lin) out.push(lin); return out; }
async function salvarImagem(card, botao) {
  const ant = botao.textContent; botao.textContent = '…'; botao.disabled = true; tipHide();
  try {
    const fonte = getComputedStyle(document.body).fontFamily, ehMapa = !!card.querySelector(':scope > .map');
    let fig, aviso = '', leg;
    const PC = PALETAS.claro.COR;
    const lerLeg = () => [...card.querySelectorAll(':scope > .legend span, :scope > .mleg span')].map(s => { const i = s.querySelector('i'); return {cor: i ? getComputedStyle(i).backgroundColor : null, txt: s.textContent.trim(), alt: i ? i.offsetHeight : 0}; }).filter(l => l.txt);
    if (ehMapa) { if (G.map) { try { fig = await mapaParaCanvas(); } catch (e) { fig = await mapaSVGImg(); aviso = 'Mapa sem o fundo cartográfico (o serviço de mapas não permitiu a exportação das imagens de fundo).'; } } else fig = await mapaSVGImg(); leg = lerLeg(); }
    else {   // a imagem sai sempre no tema claro, adequado a documentos
      let d;
      try { d = noTemaClaro(() => { if (TEMA !== 'claro') atualizar('resize'); const svg = card.querySelector(':scope > .chart svg'); if (!svg) throw new Error('gráfico sem conteúdo'); return {t: svgTexto(svg), leg: lerLeg()}; }); }
      finally { if (TEMA !== 'claro') atualizar('resize'); }
      fig = {im: await carregarImg(d.t.src), w: d.t.w, h: d.t.h}; leg = d.leg; }
    const titulo = (card.querySelector('.sec') || {}).textContent || 'Painel', sub = ((card.querySelector('.sub') || {}).textContent || '').replace(/\s*Clique[^.]*\.|\s*Role[^.]*\./g, '').trim();
    const filtros = 'Filtros: ' + listaFiltros().map(([n, v]) => n + ': ' + v).join(' · ');
    const pad = 18, W = Math.max(fig.w, 520) + 2 * pad, cv = document.createElement('canvas'), g = cv.getContext('2d');
    const linhas = []; g.font = `13px ${fonte}`;
    const add = (txt, tam, peso, cor) => { g.font = `${peso} ${tam}px ${fonte}`; for (const l of quebrar(g, txt, W - 2 * pad)) linhas.push({l, tam, peso, cor}); };
    add(titulo, 17, 700, PC.roxo); if (sub) add(sub, 12, 400, PC.txt2); add(filtros, 11.5, 400, '#1A1A1A');
    const hTopo = pad + linhas.reduce((a, l) => a + l.tam * 1.35, 0) + 8;
    // legenda em linhas
    g.font = `11.5px ${fonte}`; const legL = []; let x = pad, yl = 0;
    for (const it of leg) { const w = (it.cor ? 16 : 0) + g.measureText(it.txt).width + 14; if (x + w > W - pad && x > pad) { x = pad; yl += 18; } legL.push({...it, x, y: yl}); x += w; }
    const hLeg = leg.length ? yl + 24 : 0, hRod = aviso ? 34 : 22;
    cv.width = W * ESC_IMG; cv.height = (hTopo + hLeg + fig.h + hRod) * ESC_IMG; g.scale(ESC_IMG, ESC_IMG);
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, cv.height); g.fillStyle = PC.roxo; g.fillRect(0, 0, W, 4);
    let y = pad; g.textBaseline = 'top'; g.textAlign = 'left';
    for (const l of linhas) { g.font = `${l.peso} ${l.tam}px ${fonte}`; g.fillStyle = l.cor; g.fillText(l.l, pad, y); y += l.tam * 1.35; }
    y = hTopo; g.font = `11.5px ${fonte}`; g.textBaseline = 'middle';
    for (const it of legL) { let xx = it.x; if (it.cor) { g.fillStyle = it.cor; const a = it.alt && it.alt < 6 ? 3 : 11; g.fillRect(xx, y + it.y + 7 - a / 2, 11, a); xx += 16; } g.fillStyle = PC.txt2; g.fillText(it.txt, xx, y + it.y + 7); }
    const x0 = (W - fig.w) / 2, y0 = hTopo + hLeg; g.drawImage(fig.im, x0, y0, fig.w, fig.h);
    g.font = `10px ${fonte}`; g.fillStyle = PC.txt2; g.textBaseline = 'bottom';
    const agora = new Date();
    g.fillText('Painel de Análise de Acidentes em Rodovias – v5 · gerado em ' + agora.toLocaleDateString('pt-BR') + ' ' + agora.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'}), pad, y0 + fig.h + 18);
    if (aviso) g.fillText(aviso, pad, y0 + fig.h + 31);
    const nome = String(titulo).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 50) || 'grafico';
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    baixar(blob, `${ehMapa ? 'mapa' : nome}_${[...S.anos][0]}.png`);
  } catch (e) { console.error(e); alert('Não foi possível gerar a imagem: ' + e.message); }
  finally { botao.textContent = ant; botao.disabled = false; }
}
/* ---------- indicativo de conteúdo abaixo */
function indicadorRolagem() {
  const st = $('#stick'); if (st) st.classList.toggle('fixo', st.getBoundingClientRect().top <= 0 && window.scrollY > 0);
  const e = $('#maisAbaixo'); if (!e) return;
  const resta = document.documentElement.scrollHeight - (window.scrollY + window.innerHeight);
  e.classList.toggle('on', resta > 120);
}
let painelIniciado = false;
function irPara(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === id));
  document.querySelectorAll('.nav button').forEach(b => b.classList.toggle('on', b.dataset.goto === id));
  window.scrollTo({top: 0}); setTimeout(indicadorRolagem, 300);
  if (id === 'pgPainel') {
    if (!painelIniciado) { painelIniciado = true; atualizar(); carregarMapa(); }
    else { atualizar('resize'); if (G.map) G.map.invalidateSize(); }
  }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-goto]'); if (b) irPara(b.dataset.goto); });
async function iniciar() {
  try {
    if (typeof DecompressionStream === 'undefined') throw new Error('Navegador sem suporte a DecompressionStream. Use Chrome, Edge, Firefox ou Safari atualizados.');
    await carregarDados();
  } catch (e) { $('#loadmsg').textContent = 'Erro ao carregar os dados: ' + e.message; console.error(e); return; }
  S = estadoPadrao();
  const opt = (dim, todos) => () => todos().filter(v => opcoes(dim).has(v));
  $('#fAno').innerHTML = ANOS.slice().reverse().map(a => `<option value="${a}">${a}${a === 2026 ? ' (até out)' : ''}</option>`).join('');
  $('#fAno').onchange = e => { S.anos = new Set([+e.target.value]); TB.pag = 1; atualizar(); };
  msUF = multiSelect($('#msUF'), {placeholder: () => 'Todas', getOptions: opt('ufs', () => CAT.uf), getSel: () => S.ufs, label: v => v, onChange: () => atualizar()});
  msMun = multiSelect($('#msMun'), {placeholder: () => S.ufs.size ? 'Todos da(s) UF(s)' : 'Todos',
    getOptions: opt('muns', () => MUN_NOME.map((_, i) => i).concat([SEM_MUN]).sort((a, b) => a === SEM_MUN ? 1 : b === SEM_MUN ? -1 : MUN_NOME[a].localeCompare(MUN_NOME[b], 'pt-BR') || MUN_UF[a].localeCompare(MUN_UF[b]))),
    getSel: () => S.muns, label: munLabel, onChange: () => atualizar()});
  msBR = multiSelect($('#msBR'), {placeholder: () => 'Todas', getOptions: opt('brs', () => META.brs), getSel: () => S.brs, label: brTxt, onChange: () => atualizar()});
  $('#bLimpar').onclick = () => { S = estadoPadrao(); TB.pag = 1; TB.ord = null; atualizar(); };
  $('#bLimparG').onclick = () => { for (const d of DIMS_GRAF) S[d].clear(); S.muns.clear(); atualizar(); if (G.pronto) enquadrar(true); };
  $('#segPista').querySelectorAll('button').forEach(b => b.onclick = () => { ordemPista = b.dataset.v; $('#segPista').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); atualizar(); });
  const seg = (id, f) => $(id).querySelectorAll('button').forEach(b => b.onclick = () => { f(b.dataset.v); $(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); atualizar(); });
  seg('#segCrit', v => critBR = v); seg('#segTop', v => topBR = +v);
  $('#tBusca').oninput = e => { TB.q = e.target.value.trim(); TB.pag = 1; renderTabela(contexto()); };
  $('#tTam').onchange = e => { TB.tam = +e.target.value; TB.pag = 1; renderTabela(contexto()); };
  $('#pPrev').onclick = () => { TB.pag--; renderTabela(contexto()); }; $('#pNext').onclick = () => { TB.pag++; renderTabela(contexto()); };
  $('#tbl thead').onclick = e => { const th = e.target.closest('th'); if (!th) return; const c = th.dataset.c; if (TB.ord === c) TB.dir *= -1; else { TB.ord = c; TB.dir = COLS.find(x => x[0] === c)[3] === 's' ? 1 : -1; } renderTabela(contexto()); };
  $('#tbl tbody').onclick = e => { const tr = e.target.closest('tr[data-i]'); if (!tr) return; toggle(S.muns, D.mun[+tr.dataset.i]); atualizar(); };
  $('#bRel').onclick = abrirRelatorio; $('#bCsv').onclick = exportarCSV; $('#bXlsx').onclick = exportarXLSX;
  document.querySelectorAll('.info').forEach(n => { n.onmousemove = e => tipShow(esc(n.dataset.tip), e); n.onmouseleave = tipHide; });
  let rt; new ResizeObserver(() => { if (!painelIniciado || !$('#pgPainel').classList.contains('on')) return; clearTimeout(rt); rt = setTimeout(() => atualizar('resize'), 150); }).observe(document.querySelector('.wrap'));
  $('#segTema').querySelectorAll('button').forEach(b => b.onclick = () => aplicarTema(b.dataset.v)); aplicarTema(TEMA, false);
  telaCheiaIniciar();
  vmdaIniciar();
  irPara('pgIntro');
  window.addEventListener('scroll', indicadorRolagem, {passive: true}); window.addEventListener('resize', indicadorRolagem);
  $('#maisAbaixo').onclick = () => window.scrollBy({top: window.innerHeight * 0.8, behavior: 'smooth'});
  $('#loading').style.display = 'none';
}
/* interface de inspeção usada nos testes de consistência */
window.PAINEL = {abrirRelatorio, textosRelatorio, get S() { return S; }, set S(v) { S = v; }, estadoPadrao, atualizar, contexto, AGG, kpis, get N() { return N; }, get NREC() { return NREC; }};
iniciar();
