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
