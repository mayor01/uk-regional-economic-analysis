# UK Regional Economic Analysis

![Python](https://img.shields.io/badge/-Python-3776AB?style=flat-square&logo=python&logoColor=white)
![Pandas](https://img.shields.io/badge/-Pandas-150458?style=flat-square&logo=pandas&logoColor=white)
![Plotly](https://img.shields.io/badge/-Plotly-3F4F75?style=flat-square&logo=plotly&logoColor=white)
![Jupyter](https://img.shields.io/badge/-Jupyter-F37626?style=flat-square&logo=jupyter&logoColor=white)

An interactive data analysis project exploring economic inactivity and deprivation indices across UK local authorities, using publicly available data from the Office for National Statistics (ONS).

-----

## Overview

This project analyzes regional economic patterns by combining:

- **Annual Population Survey (APS) 2022** — Economic inactivity data
- **Indices of Deprivation (IoD) 2025** — Deprivation metrics across multiple domains

The analysis includes data processing, statistical analysis, and an interactive HTML dashboard for exploring the results.

-----

## Features

- Data extraction and processing from multiple ONS datasets
- Analysis of economic inactivity patterns by local authority
- Comparison of deprivation indices across regions
- Interactive dashboard with filtering capabilities
- Visualization of multiple deprivation domains:
  - Income
  - Employment
  - Health
  - Education
  - Crime
  - Barriers to Housing & Services
  - Living Environment

-----

## Project Structure

```
├── inactive.ipynb                      # Main Jupyter notebook
├── economicinactivityintvca2022.xlsx   # APS economic inactivity data
├── nomis_population.xlsx               # Population data from NOMIS
├── File_2_IoD2025_Domains_of_Deprivation.xlsx  # IoD 2025 data
├── home/
│   ├── index.html                      # Interactive dashboard
│   ├── dashboard.js                    # Dashboard functionality
│   ├── dashboard.css                   # Dashboard styling
│   └── data.json                       # Processed data for dashboard
├── plots/                              # Generated visualizations
└── README.md
```

-----

## Technologies Used

|Technology         |Purpose                     |
|-------------------|----------------------------|
|Python             |Data processing and analysis|
|Pandas             |Data manipulation           |
|NumPy              |Numerical computing         |
|Plotly             |Interactive visualizations  |
|Jupyter Notebook   |Development environment     |
|HTML/CSS/JavaScript|Interactive dashboard       |

-----

## Data Sources

- **Office for National Statistics (ONS)** — Annual Population Survey
- **NOMIS** — Labour market statistics
- **Ministry of Housing, Communities & Local Government** — Indices of Deprivation 2025

All data used is publicly available under the Open Government Licence.

-----

## Dashboard

The project includes an interactive HTML dashboard that allows users to:

- Compare deprivation domains across local authorities
- Filter by specific metrics and regions
- View stacked or grouped bar charts
- Explore relationships between economic inactivity and deprivation

-----

## How to Run

```bash
# Clone the repository
git clone https://github.com/mayor01/uk-regional-economic-analysis.git

# Navigate to the project
cd uk-regional-economic-analysis

# Install required packages
pip install pandas numpy plotly openpyxl jupyter

# Open Jupyter Notebook
jupyter notebook inactive.ipynb
```

To view the dashboard, open `home/index.html` in a web browser.

-----

## Key Insights

- Analysis of economic inactivity patterns across UK regions
- Identification of correlations between deprivation domains
- Comparison of local authority performance across multiple metrics
- Visual representation of regional disparities

-----

## License

This project uses publicly available data under the Open Government Licence (OGL).

-----

## Contact

Mayowa — [GitHub](https://github.com/mayor01)
