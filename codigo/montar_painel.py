"""Monta o HTML final do painel v5 (arquivo único, autocontido).

Reaproveita do painel v4 (somente leitura): CSS, logotipo e a malha SNV simplificada.
Uso: python build/preparar_dados.py && python build/montar_painel.py
"""
import base64, io, json, os, re
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
V4 = os.path.join(os.path.dirname(RAIZ), 'painel_v4', 'painel_acidentes.html')
SAIDA = os.path.join(RAIZ, 'painel_acidentes_v5.html')

v4 = open(V4, encoding='utf-8').read()
css = re.search(r'<style>\n(.*?)</style>', v4, re.S).group(1)
logo = re.search(r'(<img class="logo"[^>]*>)', v4).group(1)

def favicon(png_b64, lado):
    """Ícone quadrado da guia: símbolo 'FDC' do logotipo (sem o texto) sobre fundo branco arredondado."""
    im = Image.open(io.BytesIO(base64.b64decode(png_b64))).convert('RGBA')
    a = im.split()[3]; cols = [a.crop((x, 0, x + 1, im.height)).getextrema()[1] > 20 for x in range(im.width)]
    fim, x, blocos = 0, 0, 0                       # o símbolo são os 3 primeiros blocos de colunas (F, D, C)
    while x < im.width and blocos < 3:
        while x < im.width and not cols[x]: x += 1
        while x < im.width and cols[x]: x += 1
        blocos += 1; fim = x
    marca = im.crop((0, 0, fim, im.height)); marca = marca.crop(marca.getbbox())
    G = lado * 4; c = Image.new('RGBA', (G, G), (0, 0, 0, 0))
    ImageDraw.Draw(c).rounded_rectangle((0, 0, G - 1, G - 1), radius=G // 6, fill=(255, 255, 255, 255))
    pad = int(G * 0.05); w = G - 2 * pad; h = round(marca.height * w / marca.width)
    c.alpha_composite(marca.resize((w, h), Image.LANCZOS), (pad, (G - h) // 2))
    buf = io.BytesIO(); c.resize((lado, lado), Image.LANCZOS).save(buf, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()

logo_b64 = re.search(r'data:image/png;base64,([^"]+)', logo).group(1)
icones = (f'<link rel="icon" type="image/png" sizes="64x64" href="{favicon(logo_b64, 64)}">\n'
          f'<link rel="apple-touch-icon" sizes="180x180" href="{favicon(logo_b64, 180)}">')
snv = re.search(r'(<script id="snvmeta".*?</script>\s*<script id="snvblob".*?</script>)', v4, re.S).group(1)

dados = json.load(open(os.path.join(AQUI, 'dados_painel.json'), encoding='utf-8'))
meta, r = dados['meta'], dados['meta']['resumo']
nf = lambda n: f'{n:,}'.replace(',', '.')
tpl = open(os.path.join(AQUI, 'template.html'), encoding='utf-8').read()
js = open(os.path.join(AQUI, 'painel.js'), encoding='utf-8').read()
subs = {
    '/*__CSS_V4__*/': css, '__LOGO__': logo, '<!--__FAVICON__-->': icones, '__SNV__': snv,
    '__META__': json.dumps(meta, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'),
    '__BLOB__': dados['blob'], '__REC__': dados['rec'], '__GEO__': dados['geo'],
    '__PERIODO__': f"{r['data_min'][-4:]} a {r['data_max'][3:]}",
    '__DATA_MIN__': r['data_min'], '__DATA_MAX__': r['data_max'],
    '__N_ACID__': nf(r['acidentes']), '__N_UF__': str(r['ufs']), '__N_BR__': str(r['brs']),
    '__N_REG__': nf(r['vp_registros']), '__N_PES__': nf(r['pessoas']),
    '/*__JS__*/': js,
}
for k, v in subs.items():
    if k not in tpl:
        raise SystemExit('marcador ausente: ' + k)
    tpl = tpl.replace(k, v)
open(SAIDA, 'w', encoding='utf-8').write(tpl)
print('gerado', SAIDA, round(os.path.getsize(SAIDA) / 1e6, 2), 'MB')
