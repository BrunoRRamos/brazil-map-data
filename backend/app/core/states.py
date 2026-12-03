"""Unidades da Federação: o banco guarda o nome do IBGE; a API expõe sigla, região e geografia.

`center` é o ponto onde o mapa desenha o rótulo da UF (lat, lng), dentro do território e longe das
divisas; RN, PB, AL e SE foram afastados à mão para os rótulos não se sobreporem na visão nacional.
`bounds` é o retângulo ((sul, oeste), (norte, leste)) da parte continental, usado no zoom (sem ilhas
oceânicas como Fernando de Noronha e Trindade). Calculados a partir da malha estadual do IBGE.
"""

from typing import NamedTuple

LatLng = tuple[float, float]


class UF(NamedTuple):
    uf: str
    name: str
    region: str
    center: LatLng
    bounds: tuple[LatLng, LatLng]
    code: str  # código IBGE (chave da tabela state_geometry)


STATES: tuple[UF, ...] = (
    UF(
        "RO", "Rondônia", "Norte", (-10.642, -63.388), ((-13.694, -66.806), (-7.969, -59.774)), "11"
    ),
    UF("AC", "Acre", "Norte", (-8.741, -71.585), ((-11.145, -73.991), (-7.112, -66.62)), "12"),
    UF("AM", "Amazonas", "Norte", (-4.043, -65.441), ((-9.818, -73.801), (2.246, -56.097)), "13"),
    UF("RR", "Roraima", "Norte", (2.702, -61.456), ((-1.581, -64.825), (5.272, -58.887)), "14"),
    UF("PA", "Pará", "Norte", (-5.357, -53.108), ((-9.841, -58.898), (2.591, -46.072)), "15"),
    UF("AP", "Amapá", "Norte", (1.206, -51.791), ((-1.236, -54.876), (4.437, -49.876)), "16"),
    UF(
        "TO",
        "Tocantins",
        "Norte",
        (-10.759, -48.488),
        ((-13.468, -50.742), (-5.168, -45.698)),
        "17",
    ),
    UF(
        "MA",
        "Maranhão",
        "Nordeste",
        (-4.885, -45.148),
        ((-10.262, -48.755), (-1.045, -41.797)),
        "21",
    ),
    UF("PI", "Piauí", "Nordeste", (-7.858, -42.352), ((-10.929, -45.994), (-2.739, -40.371)), "22"),
    UF("CE", "Ceará", "Nordeste", (-4.969, -39.442), ((-7.858, -41.424), (-2.784, -37.253)), "23"),
    UF(
        "RN",
        "Rio Grande do Norte",
        "Nordeste",
        (-5.62, -36.75),
        ((-6.983, -38.582), (-4.832, -34.969)),
        "24",
    ),
    UF("PB", "Paraíba", "Nordeste", (-7.15, -36.55), ((-8.303, -38.765), (-6.026, -34.794)), "25"),
    UF(
        "PE",
        "Pernambuco",
        "Nordeste",
        (-8.057, -39.903),
        ((-9.483, -41.358), (-7.274, -34.808)),
        "26",
    ),
    UF("AL", "Alagoas", "Nordeste", (-9.55, -36.25), ((-10.5, -38.238), (-8.813, -35.153)), "27"),
    UF(
        "SE", "Sergipe", "Nordeste", (-10.75, -37.55), ((-11.569, -38.245), (-9.515, -36.394)), "28"
    ),
    UF(
        "BA", "Bahia", "Nordeste", (-12.214, -41.593), ((-18.349, -46.617), (-8.534, -37.341)), "29"
    ),
    UF(
        "MG",
        "Minas Gerais",
        "Sudeste",
        (-17.932, -44.208),
        ((-22.923, -51.046), (-14.233, -39.857)),
        "31",
    ),
    UF(
        "ES",
        "Espírito Santo",
        "Sudeste",
        (-19.052, -40.335),
        ((-21.302, -41.88), (-17.892, -39.666)),
        "32",
    ),
    UF(
        "RJ",
        "Rio de Janeiro",
        "Sudeste",
        (-22.392, -42.513),
        ((-23.368, -44.889), (-20.764, -40.957)),
        "33",
    ),
    UF(
        "SP",
        "São Paulo",
        "Sudeste",
        (-21.854, -48.636),
        ((-25.31, -53.11), (-19.78, -44.162)),
        "35",
    ),
    UF("PR", "Paraná", "Sul", (-24.525, -52.009), ((-26.717, -54.62), (-22.517, -48.024)), "41"),
    UF(
        "SC",
        "Santa Catarina",
        "Sul",
        (-27.295, -49.956),
        ((-29.351, -53.836), (-25.956, -48.359)),
        "42",
    ),
    UF(
        "RS",
        "Rio Grande do Sul",
        "Sul",
        (-29.527, -53.502),
        ((-33.752, -57.644), (-27.081, -49.692)),
        "43",
    ),
    UF(
        "MS",
        "Mato Grosso do Sul",
        "Centro-Oeste",
        (-20.179, -54.747),
        ((-24.068, -58.168), (-17.167, -50.923)),
        "50",
    ),
    UF(
        "MT",
        "Mato Grosso",
        "Centro-Oeste",
        (-13.299, -55.85),
        ((-18.042, -61.633), (-7.349, -50.225)),
        "51",
    ),
    UF(
        "GO",
        "Goiás",
        "Centro-Oeste",
        (-16.641, -50.14),
        ((-19.499, -53.251), (-12.396, -45.907)),
        "52",
    ),
    UF(
        "DF",
        "Distrito Federal",
        "Centro-Oeste",
        (-15.776, -47.927),
        ((-16.052, -48.287), (-15.5, -47.308)),
        "53",
    ),
)

BY_UF: dict[str, UF] = {s.uf: s for s in STATES}
BY_NAME: dict[str, UF] = {s.name: s for s in STATES}
BY_CODE: dict[str, UF] = {s.code: s for s in STATES}
