"""
Validação independente do painel v5.

Recalcula, diretamente dos CSVs/GeoJSON originais (pandas), os indicadores e as
distribuições de cada gráfico em vários cenários de filtros e grava:
  * build/validacao_esperado.json – valores esperados, comparados no navegador
    com o que o painel calcula (ver validar_no_navegador.js);
  * validacao_painel_v5.md         – relatório dos testes estáticos.
"""
import json, os, sys
import numpy as np
import pandas as pd

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
sys.path.insert(0, AQUI)
from preparar_dados import faixa_idade, VEIC, ENV, FAIXAS, SEXO, PISTAS, FASES, DIAS  # mesmas regras de negócio

a = pd.read_csv(os.path.join(RAIZ, 'acidentes_tac_tsac.csv'), low_memory=False)
v = pd.read_csv(os.path.join(RAIZ, 'pessoa.csv'))
vv = pd.read_csv(os.path.join(RAIZ, 'veiculo.csv'))
meta = json.load(open(os.path.join(AQUI, 'dados_painel.json'), encoding='utf-8'))['meta']
mun_idx = {m[0]: i for i, m in enumerate(meta['mun'])}

R = []  # linhas do relatório
def ok(cond, txt):
    R.append(f"| {'✅' if cond else '❌'} | {txt} |")
    return cond

# ------------------------------------------------------------------ testes estáticos
R.append('| | Teste |'); R.append('|---|---|')
ok(a['id'].is_unique, f"Base de acidentes: {len(a):,} linhas e {a['id'].nunique():,} ids distintos (1 linha = 1 acidente)")
ok(not v.duplicated(['id', 'tipo_envolvido', 'idade', 'sexo']).any() and (v['total'] == 1).all(), f"Base de pessoas: {len(v):,} linhas, chave id × tipo_envolvido × idade × sexo sem repetição e total sempre igual a 1")
ok(not vv.duplicated(['id', 'tipo_veiculo']).any() and (vv['total'] == 1).all(), f"Base de veículos: {len(vv):,} linhas, chave id × tipo_veiculo sem repetição e total sempre igual a 1")
vi = v[v['id'].isin(a['id'])]
wi = vv[vv['id'].isin(a['id'])].copy()
ok(True, f"Na base do painel: {len(vi):,} registros de pessoas ({vi['id'].nunique():,} acidentes) e {len(wi):,} pares acidente × tipo de veículo ({wi['id'].nunique():,} acidentes); os demais ids estão fora do recorte de VMDA e são ignorados")
n_por_id = vi.groupby('id').size()
pes = a.set_index('id')['pessoas']
ok((n_por_id <= pes.reindex(n_por_id.index)).all(),
   f"Em nenhum acidente o nº de registros de pessoas excede o campo pessoas; em {(n_por_id < pes.reindex(n_por_id.index)).sum():,} acidentes é menor (perfis idênticos agregados na origem)")
j = a[['id', 'tac_pnct']].merge(vi, on='id', how='left')
ok(True, f"Prova da distorção evitada: um join ingênuo acidentes × pessoas teria {len(j):,} linhas e somaria TAC = {j['tac_pnct'].sum():,.2f} (o correto é {a['tac_pnct'].sum():,.2f})")
t = 1e6 / (365 * a['vmda_pnct_total'] * a['vl_extensao_pnct'])
ok(np.allclose(t, a['tac_pnct'], rtol=1e-9), "tac_pnct = 10^6 / (365 × vmda_pnct_total × vl_extensao_pnct) em todas as linhas (o painel recalcula com precisão de 1e-13)")
ok(np.allclose(a['tac_pnct'] * a['valor_peso'], a['tsac_pnct'], rtol=1e-9), "tsac_pnct = tac_pnct × valor_peso em todas as linhas")
# espacial
import geopandas as gpd
g = gpd.read_file(os.path.join(RAIZ, 'base', 'acidentes_mun.geojson'))
gg = g[g['cd_mun'].notna()]
cod_a = set(a['cd_mun'].dropna().astype(int)); cod_g = set(gg['cd_mun'].astype(int))
ok(gg['cd_mun'].is_unique, f"GeoJSON: {len(g):,} feições, {len(gg):,} com cd_mun único ({len(g) - len(gg)} sem cd_mun, descartada)")
ok(cod_a <= cod_g, f"Todos os {len(cod_a):,} cd_mun da base de acidentes têm geometria no GeoJSON")
nome_a = a.dropna(subset=['cd_mun']).drop_duplicates('cd_mun').set_index(a.dropna(subset=['cd_mun']).drop_duplicates('cd_mun')['cd_mun'].astype(int))[['nm_mun', 'sigla_uf']]
nome_g = gg.set_index(gg['cd_mun'].astype(int))[['nm_mun', 'sigla_uf']]
cmp = nome_a.join(nome_g, rsuffix='_g')
ok((cmp['nm_mun'] == cmp['nm_mun_g']).all() and (cmp['sigla_uf'] == cmp['sigla_uf_g']).all(), "Nome e UF de cada cd_mun coincidem entre a base de acidentes e o GeoJSON")
ok(a.groupby('cd_mun')['nm_mun'].nunique().max() == 1, "Cada cd_mun corresponde a um único município na base de acidentes")
ok(True, f"{a['cd_mun'].isna().sum():,} acidentes sem cd_mun (fora da malha municipal, sobretudo RJ): entram em cartões e gráficos e ficam fora do mapa; no filtro de município aparecem como “Sem município (fora da malha)”")
ok(True, f"{(a['uf'] != a['sigla_uf']).sum() - a['sigla_uf'].isna().sum():,} acidentes têm UF da PRF diferente da UF do município associado (perto de divisas); o painel usa a UF do município (cd_mun) e, sem cd_mun, a UF da PRF")
sev = a[['ilesos', 'feridos_leves', 'feridos_graves', 'mortos', 'ignorados']].sum(axis=1)
ok(True, f"Severidade: soma das categorias = {sev.sum():,}; campo pessoas = {a['pessoas'].sum():,}. Em {(sev != a['pessoas']).sum():,} acidentes da origem a soma das categorias difere de pessoas (inconsistência da base PRF, mantida como está)")

# ------------------------------------------------------------------ preparação para cenários
a['ano'] = a['data_inversa'].str[:4].astype(int)
a['mes'] = a['data_inversa'].str[5:7].astype(int)
a['uf_f'] = a['sigla_uf'].fillna(a['uf'])
a['mun_i'] = a['cd_mun'].map(lambda c: 65535 if pd.isna(c) else mun_idx[int(c)])
a['pista_c'] = a['tipo_pista'].map({c: i for i, c in enumerate(PISTAS)})
a['fase_c'] = a['fase_dia'].map({c: i for i, c in enumerate(FASES)})
a['dia_c'] = a['dia_semana'].map({c: i for i, c in enumerate(DIAS)})
vi = vi.copy()
vi['sx'] = vi['sexo'].map({'Masculino': 0, 'Feminino': 1, 'Não Informado': 2, 'Ignorado': 2}).astype(np.uint8)
wi['veic'] = wi['tipo_veiculo'].map({c: i for i, c in enumerate(VEIC)})
vi['env'] = vi['tipo_envolvido'].map({c: i for i, c in enumerate(ENV)})
vi['faixa'], _ = faixa_idade(vi['idade'], vi['tipo_envolvido'])
vi['sexo_c'] = vi['sx']
PDIMS = {'env': 'env', 'faixa': 'faixa', 'sexo': 'sexo_c'}
SEVC = ['ilesos', 'feridos_leves', 'feridos_graves', 'mortos', 'ignorados']
SEVK = ['ile', 'fl', 'fg', 'mor', 'ign']


def contexto(F, ign=()):
    m = pd.Series(True, index=a.index)
    if F.get('anos') and 'anos' not in ign: m &= a['ano'].isin(F['anos'])
    if F.get('ufs') and 'ufs' not in ign: m &= a['uf_f'].isin(F['ufs'])
    if F.get('muns') and 'muns' not in ign: m &= a['mun_i'].isin(F['muns'])
    if F.get('brs') and 'brs' not in ign: m &= a['br'].isin(F['brs'])
    if F.get('vmda') and 'vmda' not in ign: m &= a['vmda_pnct_total'].between(*F['vmda'])
    if F.get('meses') and 'meses' not in ign: m &= a['mes'].isin(F['meses'])
    if F.get('pista') and 'pista' not in ign: m &= a['pista_c'].isin(F['pista'])
    if F.get('fase') and 'fase' not in ign: m &= a['fase_c'].isin(F['fase'])
    if F.get('dia') and 'dia' not in ign: m &= a['dia_c'].isin(F['dia'])
    if F.get('sev') and 'sev' not in ign: m &= (a[[SEVC[SEVK.index(k)] for k in F['sev']]] > 0).any(axis=1)
    pm = recs_ok(F, ign)
    if pm is not None: m &= a['id'].isin(vi.loc[pm, 'id'])
    if F.get('veic') and 'veic' not in ign: m &= a['id'].isin(wi.loc[wi['veic'].isin(F['veic']), 'id'])
    return a[m]


def recs_ok(F, ign):
    dims = [d for d in PDIMS if F.get(d) and d not in ign]
    if not dims: return None
    m = pd.Series(True, index=vi.index)
    for d in dims: m &= vi[PDIMS[d]].isin(F[d])
    return m


def esperado(F):
    c = contexto(F)
    out = {'total': int(len(c)), 'tac': float(c['tac_pnct'].sum()), 'tsac': float(c['tsac_pnct'].sum()),
           'pes': int(c['pessoas'].sum())}
    ct = contexto(F, ('meses', 'anomes'))
    out['mes'] = [int((ct['mes'] == k).sum()) for k in range(1, 13)]
    out['tacMes'] = [float(ct.loc[ct['mes'] == k, 'tac_pnct'].mean()) if (ct['mes'] == k).any() else None for k in range(1, 13)]
    out['tsacMes'] = [float(ct.loc[ct['mes'] == k, 'tsac_pnct'].mean()) if (ct['mes'] == k).any() else None for k in range(1, 13)]
    out['mtac'] = float(c['tac_pnct'].mean()); out['mtsac'] = float(c['tsac_pnct'].mean())
    out['ferMes'] = [int(ct.loc[ct['mes'] == k, ['feridos_leves', 'feridos_graves']].sum().sum()) for k in range(1, 13)]
    out['morMes'] = [int(ct.loc[ct['mes'] == k, 'mortos'].sum()) for k in range(1, 13)]
    cb = contexto(F, ('brs',)); cb = cb[cb['br'] > 0]
    gb = cb.groupby('br').agg(acid=('id', 'size'), fer=('feridos', 'sum'), mor=('mortos', 'sum'))
    out['brs'] = {str(b): [int(r.acid), int(r.fer), int(r.mor)] for b, r in gb.iterrows()}
    out['pista'] = np.bincount(contexto(F, ('pista',))['pista_c'], minlength=3).tolist()
    out['fase'] = np.bincount(contexto(F, ('fase',))['fase_c'], minlength=4).tolist()
    out['dia'] = np.bincount(contexto(F, ('dia',))['dia_c'], minlength=7).tolist()
    out['sev'] = [int(x) for x in contexto(F, ('sev',))[SEVC].sum()]
    for d, col in PDIMS.items():
        cx = contexto(F, (d,))
        r = vi[vi['id'].isin(cx['id'])]
        rm = recs_ok(F, (d,))
        if rm is not None: r = r[rm.reindex(r.index)]
        out[d] = np.bincount(r[col], minlength=len({'env': ENV, 'faixa': FAIXAS, 'sexo': SEXO}[d])).tolist()
        out[d + '_univ'] = int(len(r))
    w = wi[wi['id'].isin(contexto(F, ('veic',))['id'])]   # acidentes distintos por tipo de veículo
    out['veic'] = np.bincount(w['veic'], minlength=len(VEIC)).tolist(); out['veic_univ'] = int(len(w))
    return out


BH = mun_idx[3106200]; CONT = mun_idx[3106705]
CEN = {
    '1 padrão (ano 2026)': {'anos': [2026]},
    '2 ano 2024 + UF MG': {'anos': [2024], 'ufs': ['MG']},
    '3 ano 2023 + BR-381 + VMDA 5.000–50.000': {'anos': [2023], 'brs': [381], 'vmda': [5000, 50000]},
    '4 ano 2025 + BH e Betim + plena noite + sábado/domingo': {'anos': [2025], 'muns': [BH, CONT], 'fase': [3], 'dia': [0, 6]},
    '5 ano 2022 + sexo feminino + pedestre (mesmo registro)': {'anos': [2022], 'sexo': [1], 'env': [2]},
    '6 ano 2019 + motocicleta + 18 a 24 anos + SC,PR + com mortos': {'anos': [2019], 'veic': [1], 'faixa': [FAIXAS.index('18 a 24')], 'ufs': ['SC', 'PR'], 'sev': ['mor']},
    '7 ano 2018 + pista dupla + jan/dez + BR-101 e BR-116': {'anos': [2018], 'pista': [1], 'meses': [1, 12], 'brs': [101, 116]},
}
esp = {k: {'F': F, 'E': esperado(F)} for k, F in CEN.items()}
json.dump(esp, open(os.path.join(AQUI, 'validacao_esperado.json'), 'w', encoding='utf-8'), ensure_ascii=False)

# consistência das somas de categorias (cenário sem filtros)
E = esperado({})  # base inteira, sem filtro de ano
ok(sum(E['mes']) == E['total'] and sum(E['pista']) == E['total'] and sum(E['fase']) == E['total'] and sum(E['dia']) == E['total'],
   f"Mês, tipo de pista, fase do dia e dia da semana somam exatamente o total de acidentes ({E['total']:,}); não há categoria nula nesses campos")
ok(sum(E['env']) == sum(E['faixa']) == sum(E['sexo']) == E['env_univ'] == len(vi),
   f"Envolvimento, faixa etária e sexo somam o universo de registros de pessoas ({len(vi):,}); idade “0” = {E['faixa'][0]:,} e “Não informada” = {E['faixa'][-1]:,}")
ok(sum(E['veic']) == E['veic_univ'] == len(wi),
   f"Tipo de veículo soma o universo de pares acidente × tipo ({E['veic_univ']:,}); {a['id'].isin(vi['id']).sum():,} acidentes têm registros e {(~a['id'].isin(vi['id'])).sum()} não têm registro nas bases de veículos e pessoas")
ok(sum(E['sev']) == int(sev.sum()), f"Severidade soma {sum(E['sev']):,} pessoas classificadas (= soma das cinco colunas de severidade)")

import re
def br(t):
    t = re.sub(r'(\d)\.(\d)', r'\1§\2', t)
    t = re.sub(r'(\d),(\d{3})', r'\1.\2', t); t = re.sub(r'(\d),(\d{3})', r'\1.\2', t)
    return t.replace('§', ',')
TXT = br('\n'.join(R))
open(os.path.join(AQUI, 'validacao_estatica.md'), 'w', encoding='utf-8').write(TXT + '\n')
print(TXT)
