# Painel v5 – validação dos resultados

Arquivo do painel: `painel_acidentes_v5.html` (autocontido, ~8,5 MB; abre direto no navegador).
Regeneração: `python build/preparar_dados.py` e depois `python build/montar_painel.py`.
Validação: `python build/validar.py` (testes sobre as bases + valores esperados por cenário).

## Granularidade e regras de contagem

| Base | Unidade | Como o painel conta |
|---|---|---|
| `acidentes_tac_tsac.csv` | 1 linha = 1 acidente (`id` único, 457.354) | Total de acidentes = ids distintos; TAC e TSAC PNCT = média dos valores por acidente; severidade = soma de ilesos, feridos leves, feridos graves, mortos e ignorados |
| `veiculo.csv` | 1 linha = 1 par **acidente × tipo de veículo** (`id` × tipo_veiculo, `total` sempre 1) | Tipo de veículo = nº de acidentes distintos com o tipo. A base não informa quantos veículos do mesmo tipo havia no acidente |
| `pessoa.csv` | 1 linha = 1 **perfil distinto de pessoa** no acidente (`id` × tipo_envolvido × idade × sexo, `total` sempre 1) | Envolvimento, faixa etária e sexo = nº de registros. Pessoas com perfil idêntico no mesmo acidente contam uma vez |
| `acidentes_mun.geojson` | 1 feição = 1 município (`cd_mun`) | Mapa coroplético por `cd_mun`, sem join de atributos |

As bases de veículos e de pessoas se ligam aos acidentes pelo `id` e não se ligam entre si. O filtro de tipo de veículo restringe os **acidentes** aos que têm ao menos um veículo do tipo; os filtros de envolvimento, faixa etária e sexo, aos que têm ao menos uma pessoa que atende, no mesmo registro, a todas as características de pessoa escolhidas. Os gráficos de pessoas contam os registros que atendem às demais seleções de pessoas.

Ponto de atenção na categoria “Outros” de `veiculo.csv`: ela inclui acidentes cujo registro na origem não tem veículo informado (sobretudo pedestres e testemunhas). Em 2026, conferido com a base da PRF, isso ocorre em 3.850 dos 4.110 acidentes classificados em “Outros”.

## Mudança em relação à base anterior (`veiculo_pessoa.csv`, 11/12/2026)

| | Base anterior | Bases separadas |
|---|---:|---:|
| Registros de pessoas nos acidentes do painel | 1.079.675 | 1.074.503 |
| Pares acidente × tipo de veículo | 677.966 | 677.786 |

Na base unificada, a mesma combinação de envolvimento, idade e sexo se repetia quando aparecia em tipos de veículo diferentes do mesmo acidente. Nos tipos de veículo, 1.884 acidentes passaram a contar em Motocicleta e 2.064 deixaram de contar em Outros. Acidentes, TAC, TSAC e severidade não mudaram.

Faixa etária: a idade 0 tem coluna própria (“0”), com todos os registros em que o campo vale 0. Na origem ela é sobretudo idade não preenchida e também inclui crianças de menos de 1 ano. Idade > 110 e condutor de 1 a 9 anos vão para “Não informada”. Sexo “Não Informado” e “Ignorado” foram agrupados em “Não informado”.

## Testes sobre as bases

| | Teste |
|---|---|
| ✅ | Base de acidentes: 457.354 linhas e 457.354 ids distintos (1 linha = 1 acidente) |
| ✅ | Base de pessoas: 1.418.649 linhas, chave id × tipo_envolvido × idade × sexo sem repetição e total sempre igual a 1 |
| ✅ | Base de veículos: 900.688 linhas, chave id × tipo_veiculo sem repetição e total sempre igual a 1 |
| ✅ | Na base do painel: 1.074.503 registros de pessoas (457.271 acidentes) e 677.786 pares acidente × tipo de veículo (457.271 acidentes); os demais ids estão fora do recorte de VMDA e são ignorados |
| ✅ | Em nenhum acidente o nº de registros de pessoas excede o campo pessoas; em 83.763 acidentes é menor (perfis idênticos agregados na origem) |
| ✅ | Prova da distorção evitada: um join ingênuo acidentes × pessoas teria 1.074.586 linhas e somaria TAC = 44.165,87 (o correto é 18.843,32) |
| ✅ | tac_pnct = 10^6 / (365 × vmda_pnct_total × vl_extensao_pnct) em todas as linhas (o painel recalcula com precisão de 1e-13) |
| ✅ | tsac_pnct = tac_pnct × valor_peso em todas as linhas |
| ✅ | GeoJSON: 1.899 feições, 1.898 com cd_mun único (1 sem cd_mun, descartada) |
| ✅ | Todos os 1.898 cd_mun da base de acidentes têm geometria no GeoJSON |
| ✅ | Nome e UF de cada cd_mun coincidem entre a base de acidentes e o GeoJSON |
| ✅ | Cada cd_mun corresponde a um único município na base de acidentes |
| ✅ | 933 acidentes sem cd_mun (fora da malha municipal, sobretudo RJ): entram em cartões e gráficos e ficam fora do mapa; no filtro de município aparecem como “Sem município (fora da malha)” |
| ✅ | 226 acidentes têm UF da PRF diferente da UF do município associado (perto de divisas); o painel usa a UF do município (cd_mun) e, sem cd_mun, a UF da PRF |
| ✅ | Severidade: soma das categorias = 1.212.189; campo pessoas = 1.173.898. Em 24.448 acidentes da origem a soma das categorias difere de pessoas (inconsistência da base PRF, mantida como está) |
| ✅ | Mês, tipo de pista, fase do dia e dia da semana somam exatamente o total de acidentes (457.354); não há categoria nula nesses campos |
| ✅ | Envolvimento, faixa etária e sexo somam o universo de registros de pessoas (1.074.503); idade “0” = 91.836 e “Não informada” = 889 |
| ✅ | Tipo de veículo soma o universo de pares acidente × tipo (677.786); 457.271 acidentes têm registros e 83 não têm registro nas bases de veículos e pessoas |
| ✅ | Severidade soma 1.212.189 pessoas classificadas (= soma das cinco colunas de severidade) |

## Painel × recálculo independente (pandas)

Versão com ano de seleção única e TAC/TSAC como média. Cada cenário foi aplicado no painel aberto no navegador e comparado com o recálculo em pandas feito diretamente dos CSVs: total de acidentes, médias de TAC/TSAC, pessoas, acidentes por mês, feridos (leves + graves) e mortos por mês, ranking completo de rodovias (acidentes, feridos e mortos por BR), médias mensais de TAC e TSAC, tipo de pista, fase do dia, dia da semana, severidade, tipo de veículo, envolvimento, faixa etária e sexo (com os respectivos universos). Tolerância: contagens exatas; médias com erro relativo ≤ 1e-9.

| Cenário | Acidentes | Média TAC PNCT | Média TSAC PNCT | Resultado |
|---|---:|---:|---:|---|
| Padrão (ano 2026) | 45.701 | 0,0329 | 0,1405 | ✅ idêntico |
| 2024 + UF MG | 6.809 | 0,0272 | 0,1181 | ✅ idêntico |
| 2023 + BR-381 + VMDA 5.000–50.000 | 2.074 | 0,0085 | 0,0354 | ✅ idêntico |
| 2025 + Belo Horizonte e Betim + plena noite + sábado/domingo | 45 | 0,0246 | 0,0871 | ✅ idêntico |
| 2022 + sexo feminino + pedestre (na mesma pessoa) | 557 | 0,0513 | 0,3516 | ✅ idêntico |
| 2019 + motocicleta + pessoa de 18 a 24 anos + SC e PR + com mortos | 63 | 0,0276 | 0,3594 | ✅ idêntico |
| 2018 + pista dupla + jan e dez + BR-101 e BR-116 | 1.722 | 0,0201 | 0,0716 | ✅ idêntico |

Filtros interdependentes: com UF = MG, a lista de municípios mostra apenas municípios de MG (211) e a de BRs, 18.
