# 💨 Respira Bem — Monitor de Qualidade do Ar

<div align="center">

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Open-Meteo](https://img.shields.io/badge/Open--Meteo-00C4B4?style=for-the-badge&logo=data&logoColor=white)

**Projeto acadêmico desenvolvido para o curso de Engenharia de Software**

[Funcionalidades](#-funcionalidades) • [Tecnologias](#-tecnologias) • [Como usar](#-como-usar) • [API](#-api-utilizada) • [Índice AQI](#-índice-de-qualidade-do-ar-aqi)

</div>

---

## 📌 Sobre o projeto

O **Respira Bem** é uma aplicação web responsiva para monitoramento da qualidade do ar em tempo real, com foco nas cidades do **Paraná** e de todo o Brasil. O projeto consome dados do satélite **Copernicus CAMS** via API gratuita e calcula o **Índice de Qualidade do Ar (AQI)** seguindo o padrão da EPA dos Estados Unidos.

Desenvolvido como projeto da disciplina de **Engenharia de Software**, com ênfase em consumo de APIs públicas, design responsivo e boas práticas de desenvolvimento front-end.

---

## ✨ Funcionalidades

- 📍 **Geolocalização automática** — detecta sua posição e busca os dados mais próximos
- 🔍 **Busca por cidade** com autocomplete em tempo real (geocodificação)
- 🏙️ **Atalhos rápidos** para as principais cidades do Paraná
- 📊 **Cálculo de AQI** a partir dos poluentes brutos (PM2.5, PM10, O₃, NO₂)
- 🎨 **Indicador visual** com badge colorido, barra de escala e marcador animado
- 🧪 **Painel de poluentes**: PM2.5, PM10, Ozônio, NO₂, SO₂, CO, Poeira e Índice UV
- 📱 **Totalmente responsivo** — funciona em mobile, tablet e desktop
- ⚡ **Sem back-end, sem cadastro, sem token** — abre direto no navegador

---

## 🖥️ Preview

```
┌─────────────────────────────────────────────────┐
│  💨 Respira Bem              📍 Minha localização │
├─────────────────────────────────────────────────┤
│  🔍 Buscar cidade...                   [Buscar]  │
├─────────────────────────────────────────────────┤
│                                                 │
│  Curitiba                          ╭─────────╮  │
│  Paraná, Brasil                    │   42    │  │
│  Atualizado: 19/04/2026 às 14:00   │   AQI   │  │
│                                    ╰─────────╯  │
│  ████████░░░░░░░░░░░░░░░░░░░░░░  Boa           │
│                                                 │
│  PM2.5   PM10   O₃   NO₂   SO₂   CO   UV       │
└─────────────────────────────────────────────────┘
```

---

## 🛠️ Tecnologias

| Tecnologia | Uso |
|---|---|
| **HTML5** | Estrutura semântica da aplicação |
| **CSS3** | Design responsivo, variáveis CSS, animações |
| **JavaScript (ES2022)** | Lógica, consumo de API, cálculo de AQI |
| **Open-Meteo API** | Dados de qualidade do ar (Copernicus CAMS) |
| **Open-Meteo Geocoding API** | Busca e autocompletar de cidades |
| **Nominatim (OpenStreetMap)** | Geocodificação reversa (coordenadas → nome da cidade) |

---

## 🚀 Como usar

Por ser uma aplicação front-end pura, não precisa de servidor nem instalação:

```bash
# 1. Clone o repositório
git clone https://github.com/seu-usuario/app-qualidade-ar.git

# 2. Abra o arquivo no navegador
# Basta dar dois cliques em index.html
```

> **Nenhuma dependência, nenhum build, nenhum token de API necessário.**

### Estrutura do projeto

```
app-qualidade-ar/
├── index.html    # Estrutura da página
├── styles.css    # Estilos e responsividade
├── main.js       # Lógica, API e cálculo de AQI
└── README.md
```

---

## 🌐 API utilizada

### [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api)

- ✅ **100% gratuita**, sem cadastro e sem token
- ✅ Cobertura **global** via satélite Copernicus CAMS
- ✅ Dados de: PM2.5, PM10, Ozônio, NO₂, SO₂, CO, Poeira, Índice UV
- ✅ Atualização horária

```
GET https://air-quality-api.open-meteo.com/v1/air-quality
    ?latitude=-25.4284
    &longitude=-49.2733
    &current=pm10,pm2_5,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,uv_index,dust
    &timezone=America/Sao_Paulo
```

---

## 📊 Índice de Qualidade do Ar (AQI)

O AQI é calculado seguindo os **breakpoints da US EPA**, usando o maior valor individual entre os poluentes medidos:

| Faixa | Cor | Categoria | Significado |
|---|---|---|---|
| 0 – 50 | 🟢 Verde | **Boa** | Sem risco à saúde |
| 51 – 100 | 🟡 Amarelo | **Moderada** | Aceitável, atenção para sensíveis |
| 101 – 150 | 🟠 Laranja | **Insalubre p/ sensíveis** | Grupos vulneráveis afetados |
| 151 – 200 | 🔴 Vermelho | **Insalubre** | Toda a população pode ser afetada |
| 201 – 300 | 🟣 Roxo | **Muito insalubre** | Alerta de saúde geral |
| 300+ | 🟤 Marrom | **Perigosa** | Emergência de saúde |

---

## 👨‍💻 Autores

Desenvolvido por estudantes do curso de **Engenharia de Software**.

---

## 📄 Licença

Este projeto é de uso acadêmico.
