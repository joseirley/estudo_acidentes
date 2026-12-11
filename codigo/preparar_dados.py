"""
Painel v5 – preparação dos dados.

Lê as quatro bases do painel v5, trata a granularidade de cada uma e gera
`build/dados_painel.json` (metadados + blobs binários gzip/base64) que o
script `montar_painel.py` embute no HTML final.

Unidades de análise:
  * acidentes_tac_tsac.csv  -> 1 linha = 1 acidente (id único)
  * veiculo.csv             -> 1 linha = 1 par acidente × tipo de veículo (id × tipo_veiculo)
  * pessoa.csv              -> 1 linha = 1 perfil de pessoa no acidente
                               (id × tipo_envolvido × idade × sexo); pessoas com perfil
                               idêntico no mesmo acidente aparecem uma só vez (total = 1)
  * acidentes_mun.geojson   -> 1 feição = 1 município (cd_mun)
"""
import base64, gzip, json, os, sys
import numpy as np
import pandas as pd

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
F_ACID = os.path.join(RAIZ, 'acidentes_tac_tsac.csv')
F_VEIC = os.path.join(RAIZ, 'veiculo.csv')
F_PES = os.path.join(RAIZ, 'pessoa.csv')
F_GEO = os.path.join(RAIZ, 'base', 'acidentes_mun.geojson')
SAIDA = os.path.join(AQUI, 'dados_painel.json')
TOL_SIMPLIFICA = 0.004   # graus (~400 m) para simplificar a malha municipal

ANO0 = 2018
DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado']
DIAS_ROT = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado']
FASES = ['Amanhecer', 'Pleno dia', 'Anoitecer', 'Plena Noite']
FASES_ROT = ['Amanhecer', 'Pleno dia', 'Anoitecer', 'Plena noite']
PISTAS = ['Simples', 'Dupla', 'Múltipla']
VEIC = ['Automóvel', 'Motocicleta', 'Caminhão', 'Caminhão-trator', 'Ônibus', 'Bicicleta', 'Outros']
ENV = ['Condutor', 'Passageiro', 'Pedestre', 'Cavaleiro', 'Testemunha']
FAIXAS = ['0 a 11', '12 a 17', '18 a 24', '25 a 34', '35 a 44', '45 a 54', '55 a 64', '65 a 74', '75 ou mais', 'Não informada']
FX_LIM = [0, 12, 18, 25, 35, 45, 55, 65, 75, 200]
SEXO = ['Masculino', 'Feminino', 'Não informado']
IDADE_MAX = 110


def b64gz(buf: bytes) -> str:
    return base64.b64encode(gzip.compress(buf, 9, mtime=0)).decode('ascii')


def faixa_idade(idade: pd.Series, env: pd.Series, sexo_cod: pd.Series) -> np.ndarray:
    """Faixa etária com tratamento de idades ausentes/inválidas.

    * idade > 110                      -> não informada (inválida)
    * idade 0 de condutor, testemunha,
      cavaleiro ou com sexo não inform. -> não informada (0 é o código de ausência)
    * idade 0 de passageiro/pedestre
      com sexo informado               -> válida (< 1 ano)
    * condutor com menos de 10 anos    -> não informada (inconsistente)
    """
    i = idade.to_numpy()
    e = env.to_numpy()
    invalida = (i > IDADE_MAX) | (i < 0)
    zero_aus = (i == 0) & (~np.isin(e, ['Passageiro', 'Pedestre']) | (sexo_cod.to_numpy() == 2))
    cond_inc = (e == 'Condutor') & (i > 0) & (i < 10)
    fx = np.searchsorted(FX_LIM, i, side='right') - 1
    fx = np.clip(fx, 0, 8)
    fx[invalida | zero_aus | cond_inc] = 9
    return fx.astype(np.uint8), {
        'idade_maior_110': int(invalida.sum()),
        'idade_zero_ausente': int(zero_aus.sum()),
        'condutor_menor_10': int(cond_inc.sum()),
    }


def main():
    print('lendo acidentes…')
    a = pd.read_csv(F_ACID, low_memory=False, usecols=[
        'id', 'data_inversa', 'dia_semana', 'uf', 'br', 'km', 'fase_dia', 'tipo_pista', 'pessoas', 'mortos',
        'feridos_leves', 'feridos_graves', 'ilesos', 'ignorados', 'vmda_pnct_total', 'vl_extensao_pnct',
        'valor_peso', 'peso', 'tac_pnct', 'tsac_pnct', 'cd_mun', 'nm_mun', 'sigla_uf'])
    rel = {'acidentes_linhas': int(len(a)), 'acidentes_ids_unicos': int(a['id'].nunique())}
    if rel['acidentes_linhas'] != rel['acidentes_ids_unicos']:
        print('ATENÇÃO: ids duplicados na base de acidentes; mantendo a primeira ocorrência')
        a = a.drop_duplicates('id')
    a['data'] = pd.to_datetime(a['data_inversa'])
    a = a.sort_values(['data', 'id'], kind='mergesort').reset_index(drop=True)

    # UF/município: associação espacial (cd_mun) tem prioridade; sem cd_mun usa a UF da PRF
    a['uf_f'] = a['sigla_uf'].fillna(a['uf'])
    sem_mun = a['cd_mun'].isna()
    rel['acidentes_sem_cd_mun'] = int(sem_mun.sum())

    print('lendo malha municipal…')
    import geopandas as gpd
    from shapely.geometry import mapping
    g = gpd.read_file(F_GEO)
    rel['geo_feicoes'] = int(len(g))
    rel['geo_feicoes_sem_cd_mun'] = int(g['cd_mun'].isna().sum())
    g = g[g['cd_mun'].notna()].copy()
    g['cd_mun'] = g['cd_mun'].astype('int64')
    rel['geo_cd_mun_unicos'] = int(g['cd_mun'].nunique())
    cods_acid = set(a.loc[~sem_mun, 'cd_mun'].astype('int64'))
    cods_geo = set(g['cd_mun'])
    rel['cd_mun_acidentes_unicos'] = len(cods_acid)
    rel['cd_mun_sem_geometria'] = sorted(int(c) for c in cods_acid - cods_geo)
    rel['cd_mun_geo_sem_acidente'] = sorted(int(c) for c in cods_geo - cods_acid)

    # dicionário de municípios (ordenado por UF e nome)
    mun = (a.loc[~sem_mun, ['cd_mun', 'nm_mun', 'sigla_uf']].drop_duplicates('cd_mun')
           .assign(cd_mun=lambda d: d['cd_mun'].astype('int64')).sort_values(['sigla_uf', 'nm_mun']).reset_index(drop=True))
    mun_idx = {c: i for i, c in enumerate(mun['cd_mun'])}
    NOMUN = 65535
    a['mun_i'] = a['cd_mun'].map(lambda c: NOMUN if pd.isna(c) else mun_idx[int(c)]).astype('uint16')

    ufs = sorted(a['uf_f'].dropna().unique().tolist())
    brs = sorted(int(b) for b in a['br'].unique())

    def cod(serie, cats):
        m = {c: i for i, c in enumerate(cats)}
        out = serie.map(m)
        if out.isna().any():
            raise SystemExit(f'categoria inesperada em {serie.name}: {serie[out.isna()].unique()[:10]}')
        return out.astype('uint8').to_numpy()

    N = len(a)
    col = {}
    ids = a['id'].to_numpy(np.int64)
    col['idd'] = np.diff(ids, prepend=0).astype(np.int32)   # id em delta (ordem cronológica)
    # trechos PNCT (VMDA + extensão): TAC = 10^6 / (365 × VMDA × extensão); TSAC = TAC × peso UPS
    a['ext_m'] = np.round(a['vl_extensao_pnct'] * 1000).astype(np.int64)
    seg = a[['vmda_pnct_total', 'ext_m']].drop_duplicates().sort_values(['vmda_pnct_total', 'ext_m']).reset_index(drop=True)
    if len(seg) > 65535:
        raise SystemExit('trechos demais para u16')
    seg_idx = {(v_, e_): i for i, (v_, e_) in enumerate(seg.itertuples(index=False))}
    col['seg'] = np.array([seg_idx[(v_, e_)] for v_, e_ in zip(a['vmda_pnct_total'], a['ext_m'])], dtype=np.uint16)
    tac_rec = 1e6 / (365 * seg['vmda_pnct_total'].to_numpy()[col['seg']] * seg['ext_m'].to_numpy()[col['seg']] / 1000)
    rel['tac_recalculado_erro_rel_max'] = float(np.max(np.abs(tac_rec - a['tac_pnct']) / a['tac_pnct']))
    rel['tsac_recalculado_erro_rel_max'] = float(np.max(np.abs(tac_rec * a['valor_peso'] - a['tsac_pnct']) / a['tsac_pnct']))
    rel['trechos_pnct'] = int(len(seg))
    col['km'] = np.round(a['km'].fillna(0).to_numpy() * 10).astype(np.uint16)
    col['mun'] = a['mun_i'].to_numpy(np.uint16)
    col['br'] = a['br'].to_numpy(np.uint16)
    col['ano'] = (a['data'].dt.year - ANO0).to_numpy(np.uint8)
    col['mes'] = a['data'].dt.month.to_numpy(np.uint8)
    col['dd'] = a['data'].dt.day.to_numpy(np.uint8)
    col['dia'] = cod(a['dia_semana'], DIAS)
    # confere dia da semana x data
    dow_data = ((a['data'].dt.dayofweek + 1) % 7).to_numpy()
    rel['dia_semana_divergente_da_data'] = int((dow_data != col['dia']).sum())
    col['fase'] = cod(a['fase_dia'], FASES)
    col['pista'] = cod(a['tipo_pista'], PISTAS)
    col['uf'] = cod(a['uf_f'], ufs)
    col['peso'] = a['valor_peso'].to_numpy(np.uint8)
    for k, c in [('pes', 'pessoas'), ('ile', 'ilesos'), ('fl', 'feridos_leves'), ('fg', 'feridos_graves'), ('mor', 'mortos'), ('ign', 'ignorados')]:
        if a[c].max() > 255:
            raise SystemExit(f'{c} > 255')
        col[k] = a[c].to_numpy(np.uint8)

    # ---------------------------------------------------------------- envolvidos
    pos = pd.Series(np.arange(N, dtype=np.int64), index=a['id'].to_numpy())

    def ler_base(arq, nome, chave):
        """Lê uma base de envolvidos, confere a unidade (chave única, total = 1) e liga ao acidente pelo id."""
        d = pd.read_csv(arq)
        rel[nome + '_linhas'] = int(len(d))
        if d.duplicated(chave).any() or (d['total'] != 1).any():
            raise SystemExit(f'{nome}: chave repetida ou total diferente de 1; rever a unidade de contagem do painel')
        d['ai'] = d['id'].map(pos)
        rel[nome + '_linhas_fora_da_base_acidentes'] = int(d['ai'].isna().sum())
        d = d[d['ai'].notna()].copy()
        d['ai'] = d['ai'].astype(np.int64)
        rel[nome + '_linhas_na_base'] = int(len(d))
        rel['acidentes_sem_' + nome] = int(N - d['ai'].nunique())
        return d

    print('lendo veículos…')
    ve = ler_base(F_VEIC, 'veiculo', ['id', 'tipo_veiculo'])
    # tipos de veículo presentes em cada acidente: máscara de 7 bits (chave única => soma = OU)
    col['vm'] = np.bincount(ve['ai'].to_numpy(), weights=2.0 ** cod(ve['tipo_veiculo'], VEIC), minlength=N).astype(np.uint8)

    print('lendo pessoas…')
    v = ler_base(F_PES, 'pessoa', ['id', 'tipo_envolvido', 'idade', 'sexo'])
    v['sx'] = v['sexo'].map({'Masculino': 0, 'Feminino': 1, 'Não Informado': 2, 'Ignorado': 2})
    if v['sx'].isna().any():
        raise SystemExit('sexo inesperado: ' + str(v.loc[v['sx'].isna(), 'sexo'].unique()))
    v['sx'] = v['sx'].astype(np.uint8)
    v['en'] = cod(v['tipo_envolvido'], ENV)
    v['fx'], rel['idade_tratamento'] = faixa_idade(v['idade'], v['tipo_envolvido'], v['sx'])
    v = v.sort_values(['ai', 'en', 'fx', 'sx'], kind='mergesort')
    nvp = np.bincount(v['ai'].to_numpy(), minlength=N)
    rel['pessoa_linhas_maior_que_pessoas'] = int((nvp > col['pes']).sum())
    rel['pessoa_linhas_menor_que_pessoas'] = int(((nvp < col['pes']) & (nvp > 0)).sum())
    if nvp.max() > 65535:
        raise SystemExit('nvp grande demais')
    col['nvp'] = nvp.astype(np.uint16)
    # registro de pessoa em 16 bits: envolvimento(3) << 3 | faixa(4) << 6 | sexo(2) << 10
    rec = ((v['en'].to_numpy(np.uint16) << 3) | (v['fx'].to_numpy(np.uint16) << 6) |
           (v['sx'].to_numpy(np.uint16) << 10)).astype(np.uint16)

    # ---------------------------------------------------------------- binário dos acidentes
    ordem = [('idd', 'i4'), ('seg', 'u2'), ('km', 'u2'), ('mun', 'u2'), ('br', 'u2'), ('nvp', 'u2'),
             ('ano', 'u1'), ('mes', 'u1'), ('dd', 'u1'), ('dia', 'u1'), ('fase', 'u1'), ('pista', 'u1'), ('uf', 'u1'), ('peso', 'u1'),
             ('pes', 'u1'), ('ile', 'u1'), ('fl', 'u1'), ('fg', 'u1'), ('mor', 'u1'), ('ign', 'u1'), ('vm', 'u1')]
    partes, cols, off = [], [], 0
    seg_bytes = seg['vmda_pnct_total'].to_numpy('<u4').tobytes() + seg['ext_m'].to_numpy('<u4').tobytes()
    cols.append({'n': 'seg_vmda', 't': 'u4', 'o': 0, 'l': len(seg)}); cols.append({'n': 'seg_ext', 't': 'u4', 'o': 4 * len(seg), 'l': len(seg)})
    partes.append(seg_bytes); off = len(seg_bytes)
    for nome, t in ordem:
        arr = col[nome].astype('<' + t)
        cols.append({'n': nome, 't': t, 'o': off, 'l': N})
        partes.append(arr.tobytes()); off += arr.nbytes
    blob = b''.join(partes)

    # ---------------------------------------------------------------- malha municipal simplificada
    print('simplificando malha…')
    g = g[g['cd_mun'].isin(mun_idx.keys())].copy()
    g['geometry'] = g.geometry.simplify(TOL_SIMPLIFICA, preserve_topology=True)
    feats, coords = [], []
    for _, r in g.iterrows():
        gm = mapping(r.geometry)
        polys = [gm['coordinates']] if gm['type'] == 'Polygon' else gm['coordinates']
        aneis = []
        for poly in polys:
            for ring in poly:
                px = py = 0; n = 0
                for x, y in ring:
                    qx, qy = int(round(x * 1e4)), int(round(y * 1e4))
                    coords += [qx - px, qy - py]; px, py = qx, qy; n += 1
                aneis.append(n)
            aneis.append(-1)          # separador de polígono
        feats.append([mun_idx[int(r['cd_mun'])], aneis[:-1]])
    geo_blob = np.array(coords, dtype='<i4').tobytes()

    # ---------------------------------------------------------------- resumo para a introdução
    resumo = {
        'acidentes': int(N), 'ufs': len(ufs), 'brs': len([b for b in brs if b > 0]), 'municipios': len(mun),
        'data_min': a['data'].min().strftime('%d/%m/%Y'), 'data_max': a['data'].max().strftime('%d/%m/%Y'),
        'vp_registros': int(len(v)), 'pessoas': int(col['pes'].sum()),
    }
    meta = {
        'n': N, 'ano0': ANO0, 'cols': cols, 'nrec': int(len(rec)),
        'cats': {'uf': ufs, 'dia': DIAS_ROT, 'fase': FASES_ROT, 'pista': PISTAS, 'veic': VEIC, 'env': ENV, 'faixa': FAIXAS, 'sexo': SEXO},
        'mun': [[int(c), n, u] for c, n, u in mun[['cd_mun', 'nm_mun', 'sigla_uf']].itertuples(index=False)],
        'brs': brs, 'geo': feats, 'resumo': resumo,
    }
    out = {'meta': meta, 'blob': b64gz(blob), 'rec': b64gz(rec.tobytes()), 'geo': b64gz(geo_blob), 'relatorio': rel}
    with open(SAIDA, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False)
    print('blob', len(out['blob']) / 1e6, 'MB; rec', len(out['rec']) / 1e6, 'MB; geo', len(out['geo']) / 1e6, 'MB')
    print(json.dumps(rel, ensure_ascii=False, indent=1)[:3000])


if __name__ == '__main__':
    main()
