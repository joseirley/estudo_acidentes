# Painel v5 – validação dos resultados

Arquivo do painel: `painel_acidentes_v5.html` (autocontido, ~8,5 MB; abre direto no navegador).
Regeneração: `python build/preparar_dados.py` e depois `python build/montar_painel.py`.
Validação: `python build/validar.py` (testes sobre as bases + valores esperados por cenário).

## Granularidade e regras de contagem

| Base | Unidade | Como o painel conta |
|---|---|---|
| `acidentes_tac_tsac.csv` | 1 linha = 1 acidente (`id` único, 457.354) | Total de acidentes = ids distintos; TAC e TSAC PNCT = soma direta dos campos; severidade = soma de ilesos, feridos leves, feridos graves, mortos e ignorados |
| `veiculo_pessoa.csv` | 1 linha = 1 **perfil distinto** de envolvido (`id` × tipo_veiculo × tipo_envolvido × idade × sexo), resultado de um `GROUP BY` na origem | Envolvimento, faixa etária e sexo = nº de registros; tipo de veículo = nº de acidentes distintos com o tipo (pares acidente × tipo). Nunca é feito join que replique acidentes |
| `acidentes_mun.geojson` | 1 feição = 1 município (`cd_mun`) | Mapa coroplético por `cd_mun`, sem join de atributos |

Filtros de envolvidos (clique nos gráficos de pessoas/veículos) restringem os **acidentes** aos que têm ao menos um registro que atende, no mesmo registro, a todas as características escolhidas; os gráficos de envolvidos contam os registros que atendem às demais seleções.

Faixa etária: idade > 110, idade 0 de condutor/testemunha/cavaleiro ou de quem não tem sexo informado, e condutor com menos de 10 anos vão para “Não informada”. Idade 0 de passageiro ou pedestre com sexo informado é válida (menos de 1 ano). Sexo “Não Informado” e “Ignorado” foram agrupados em “Não informado”.

## Testes sobre as bases

| | Teste |
|---|---|
| ✅ | Base de acidentes: 457.354 linhas e 457.354 ids distintos (1 linha = 1 acidente) |
| ✅ | Base de envolvidos: 1.425.627 linhas, nenhuma duplicada por completo |
| ✅ | Envolvidos relacionados aos acidentes do painel: 1.079.675 registros (457.271 acidentes); 345.952 registros de 146.987 ids não pertencem à base filtrada de acidentes e são ignorados |
| ✅ | Em nenhum acidente o nº de registros de envolvidos excede o campo pessoas; em 80.161 acidentes é menor (perfis idênticos agregados na origem) |
| ✅ | Prova da distorção evitada: um join ingênuo acidentes × envolvidos teria 1.079.758 linhas e somaria TAC = 44.378,97 (o correto é 18.843,32) |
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
| ✅ | Envolvimento, faixa etária e sexo somam o universo de registros de envolvidos (1.079.675); faixa “Não informada” = 81.014 |
| ✅ | Tipo de veículo soma o universo de pares acidente × tipo (677.966); 457.271 acidentes têm envolvidos e 83 não têm registro na base de envolvidos |
| ✅ | Severidade soma 1.212.189 pessoas classificadas (= soma das cinco colunas de severidade) |

## Painel × recálculo independente (pandas)

Versão com ano de seleção única e TAC/TSAC como média. Cada cenário foi aplicado no painel aberto no navegador e comparado com o recálculo em pandas feito diretamente dos CSVs: total de acidentes, médias de TAC/TSAC, pessoas, acidentes por mês, feridos (leves + graves) e mortos por mês, ranking completo de rodovias (acidentes, feridos e mortos por BR), médias mensais de TAC e TSAC, tipo de pista, fase do dia, dia da semana, severidade, tipo de veículo, envolvimento, faixa etária e sexo (com os respectivos universos). Tolerância: contagens exatas; médias com erro relativo ≤ 1e-9.

| Cenário | Acidentes | Média TAC PNCT | Média TSAC PNCT | Resultado |
|---|---:|---:|---:|---|
| Padrão (ano 2026) | 45.701 | 0,0329 | 0,1405 | ✅ idêntico |
| 2024 + UF MG | 6.809 | 0,0272 | 0,1181 | ✅ idêntico |
| 2023 + BR-381 + VMDA 5.000–50.000 | 2.074 | 0,0085 | 0,0354 | ✅ idêntico |
| 2025 + Belo Horizonte e Betim + plena noite + sábado/domingo | 45 | 0,0246 | 0,0871 | ✅ idêntico |
| 2022 + sexo feminino + pedestre (no mesmo registro) | 557 | 0,0513 | 0,3516 | ✅ idêntico |
| 2019 + motocicleta + 18 a 24 anos + SC e PR + com mortos | 53 | 0,0286 | 0,3715 | ✅ idêntico |
| 2018 + pista dupla + jan e dez + BR-101 e BR-116 | 1.722 | 0,0201 | 0,0716 | ✅ idêntico |

Filtros interdependentes: com UF = MG, a lista de municípios mostra apenas municípios de MG (211) e a de BRs, 18.
