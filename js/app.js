const map = L.map("map").setView([13.7563, 100.5018], 10);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

function getColor(temp) {
    if (temp < 39) return "#2563eb";
    if (temp < 41) return "#0d9488";
    if (temp < 43) return "#84cc16";
    if (temp < 44) return "#eab308";
    if (temp < 45) return "#f97316";
    return "#dc2626";
}

function formatValue(value, suffix = "") {
    const number = Number(value);
    return Number.isFinite(number) ? number.toFixed(2) + suffix : "N/A";
}

function getDistrictName(properties) {
    return properties.district || properties.dname_e || properties.dname || "Unknown district";
}

function showDistrict(properties) {
    const name = getDistrictName(properties);
    const info = document.getElementById("district-info");

    info.innerHTML = `
        <h3>${name}</h3>
        <p><strong>Mean daytime surface temperature:</strong>
            ${formatValue(properties.LST_C_mean, " °C")}</p>
        <p><strong>Built-up area:</strong>
            ${formatValue(properties.built_up_pct, "%")}</p>
        <p><strong>Tree cover:</strong>
            ${formatValue(properties.tree_cover_pct, "%")}</p>
        <p><strong>Other vegetation:</strong>
            ${formatValue(properties.other_vegetation_pct, "%")}</p>
        <p><strong>Water:</strong>
            ${formatValue(properties.water_pct, "%")}</p>
        <p><strong>Land-cover classification coverage:</strong>
            ${formatValue(properties.classified_coverage_pct, "%")}</p>
        <p><strong>Mean NDVI:</strong>
            ${formatValue(properties.NDVI_mean)}</p>
    `;
}

function styleDistrict(feature) {
    const temp = Number(feature.properties.LST_C_mean);

    return {
        fillColor: getColor(temp),
        weight: 1,
        opacity: 1,
        color: "#aab0a9",
        fillOpacity: 0.72
    };
}

function addDistrictInteractions(feature, layer) {
    const name = getDistrictName(feature.properties);

    layer.bindTooltip(name, {
        sticky: true
    });

    layer.on("click", function () {
        showDistrict(feature.properties);
    });
}

fetch("data/bangkok_districts_2024.geojson?t=" + Date.now(), {
    cache: "no-store"
})
    .then(response => {
        if (!response.ok) {
            throw new Error("Could not find the GeoJSON file.");
        }
        return response.json();
    })
    .then(data => {
        const districts = L.geoJSON(data, {
            style: styleDistrict,
            onEachFeature: addDistrictInteractions
        }).addTo(map);

        map.fitBounds(districts.getBounds());

        document.getElementById("district-info").innerHTML =
            "<p>Select a district on the map to inspect its data.</p>";
    })
    .catch(error => {
        console.error(error);

        document.getElementById("district-info").innerHTML =
            "<p>Could not load district data. Check that the GeoJSON file exists at <code>data/bangkok_districts_2024.geojson</code>.</p>";
    });

const legend = L.control({ position: "bottomright" });

legend.onAdd = function () {
    const div = L.DomUtil.create("div", "map-legend");

    const ranges = [
        ["#2563eb", "Below 39°C"],
        ["#0d9488", "39–41°C"],
        ["#84cc16", "41–43°C"],
        ["#eab308", "43–44°C"],
        ["#f97316", "44–45°C"],
        ["#dc2626", "45°C and above"]
    ];

    div.innerHTML = "<strong>Mean surface temperature</strong>";

    ranges.forEach(([color, label]) => {
        div.innerHTML += `
            <div>
                <span style="background:${color}"></span>
                ${label}
            </div>
        `;
    });

    return div;
};

legend.addTo(map);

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
                            ata: annual.map(() => metadata.baseline_c),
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
