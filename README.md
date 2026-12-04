# Bangkok: 50 Years of Heat

An interactive geospatial research project investigating long-term temperature trends and the spatial distribution of urban heat across Bangkok, Thailand.

**Website:** [Bangkok: 50 Years of Heat](https://bhumittsb.github.io/bangkok-50-years-heat/)

## Project Overview

This project examines how Bangkok's climate has changed between 1976 and 2025 and investigates the relationships between land surface temperature, vegetation and urban land cover across the 50 districts.

The project combines satellite imagery, climate reanalysis data, geospatial analysis to create an interactive web visualization, with the help of AI.

## Research Objectives

- Quantify long-term air temperature trends in Bangkok. 
- Examine the spatial distribution of land surface temperature. 
- Compare environmental characteristics across all 50 districts. 
- Investigate relationships between vegetation, land cover and surface temperature. 
- Present scientific findings through an accessible interactive website. 

## Key Findings

| Metric | Result |
|---|---|
| Historical study period | 1976–2025 |
| Districts analysed | 50 |
| Air temperature trend | +0.100°C per decade |
| Fitted temperature change | +0.49°C |
| Hottest district by mean surface temperature | Don Mueang — 45.42°C |
| Coolest district by mean surface temperature | Bang Khun Thian — 37.41°C |
| District surface temperature range | 8.00°C |
| District-level NDVI–LST Pearson correlation | +0.0049 |

The results indicate a long-term warming trend and substantial spatial variation in surface temperature. However, the relationship between vegetation and surface temperature depends on the spatial scale of analysis. 

## Website Features

- Interactive map of Bangkok's 50 districts
- Six environmental map layers
- District-level environmental statistics
- Interactive district rankings
- Historical temperature chart with year selection
- Five-year moving average and linear trend
- Interactive correlation analysis
- Coastal district sensitivity analysis
- Downloadable research datasets
- Detailed methodology and research limitations

## Data Sources

| Dataset | Application |
|---|---|
| ERA5-Land | Historical air temperature |
| Landsat 8/9 Collection 2 Level-2 | Land surface temperature and NDVI |
| Dynamic World V1 | Land-cover classification |
| FAO GAUL 2015 | Historical study area boundary |
| Bangkok Metropolitan Administration | District administrative boundaries |

Full references and dataset attribution are available on the website. 

## Technologies

### Research and Data Processing

- Google Earth Engine
- Google Colab
- Python
- GeoPandas
- Pandas
- NumPy
- SciPy

### Website Development

- HTML
- CSS
- JavaScript
- Leaflet.js
- Chart.js
- GitHub Pages

## Research Limitations

Air temperature and land surface temperature represent different physical measurements and should not be directly equated.

Satellite-derived surface temperatures are influenced by observation conditions, spatial resolution and seasonal variability. District-level aggregation may conceal local environmental relationships.

Statistical correlations do not establish causation, and the historical trend analysis may be affected by temporal autocorrelation.

## Data Availability

Processed research datasets are available in the `data/` directory and through the website.

Original datasets remain subject to their respective providers' licensing and attribution requirements.

## Acknowledgements

This project uses publicly available climate, satellite and geographic data provided by ECMWF, USGS, Google, FAO and the BMA.

## Inspiration

This project was created in inspiration from my visit to the Thailand Space Expo 2026, on the 31st of October, especially from the 3rd annual GeoHackathon competition. 
