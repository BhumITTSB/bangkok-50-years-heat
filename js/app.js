let districtDataPromise = null;
function loadDistrictData() {
    if (!districtDataPromise) {
        districtDataPromise = fetch("data/bangkok_districts_web.geojson")
            .then(response => {
                if (!response.ok) {
                    throw new Error(`District data: HTTP ${response.status}`);
                }
                return response.json();
            })
            .catch(error => {
                districtDataPromise = null;
                throw error;
            });
    }
    return districtDataPromise;
}

const map = L.map("map").setView([13.7563, 100.5018], 10);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

let districts = null;
let activeLayer = "temperature";
let selectedDistrict = null;

const layerSettings = {
    temperature: {
        title: "LAND SURFACE TEMPERATURE",
        property: "LST_C_mean",
        unit: "°C",
        source: "Landsat 8/9 Collection 2 Level-2",
        breaks: [39, 41, 43, 44, 45],
        colors: [
            "#2563eb","#0d9488","#84cc16","#eab308","#f97316","#dc2626"]
    },
    
    built: {
        title: "BUILT-UP AREA",
        property: "built_up_pct",
        unit: "%",
        source: "Dynamic World V1",
        breaks: [20, 40, 60, 80],
        colors: ["#eee5d8","#d4b89e","#ba8967","#995c40","#713421"]
    },
    
    trees: {
        title: "TREE COVER",
        property: "tree_cover_pct",
        unit: "%",
        source: "Dynamic World V1",
        breaks: [1, 3, 5, 10],
        colors: ["#b5d99c","#82c65b","#49a334","#247a29","#08451a"]
    },
    
    vegetation: {
        title: "OTHER VEGETATION",
        property: "other_vegetation_pct",
        unit: "%",
        source: "Dynamic World V1",
        breaks: [10, 25, 50, 75],
        colors: ["#f1f4cf","#d6e58c","#afce54","#78a632","#456c20"]
    },
    
    water: {
        title: "WATER COVERAGE",
        property: "water_pct",
        unit: "%",
        source: "Dynamic World V1",
        breaks: [2, 5, 10, 25],
        colors: ["#e0f2fe","#bae6fd","#7dd3fc","#0284c7","#0c4a6e"]
    },
    
    ndvi: {
        title: "NORMALIZED DIFFERENCE VEGETATION INDEX",
        property: "NDVI_mean",
        unit: "",
        source: "Landsat 8/9 Collection 2 Level-2",
        breaks: [0, 0.1, 0.2, 0.3],
        colors: ["#a16207","#e5d7a0","#d9ed92","#76b852","#166534"]
    }
};

function getColor(value) {
    const settings = layerSettings[activeLayer];
    if (
        value === null ||
        value === undefined ||
        !Number.isFinite(Number(value))
    ) {
        return "#666666";
    }
    value = Number(value);
    for (let i = 0; i < settings.breaks.length; i++) {
        if (value < settings.breaks[i]) {
            return settings.colors[i];
        }
    }
    return settings.colors[settings.colors.length - 1];
}

function formatValue(value, suffix = "") {
    if (
        value === null ||
        value === undefined ||
        !Number.isFinite(Number(value))
    ) {
        return "N/A";
    }
    return Number(value).toFixed(2) + suffix;
}

function getDistrictName(properties) {
    return properties.district || properties.dname_e || properties.dname || "Unknown district";
}

function styleDistrict(feature) {
    const settings = layerSettings[activeLayer];
    return {
        fillColor: getColor(
            feature.properties[settings.property]
        ),
        weight: 1,
        opacity: 1,
        color: "#aab0a9",
        fillOpacity: 0.72
    };
}

function showDistrict(properties) {
    const info = document.getElementById("district-info");
    info.innerHTML = `
        <h3>${getDistrictName(properties)}</h3>
        <p><strong>Mean daytime surface temperature:</strong>${formatValue(properties.LST_C_mean, " °C")}</p>
        <p><strong>Built-up area:</strong>${formatValue(properties.built_up_pct, "%")}</p>
        <p><strong>Tree cover:</strong>${formatValue(properties.tree_cover_pct, "%")}</p>
        <p><strong>Other vegetation:</strong>${formatValue(properties.other_vegetation_pct, "%")}</p>
        <p><strong>Water coverage:</strong>${formatValue(properties.water_pct, "%")}</p>
        <p><strong>Bare land:</strong>${formatValue(properties.bare_land_pct, "%")}</p>
        <p><strong>Mean NDVI:</strong>${formatValue(properties.NDVI_mean)}</p>
        <p><strong>Land-cover classification coverage:</strong>${formatValue(properties.classified_coverage_pct, "%")}</p>
        <p style="margin-top:12px;font-size:11px;">Land-cover percentages refer to classified pixels, not necessarily the entire district area.</p>
    `;
}

function updateTooltip(layer) {
    const properties = layer.feature.properties;
    const settings = layerSettings[activeLayer];
    layer.setTooltipContent(
        getDistrictName(properties) + ": " +
        formatValue(
            properties[settings.property],
            settings.unit
        )
    );
}

function addDistrictInteractions(feature, layer) {
    layer.bindTooltip("", {
        sticky: true
    });
    updateTooltip(layer);
    layer.on("mouseover", function () {
        this.setStyle({
            weight: 2,
            color: "#ffffff",
            fillOpacity: 0.9
        });
    });
    layer.on("mouseout", function () {
        if (selectedDistrict !== this) {
            districts.resetStyle(this);
        }
    });
    layer.on("click", function () {
        if (selectedDistrict) {
            districts.resetStyle(selectedDistrict);
        }
        selectedDistrict = this;
        this.setStyle({
            weight: 3,
            color: "#ffffff",
            fillOpacity: 0.9
        });
        this.bringToFront();
        showDistrict(feature.properties);
    });
}

const legend = L.control({
    position: "bottomright"
});

legend.onAdd = function () {
    this._div = L.DomUtil.create("div", "map-legend");
    this.update();
    return this._div;
};

legend.update = function () {
    const settings = layerSettings[activeLayer];
    const breaks = settings.breaks;
    const unit = settings.unit;
    let html = `<strong>${settings.title}</strong>`;
    settings.colors.forEach((color, i) => {
        let label;
        if (i === 0) {
            label = `Below ${breaks[0]}${unit}`;
        } else if (i === settings.colors.length - 1) {
            label = `${breaks[i - 1]}${unit} and above`;
        } else {
            label = `${breaks[i - 1]}–${breaks[i]}${unit}`;
        }
        html += `
            <div>
                <span style="background:${color}"></span>
                ${label}
            </div>
        `;
    });
    
    html += `<div><span style="background:#666666"></span>No data</div>`;
    this._div.innerHTML = html;
};

legend.addTo(map);

function switchLayer(layerName) {
    if (!layerSettings[layerName]) return;
    activeLayer = layerName;
    const settings = layerSettings[layerName];
    document.getElementById("map-layer-title").textContent = settings.title;
    document.getElementById("map-source").textContent = "Source: " + settings.source;
    document.getElementById("map-unit").textContent = settings.unit ? "Unit: " + settings.unit : "Unitless";
    document.querySelectorAll(".layer-button").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.layer === layerName
        );
    });
    
    if (districts) {
        districts.setStyle(styleDistrict);
        districts.eachLayer(updateTooltip);
        if (selectedDistrict) {
            selectedDistrict.setStyle({
                weight: 3,
                color: "#ffffff",
                fillOpacity: 0.9
            });
            selectedDistrict.bringToFront();
        }
    }
    legend.update();
}

document.querySelectorAll(".layer-button").forEach(button => {
    button.addEventListener("click", () => {
        switchLayer(button.dataset.layer);
    });
});
loadDistrictData()
    .then(data => {
        if (!data.features || data.features.length !== 50) {
            throw new Error("Expected 50 district features");
        }
        districts = L.geoJSON(data, {
            style: styleDistrict,
            onEachFeature: addDistrictInteractions
        }).addTo(map);
        map.fitBounds(districts.getBounds());
        renderRankings();
        renderCorrelation();
        document.getElementById("district-info").textContent =
            "Select a district on the map to inspect its data.";
    })
    .catch(error => {
        console.error("District map error:", error);
        document.getElementById("district-info").textContent =
            "Unable to load district data: " + error.message;
    });

function signedTemperature(value) {
    return (value > 0 ? "+" : "") + value.toFixed(2) + "°C";
}

async function loadTemperatureHistory() {
    try {
        const response = await fetch(
            "data/temperature_history.json?v=1"
        );
        
        if (!response.ok) {
            throw new Error("Historical dataset unavailable");
        }
        
        const data = await response.json();
        const metadata = data.metadata;
        const annual = data.annual_data;
        
        if (annual.length !== 50) {
            throw new Error("Expected 50 annual observations");
        }
        
        const years = annual.map(d => d.year);
        
        document.getElementById("total-warming").textContent =
            signedTemperature(metadata.fitted_change_c);
        
        document.getElementById("decade-warming").textContent =
            signedTemperature(metadata.warming_per_decade_c);
        
        document.getElementById("baseline-temp").textContent =
            metadata.baseline_c.toFixed(2) + "°C";
        
        const chart = new Chart(
            document.getElementById("temperature-chart"),
            {
                type: "line",
                data: {
                    labels: years,
                    datasets: [
                        {
                            label: "Annual temperature",
                            data: annual.map(d => d.mean_air_temp_c),
                            borderColor: "#e8a45b",
                            backgroundColor: "#e8a45b",
                            borderWidth: 2,
                            pointRadius: 2,
                            pointHoverRadius: 6,
                            tension: 0
                        },
                        {
                            label: "5-year moving average",
                            data: annual.map(d => d["5_year_average"]),
                            borderColor: "#83b9a2",
                            backgroundColor: "#83b9a2",
                            borderWidth: 2,
                            pointRadius: 0,
                            tension: 0
                        },
                        {
                            label: "Linear warming trend",
                            data: annual.map(d => d.trend_c),
                            borderColor: "#b7bcb5",
                            borderDash: [6, 6],
                            borderWidth: 1.5,
                            pointRadius: 0
                        },
                        {
                            label: "1991–2020 baseline",
                            data: annual.map(() => metadata.baseline_c),
                            borderColor: "#7a8ca5",
                            borderDash: [3, 5],
                            borderWidth: 1,
                            pointRadius: 0
                        },
                        {
                            label: "Selected year",
                            data: annual.map(() => null),
                            pointRadius: 7,
                            pointBackgroundColor: "#ffffff",
                            pointBorderColor: "#e8a45b",
                            pointBorderWidth: 3,
                            showLine: false
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: {
                        mode: "index",
                        intersect: false
                    },
                    plugins: {
                        legend: {
                            labels: {
                                color: "#929b92",
                                boxWidth: 20,
                                filter: item =>
                                    item.text !== "Selected year"
                            }
                        },
                        tooltip: {
                            filter: item => item.datasetIndex !== 4,
                            callbacks: {
                                label: context =>
                                    context.dataset.label + ": " +
                                    context.parsed.y.toFixed(2) + "°C"
                            }
                        }
                    },
                    scales: {
                        x: {
                            ticks: {
                                color: "#929b92",
                                maxTicksLimit: 11
                            },
                            grid: {
                                color: "rgba(255,255,255,0.04)"
                            }
                        },
                        y: {
                            ticks: {
                                color: "#929b92",
                                callback: value => value + "°C"
                            },
                            grid: {
                                color: "rgba(255,255,255,0.08)"
                            }
                        }
                    },
                    onClick: (event, elements) => {
                        if (elements.length > 0) {
                            const year = years[elements[0].index];
                            document.getElementById("year-slider").value = year;
                            updateYear(year);
                        }
                    }
                }
            }
        );
        
        function updateYear(year) {
            const index = annual.findIndex(
                d => Number(d.year) === Number(year)
            );
            
            if (index === -1) return;
            const record = annual[index];
            document.getElementById("selected-year").textContent = record.year;
            document.getElementById("selected-temp").textContent = record.mean_air_temp_c.toFixed(2) + "°C";
            const anomaly = document.getElementById("selected-anomaly");
            anomaly.textContent = signedTemperature(record.anomaly_c);
            anomaly.style.color =
                record.anomaly_c > 0 ? "#e8a45b" :
                record.anomaly_c < 0 ? "#83b9d9" :
                "#edf0e9";
            chart.data.datasets[4].data = annual.map(
                (d, i) => i === index ? d.mean_air_temp_c : null
            );
            chart.update("none");
        }
        const slider = document.getElementById("year-slider");
        slider.addEventListener("input", event => {
            updateYear(Number(event.target.value));
        });
        updateYear(Number(slider.value));
    } catch (error) {
        console.error("Historical temperature error:", error);

        document.querySelector(".chart-container").textContent =
            "Unable to load historical temperature data: " +
            error.message;
    }
}

loadTemperatureHistory();

function renderRankings() {
    if (!districts) return;
    const metric = document.getElementById("ranking-metric").value;
    const order = document.getElementById("ranking-order").value;
    const settings = layerSettings[metric];
    const records = [];
    districts.eachLayer(layer => {
        const properties = layer.feature.properties;
        const rawValue = properties[settings.property];
        if (rawValue === null || rawValue === undefined || !Number.isFinite(Number(rawValue))) return;
        records.push({
            name: getDistrictName(properties),
            value: Number(rawValue),
            layer: layer
        });
    });
    records.sort((a, b) =>
        order === "desc"
        ? b.value - a.value
        : a.value - b.value
    );
    const values = records.map(record => record.value);
    const minimum = Math.min(...values);
    const maximum = Math.max(...values);
    document.getElementById("ranking-value-title").textContent = settings.title;
    const tbody = document.getElementById("ranking-body");
    tbody.innerHTML = "";
    records.forEach((record, index) => {
        const width = maximum === minimum
            ? 100
            : (record.value - minimum) / (maximum - minimum) * 100;
        const row = document.createElement("tr");
        row.innerHTML = `
        <td>${String(index + 1).padStart(2, "0")}</td>
        <td>${record.name}</td>
        <td>${formatValue(record.value, settings.unit)}</td>
        <td>
        <div class="ranking-bar-track">
        <div class="ranking-bar" style="width:${width}%">
        </div>
        </div>
        </td>
        `;
        
        row.addEventListener("click", () => {
            switchLayer(metric);
            record.layer.fire("click");
            map.fitBounds(record.layer.getBounds(), {
                padding: [40, 40],
                maxZoom: 13
            });
            document.getElementById("map").scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        });
        tbody.appendChild(row);
    });
}

document.getElementById("ranking-metric")
    .addEventListener("change", renderRankings);

document.getElementById("ranking-order")
    .addEventListener("change", renderRankings);

let correlationChart = null;

function calculateCorrelation(points) {
    const n = points.length;
    if (n < 2) return null;
    const meanX = points.reduce((sum, p) => sum + p.x, 0) / n;
    const meanY = points.reduce((sum, p) => sum + p.y, 0) / n;
    let covariance = 0;
    let varianceX = 0;
    let varianceY = 0;
    points.forEach(p => {
        const dx = p.x - meanX;
        const dy = p.y - meanY;
        covariance += dx * dy;
        varianceX += dx * dx;
        varianceY += dy * dy;
    });
    if (varianceX === 0 || varianceY === 0) {
        return null;
    }
    const r = Math.max(-1, Math.min(1,
        covariance / Math.sqrt(varianceX * varianceY)
    ));
    const slope = covariance / varianceX;
    const intercept = meanY - slope * meanX;
    return {
        r,
        r2: r * r,
        slope,
        intercept,
        n
    };
}

function interpretCorrelation(r) {
    const magnitude = Math.abs(r);
    if (magnitude < 0.1) {
        return "There is almost no linear correlation " + "between the selected variable and surface " + "temperature in this district-level dataset.";
    }
    let strength;
    if (magnitude < 0.3) {
        strength = "weak";
    } else if (magnitude < 0.5) {
        strength = "moderate";
    } else if (magnitude < 0.7) {
        strength = "moderately strong";
    } else {
        strength = "strong";
    }
    const direction = r > 0 ? "positive" : "negative";
    return `A ${strength} ${direction} linear correlation ` + `is observed across the selected districts. ` + `This association does not establish causation.`;
}

function renderCorrelation() {
    if (!districts) return;
    const metric = document.getElementById("correlation-metric").value;
    const excludeCoast = document.getElementById("exclude-coast").checked;
    const settings = layerSettings[metric];
    const points = [];
    districts.eachLayer(layer => {
        const p = layer.feature.properties;
        const name = getDistrictName(p);
        const normalizedName = name
            .toLowerCase()
            .replace(/[^a-z]/g, "");
        if (excludeCoast && (normalizedName === "bangkhunthian" || normalizedName === "bangkhunthain")) {
            return;
        }
        const rawX = p[settings.property];
        const rawY = p.LST_C_mean;
        if (rawX === null || rawX === undefined || rawY === null || rawY === undefined) return;
        const x = Number(rawX);
        const y = Number(rawY);
        if (!Number.isFinite(x) || !Number.isFinite(y)) {
            return;
        }
        points.push({
            x,
            y,
            district: name
        });
    });
    const stats = calculateCorrelation(points);
    if (correlationChart) {
        correlationChart.destroy();
        correlationChart = null;
    }
    document.getElementById("correlation-n").textContent = points.length;
    document.getElementById("correlation-r").textContent = stats ? stats.r.toFixed(3) : "N/A";
    document.getElementById("correlation-r2").textContent = stats ? stats.r2.toFixed(3) : "N/A";
    document.getElementById("correlation-interpretation").textContent = stats ? interpretCorrelation(stats.r) : "Correlation cannot be calculated.";
    const minX = Math.min(...points.map(p => p.x));
    const maxX = Math.max(...points.map(p => p.x));
    const trend = stats ? [
        {
            x: minX,
            y: stats.slope * minX + stats.intercept
        },
        {
            x: maxX,
            y: stats.slope * maxX + stats.intercept
        }
    ] : [];
    const xTitle = settings.title + (settings.unit ? ` (${settings.unit})` : "");
    correlationChart = new Chart(
        document.getElementById("correlation-chart"),
        {
            type: "scatter",

            data: {
                datasets: [
                    {
                        label: "Bangkok districts",
                        data: points,
                        backgroundColor: "rgba(232,164,91,0.75)",
                        borderColor: "#e8a45b",
                        pointRadius: 5,
                        pointHoverRadius: 8
                    },
                    {
                        type: "line",
                        label: "Linear regression",
                        data: trend,
                        borderColor: "#83b9a2",
                        borderWidth: 2,
                        borderDash: [6, 5],
                        pointRadius: 0,
                        tension: 0
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: {
                            color: "#929b92"
                        }
                    },
                    tooltip: {
                        filter: item =>
                            item.datasetIndex === 0,

                        callbacks: {
                            title: items =>
                                items[0].raw.district,
                            label: context => [
                                settings.title + ": " +
                                formatValue(
                                    context.raw.x,
                                    settings.unit
                                ),
                                "Surface temperature: " +
                                context.raw.y.toFixed(2) +
                                "°C"
                            ]
                        }
                    }
                },
                scales: {
                    x: {
                        type: "linear",
                        title: {
                            display: true,
                            text: xTitle,
                            color: "#929b92"
                        },
                        ticks: {
                            color: "#929b92"
                        },
                        grid: {
                            color: "rgba(255,255,255,0.06)"
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: "Mean surface temperature (°C)",
                            color: "#929b92"
                        },
                        ticks: {
                            color: "#929b92",
                            callback: value => value + "°C"
                        },
                        grid: {
                            color: "rgba(255,255,255,0.06)"
                        }
                    }
                }
            }
        }
    );
}

document.getElementById("correlation-metric")
    .addEventListener("change", renderCorrelation);

document.getElementById("exclude-coast")
    .addEventListener("change", renderCorrelation);

async function renderHeroDistrictMap() {
    const svg = document.getElementById("hero-district-map");
    if (!svg) return;
    try {
        const geojson = await loadDistrictData();
        const features = geojson.features;
        const polygons = [];
        features.forEach(feature => {
            const geometry = feature.geometry;
            if (!geometry) return;
            if (geometry.type === "Polygon") {
                polygons.push({
                    rings: geometry.coordinates,
                    properties: feature.properties
                });
            }
            if (geometry.type === "MultiPolygon") {
                geometry.coordinates.forEach(polygon => {
                    polygons.push({
                        rings: polygon,
                        properties: feature.properties
                    });
                });
            }
        });
        const longitudeScale = Math.cos(13.7563 * Math.PI / 180);
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        polygons.forEach(polygon => {
            polygon.rings.forEach(ring => {
                ring.forEach(([longitude, latitude]) => {
                    const x = longitude * longitudeScale;
                    const y = latitude;
                    minX = Math.min(minX, x);
                    maxX = Math.max(maxX, x);
                    minY = Math.min(minY, y);
                    maxY = Math.max(maxY, y);
                });
            });
        });
        const size = 600;
        const padding = 25;
        const width = maxX - minX;
        const height = maxY - minY;
        const scale = Math.min(
            (size - padding * 2) / width,
            (size - padding * 2) / height
        );
        const offsetX = (size - width * scale) / 2;
        const offsetY = (size - height * scale) / 2;
        function project(longitude, latitude) {
            return [
                (longitude * longitudeScale - minX) * scale + offsetX,
                (maxY - latitude) * scale + offsetY
            ];
        }
        function heroColor(temperature) {
            if (temperature == null || !Number.isFinite(Number(temperature))) {
                return "#454b45";
            }
            if (temperature < 39) return "#344f55";
            if (temperature < 41) return "#53695b";
            if (temperature < 43) return "#88754a";
            if (temperature < 44) return "#b8894e";
            if (temperature < 45) return "#db934e";
            return "#efad64";
        }
        svg.replaceChildren();
        const fragment = document.createDocumentFragment();
        polygons.forEach(polygon => {
            const path = document.createElementNS(
                "http://www.w3.org/2000/svg",
                "path"
            );
            const pathData = polygon.rings.map(ring => {
                return ring.map((coordinate, index) => {
                    const [x, y] = project(
                        coordinate[0],
                        coordinate[1]
                    );
                    return `${index === 0 ? "M" : "L"}
                            ${x.toFixed(2)}
                            ${y.toFixed(2)}`;
                }).join(" ") + " Z";
            }).join(" ");
            path.setAttribute("d", pathData);
            path.setAttribute("class", "hero-district");
            path.setAttribute("fill-rule", "evenodd");
            path.setAttribute(
                "fill",
                heroColor(polygon.properties.LST_C_mean)
            );
            fragment.appendChild(path);
        });
        svg.appendChild(fragment);
    } catch (error) {
        console.error("Hero map:", error);
    }
}

renderHeroDistrictMap();

const navToggle = document.getElementById("nav-toggle");
const mainNav = document.getElementById("main-nav");
const navLinks = mainNav.querySelectorAll("a");

function closeNavigation() {
    mainNav.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
}

navToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
});

navLinks.forEach(link => {
    link.addEventListener("click", closeNavigation);
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && mainNav.classList.contains("open")) {
        closeNavigation();
        navToggle.focus();
    }
});

document.addEventListener("click", event => {
    if (!event.target.closest(".navbar")) {
        closeNavigation();
    }
});

const navigationSections = Array.from(
    document.querySelectorAll("main > section[id]")
);

function updateActiveNavigation() {
    let current = "overview";
    const offset = document.querySelector(".navbar").offsetHeight + 40;
    navigationSections.forEach(section => {
        if (section.getBoundingClientRect().top <= offset) {
            current = section.id;
        }
    });
    navLinks.forEach(link => {
        const isActive = link.getAttribute("href") === "#" + current;
        link.classList.toggle("active", isActive);
        if (isActive) {
            link.setAttribute("aria-current", "location");
        } else {
            link.removeAttribute("aria-current");
        }
    });
}

let navigationFramePending = false;
window.addEventListener("scroll", () => {
    if (!navigationFramePending) {
        navigationFramePending = true;
        requestAnimationFrame(() => {
            updateActiveNavigation();
            navigationFramePending = false;
        });
    }
}, {passive: true});

window.addEventListener("resize", () => {
    if (window.innerWidth > 800) {
        closeNavigation();
    }
    updateActiveNavigation();
});

updateActiveNavigation();
