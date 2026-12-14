# Painel de Análise de Acidentes em Rodovias – versão 5

Painel interativo dos acidentes registrados pela Polícia Rodoviária Federal (PRF) nas rodovias federais, de 2018 a outubro de 2026, com os indicadores TAC PNCT e TSAC PNCT. Estudo desenvolvido pela Plataforma de Infraestrutura em Logística de Transportes – PILT, da Fundação Dom Cabral.

**Acesse:** https://joseirley.github.io/estudo_acidentes/

## O que há no painel

- Filtros interdependentes de ano, UF, município, BR e faixa de VMDA, com filtragem cruzada entre mapa e gráficos.
- Cartões com o total de acidentes e as somas do TAC PNCT e do TSAC PNCT.
- Mapa por município, acidentes por mês (com feridos e mortos), rodovias mais perigosas (top 10/20), indicadores por mês, tipo de pista, fase do dia, dia da semana, severidade, veículos, envolvimento, faixa etária e sexo.
- Tela cheia e exportação em PNG de cada gráfico e do mapa.
- Temas claro, escuro e alto contraste (a escolha fica salva no navegador).
- Relatório com textos explicativos gerados a partir dos dados filtrados, com prévia e saída em PDF.
- Tabela de acidentes com exportação em CSV e Excel.
- Guia de navegação embutido (aba "Guia de navegação" ou botão no quadro "Como usar" da Introdução), com passo a passo de cada parte do painel, explicação de TAc e TSAc e exportação do guia em PDF.

## Fontes

- Acidentes: Portal de Dados Abertos da PRF, associados aos trechos do PNCT (VMDA e extensão).
- Veículos e pessoas: duas bases da PRF, separadas, cada uma relacionada aos acidentes pelo campo `id`.
- Malha municipal e rodoviária: IBGE e SNV 2024.01 (DNIT). Os limites estaduais são obtidos do IBGE pelo navegador na primeira abertura.

## Arquivos

- `index.html`: o painel, um único arquivo com os dados embutidos, sem servidor nem instalação.
- `validacao.md`: regras de granularidade e testes de consistência dos números.
- `codigo/`: scripts que geram o painel (`preparar_dados.py` → `montar_painel.py`) e o teste de validação (`validar.py`). As bases brutas não estão no repositório por excederem o limite de tamanho do GitHub.
