// Initialize map
let map = L.map('map').setView([40.7128, -74.0060], 13); // Default to New York City

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
    maxZoom: 19
}).addTo(map);

// Sample bus stops data (in a real app, this would come from an API)
const busStops = [
    { id: 1, name: "Central Station", lat: 40.7580, lng: -73.9855, routes: [101, 102, 201] },
    { id: 2, name: "Downtown Terminal", lat: 40.7128, lng: -74.0060, routes: [101, 103, 202] },
    { id: 3, name: "University Square", lat: 40.7505, lng: -73.9934, routes: [102, 201, 203] },
    { id: 4, name: "Shopping Mall", lat: 40.7614, lng: -73.9776, routes: [103, 202, 203] },
    { id: 5, name: "Airport Express", lat: 40.6413, lng: -73.7781, routes: [201, 202] },
    { id: 6, name: "Beach Park", lat: 40.5795, lng: -73.9722, routes: [203] },
    { id: 7, name: "City Hall", lat: 40.7128, lng: -74.0059, routes: [101, 102, 103] },
    { id: 8, name: "Sports Complex", lat: 40.7505, lng: -73.9934, routes: [201, 203] },
    { id: 9, name: "Hospital", lat: 40.7589, lng: -73.9851, routes: [102, 202] },
    { id: 10, name: "Train Station", lat: 40.7527, lng: -73.9772, routes: [101, 201, 202, 203] }
];

// Bus routes data
const busRoutes = {
    101: { name: "Route 101", stops: [1, 2, 7, 10], color: "#FF6B6B" },
    102: { name: "Route 102", stops: [1, 3, 7, 9], color: "#4ECDC4" },
    103: { name: "Route 103", stops: [2, 4, 7], color: "#45B7D1" },
    201: { name: "Route 201", stops: [1, 3, 5, 8, 10], color: "#FFA07A" },
    202: { name: "Route 202", stops: [2, 4, 5, 9, 10], color: "#98D8C8" },
    203: { name: "Route 203", stops: [3, 4, 6, 8, 10], color: "#F7DC6F" }
};

// Map markers
let markers = [];
let routePolyline = null;
let originMarker = null;
let destinationMarker = null;
let selectedOrigin = null;
let selectedDestination = null;

// Initialize bus stop markers on map
function initializeBusStops() {
    busStops.forEach(stop => {
        const marker = L.marker([stop.lat, stop.lng], {
            icon: L.divIcon({
                className: 'bus-stop-marker',
                html: `<div style="background: #667eea; color: white; border-radius: 50%; width: 25px; height: 25px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">🚌</div>`,
                iconSize: [25, 25],
                iconAnchor: [12, 12]
            })
        }).addTo(map);

        marker.bindPopup(`
            <strong>${stop.name}</strong><br>
            Routes: ${stop.routes.join(', ')}
        `);

        marker.on('click', () => {
            if (!selectedOrigin) {
                selectOrigin(stop);
            } else if (!selectedDestination) {
                selectDestination(stop);
            }
        });

        markers.push({ marker, stop });
    });
}

// Select origin
function selectOrigin(stop) {
    selectedOrigin = stop;
    document.getElementById('origin').value = stop.name;
    
    if (originMarker) {
        map.removeLayer(originMarker);
    }
    
    originMarker = L.marker([stop.lat, stop.lng], {
        icon: L.divIcon({
            className: 'origin-marker',
            html: `<div style="background: #4CAF50; color: white; border-radius: 50%; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: bold; border: 3px solid white; box-shadow: 0 3px 8px rgba(0,0,0,0.4);">📍</div>`,
            iconSize: [30, 30],
            iconAnchor: [15, 15]
        })
    }).addTo(map);
    
    map.setView([stop.lat, stop.lng], 13);
    hideSuggestions('origin-suggestions');
}

// Select destination
function selectDestination(stop) {
    selectedDestination = stop;
    document.getElementById('destination').value = stop.name;
    
    if (destinationMarker) {
        map.removeLayer(destinationMarker);
    }
    
    destinationMarker = L.marker([stop.lat, stop.lng], {
        icon: L.divIcon({
            className: 'destination-marker',
            html: `<div style="background: #F44336; color: white; border-radius: 50%; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: bold; border: 3px solid white; box-shadow: 0 3px 8px rgba(0,0,0,0.4);">🎯</div>`,
            iconSize: [30, 30],
            iconAnchor: [15, 15]
    })
    }).addTo(map);
    
    hideSuggestions('destination-suggestions');
}

// Search suggestions
function showSuggestions(inputId, suggestionsId) {
    const input = document.getElementById(inputId);
    const suggestions = document.getElementById(suggestionsId);
    const query = input.value.toLowerCase();
    
    if (query.length < 2) {
        hideSuggestions(suggestionsId);
        return;
    }
    
    const filtered = busStops.filter(stop => 
        stop.name.toLowerCase().includes(query)
    );
    
    suggestions.innerHTML = '';
    
    if (filtered.length === 0) {
        suggestions.innerHTML = '<div class="suggestion-item">No stops found</div>';
    } else {
        filtered.forEach(stop => {
            const item = document.createElement('div');
            item.className = 'suggestion-item';
            item.textContent = stop.name;
            item.onclick = () => {
                if (inputId === 'origin') {
                    selectOrigin(stop);
                } else {
                    selectDestination(stop);
                }
            };
            suggestions.appendChild(item);
        });
    }
    
    suggestions.classList.add('show');
}

function hideSuggestions(suggestionsId) {
    document.getElementById(suggestionsId).classList.remove('show');
}

// Calculate route
function calculateRoute() {
    if (!selectedOrigin || !selectedDestination) {
        alert('Please select both origin and destination');
        return;
    }
    
    if (selectedOrigin.id === selectedDestination.id) {
        alert('Origin and destination cannot be the same');
        return;
    }
    
    const routes = findRoutes(selectedOrigin, selectedDestination);
    displayRoutes(routes);
}

// Find all possible routes
function findRoutes(origin, destination) {
    const routes = [];
    
    // Direct routes
    const directRoutes = origin.routes.filter(route => 
        destination.routes.includes(route)
    );
    
    directRoutes.forEach(routeId => {
        const route = busRoutes[routeId];
        const originIndex = route.stops.indexOf(origin.id);
        const destIndex = route.stops.indexOf(destination.id);
        
        if (originIndex !== -1 && destIndex !== -1) {
            const stops = route.stops.slice(
                Math.min(originIndex, destIndex),
                Math.max(originIndex, destIndex) + 1
            );
            
            routes.push({
                type: 'direct',
                routeId: routeId,
                routeName: route.name,
                stops: stops,
                color: route.color,
                transfers: 0,
                estimatedTime: calculateTime(stops.length),
                distance: calculateDistance(stops)
            });
        }
    });
    
    // Routes with one transfer
    origin.routes.forEach(originRouteId => {
        destination.routes.forEach(destRouteId => {
            if (originRouteId !== destRouteId) {
                const transferStop = findTransferStop(originRouteId, destRouteId);
                if (transferStop) {
                    const originRoute = busRoutes[originRouteId];
                    const destRoute = busRoutes[destRouteId];
                    
                    const originIndex = originRoute.stops.indexOf(origin.id);
                    const transferIndex1 = originRoute.stops.indexOf(transferStop.id);
                    const transferIndex2 = destRoute.stops.indexOf(transferStop.id);
                    const destIndex = destRoute.stops.indexOf(destination.id);
                    
                    if (originIndex !== -1 && transferIndex1 !== -1 && 
                        transferIndex2 !== -1 && destIndex !== -1) {
                        
                        const stops1 = originRoute.stops.slice(
                            Math.min(originIndex, transferIndex1),
                            Math.max(originIndex, transferIndex1) + 1
                        );
                        
                        const stops2 = destRoute.stops.slice(
                            Math.min(transferIndex2, destIndex),
                            Math.max(transferIndex2, destIndex) + 1
                        );
                        
                        routes.push({
                            type: 'transfer',
                            routeId: originRouteId,
                            routeName: originRoute.name,
                            transferRouteId: destRouteId,
                            transferRouteName: destRoute.name,
                            transferStop: transferStop,
                            stops: stops1,
                            stops2: stops2,
                            color: originRoute.color,
                            transferColor: destRoute.color,
                            transfers: 1,
                            estimatedTime: calculateTime(stops1.length + stops2.length, 1),
                            distance: calculateDistance(stops1) + calculateDistance(stops2)
                        });
                    }
                }
            }
        });
    });
    
    // Sort by estimated time
    routes.sort((a, b) => a.estimatedTime - b.estimatedTime);
    
    return routes.slice(0, 5); // Return top 5 routes
}

// Find transfer stop between two routes
function findTransferStop(routeId1, routeId2) {
    const route1 = busRoutes[routeId1];
    const route2 = busRoutes[routeId2];
    
    for (const stopId of route1.stops) {
        if (route2.stops.includes(stopId)) {
            return busStops.find(s => s.id === stopId);
        }
    }
    return null;
}

// Calculate estimated time
function calculateTime(stops, transfers = 0) {
    return stops * 3 + transfers * 5; // 3 minutes per stop, 5 minutes per transfer
}

// Calculate distance (simplified)
function calculateDistance(stops) {
    let distance = 0;
    for (let i = 0; i < stops.length - 1; i++) {
        const stop1 = busStops.find(s => s.id === stops[i]);
        const stop2 = busStops.find(s => s.id === stops[i + 1]);
        if (stop1 && stop2) {
            distance += getDistance(stop1.lat, stop1.lng, stop2.lat, stop2.lng);
        }
    }
    return distance;
}

// Calculate distance between two coordinates (Haversine formula)
function getDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Radius of the Earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

// Display routes
function displayRoutes(routes) {
    const resultsPanel = document.getElementById('results-panel');
    const routesList = document.getElementById('routes-list');
    
    if (routes.length === 0) {
        routesList.innerHTML = '<p style="color: #666; padding: 20px; text-align: center;">No routes found. Please try different locations.</p>';
        resultsPanel.classList.add('show');
        return;
    }
    
    routesList.innerHTML = '';
    
    routes.forEach((route, index) => {
        const routeElement = document.createElement('div');
        routeElement.className = 'route-option';
        routeElement.onclick = () => selectRoute(route, index);
        
        const stopsCount = route.type === 'direct' 
            ? route.stops.length 
            : route.stops.length + route.stops2.length;
        
        routeElement.innerHTML = `
            <div class="route-header">
                <div class="route-title">${route.routeName}${route.transfers > 0 ? ' → ' + route.transferRouteName : ''}</div>
                <div class="route-time">${route.estimatedTime} min</div>
            </div>
            <div class="route-info">
                ${route.transfers === 0 ? 'Direct route' : `${route.transfers} transfer${route.transfers > 1 ? 's' : ''}`} • 
                ${stopsCount} stops • 
                ${route.distance.toFixed(1)} km
            </div>
            ${route.transfers > 0 ? `<div class="route-stops">Transfer at: ${route.transferStop.name}</div>` : ''}
        `;
        
        routesList.appendChild(routeElement);
    });
    
    resultsPanel.classList.add('show');
}

// Select and display route on map
function selectRoute(route, index) {
    // Remove previous selection
    document.querySelectorAll('.route-option').forEach(el => {
        el.classList.remove('selected');
    });
    
    // Mark as selected
    document.querySelectorAll('.route-option')[index].classList.add('selected');
    
    // Clear previous route
    if (routePolyline) {
        map.removeLayer(routePolyline);
    }
    
    // Draw route on map
    const points = [];
    
    if (route.type === 'direct') {
        route.stops.forEach(stopId => {
            const stop = busStops.find(s => s.id === stopId);
            if (stop) {
                points.push([stop.lat, stop.lng]);
            }
        });
    } else {
        // First part of route
        route.stops.forEach(stopId => {
            const stop = busStops.find(s => s.id === stopId);
            if (stop) {
                points.push([stop.lat, stop.lng]);
            }
        });
        
        // Second part of route
        route.stops2.forEach(stopId => {
            const stop = busStops.find(s => s.id === stopId);
            if (stop) {
                points.push([stop.lat, stop.lng]);
            }
        });
    }
    
    if (points.length > 0) {
        routePolyline = L.polyline(points, {
            color: route.color,
            weight: 5,
            opacity: 0.7
        }).addTo(map);
        
        map.fitBounds(routePolyline.getBounds(), { padding: [50, 50] });
    }
    
    // Show route details
    showRouteDetails(route);
}

// Show route details
function showRouteDetails(route) {
    const routeDetails = document.getElementById('route-details');
    const routeInfo = document.getElementById('route-info');
    
    let html = '';
    let stepNumber = 1;
    
    if (route.type === 'direct') {
        route.stops.forEach((stopId, index) => {
            const stop = busStops.find(s => s.id === stopId);
            if (stop) {
                html += `
                    <div class="step-item">
                        <div class="step-icon">${stepNumber}</div>
                        <div class="step-content">
                            <div class="step-title">${stop.name}</div>
                            <div class="step-description">
                                ${index === 0 ? 'Board ' + route.routeName : index === route.stops.length - 1 ? 'Arrive at destination' : 'Continue on ' + route.routeName}
                            </div>
                            ${index < route.stops.length - 1 ? `<div class="step-distance">Next: ${busStops.find(s => s.id === route.stops[index + 1]).name}</div>` : ''}
                        </div>
                    </div>
                `;
                stepNumber++;
            }
        });
    } else {
        // First part
        route.stops.forEach((stopId, index) => {
            const stop = busStops.find(s => s.id === stopId);
            if (stop) {
                html += `
                    <div class="step-item">
                        <div class="step-icon">${stepNumber}</div>
                        <div class="step-content">
                            <div class="step-title">${stop.name}</div>
                            <div class="step-description">
                                ${index === 0 ? 'Board ' + route.routeName : stop.id === route.transferStop.id ? 'Transfer to ' + route.transferRouteName : 'Continue on ' + route.routeName}
                            </div>
                            ${index < route.stops.length - 1 ? `<div class="step-distance">Next: ${busStops.find(s => s.id === route.stops[index + 1]).name}</div>` : ''}
                        </div>
                    </div>
                `;
                stepNumber++;
            }
        });
        
        // Second part
        const startIndex = route.stops2.indexOf(route.transferStop.id);
        route.stops2.slice(startIndex + 1).forEach((stopId, index) => {
            const stop = busStops.find(s => s.id === stopId);
            if (stop) {
                html += `
                    <div class="step-item">
                        <div class="step-icon">${stepNumber}</div>
                        <div class="step-content">
                            <div class="step-title">${stop.name}</div>
                            <div class="step-description">
                                ${index === route.stops2.length - startIndex - 2 ? 'Arrive at destination' : 'Continue on ' + route.transferRouteName}
                            </div>
                            ${index < route.stops2.length - startIndex - 2 ? `<div class="step-distance">Next: ${busStops.find(s => s.id === route.stops2[startIndex + 1 + index + 1]).name}</div>` : ''}
                        </div>
                    </div>
                `;
                stepNumber++;
            }
        });
    }
    
    routeInfo.innerHTML = html;
    routeDetails.classList.add('show');
}

// Event listeners
document.getElementById('origin').addEventListener('input', (e) => {
    showSuggestions('origin', 'origin-suggestions');
});

document.getElementById('destination').addEventListener('input', (e) => {
    showSuggestions('destination', 'destination-suggestions');
});

document.getElementById('origin').addEventListener('blur', () => {
    setTimeout(() => hideSuggestions('origin-suggestions'), 200);
});

document.getElementById('destination').addEventListener('blur', () => {
    setTimeout(() => hideSuggestions('destination-suggestions'), 200);
});

document.getElementById('search-btn').addEventListener('click', calculateRoute);

document.getElementById('swap-btn').addEventListener('click', () => {
    const temp = selectedOrigin;
    selectedOrigin = selectedDestination;
    selectedDestination = temp;
    
    const originInput = document.getElementById('origin');
    const destInput = document.getElementById('destination');
    
    const tempValue = originInput.value;
    originInput.value = destInput.value;
    destInput.value = tempValue;
    
    if (selectedOrigin) {
        selectOrigin(selectedOrigin);
    }
    if (selectedDestination) {
        selectDestination(selectedDestination);
    }
});

document.getElementById('current-location-btn').addEventListener('click', () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            map.setView([lat, lng], 15);
            
            // Find nearest bus stop
            let nearestStop = null;
            let minDistance = Infinity;
            
            busStops.forEach(stop => {
                const distance = getDistance(lat, lng, stop.lat, stop.lng);
                if (distance < minDistance) {
                    minDistance = distance;
                    nearestStop = stop;
                }
            });
            
            if (nearestStop && minDistance < 1) { // Within 1km
                selectOrigin(nearestStop);
            }
        });
    } else {
        alert('Geolocation is not supported by your browser');
    }
});

document.getElementById('clear-route-btn').addEventListener('click', () => {
    selectedOrigin = null;
    selectedDestination = null;
    document.getElementById('origin').value = '';
    document.getElementById('destination').value = '';
    
    if (originMarker) {
        map.removeLayer(originMarker);
        originMarker = null;
    }
    if (destinationMarker) {
        map.removeLayer(destinationMarker);
        destinationMarker = null;
    }
    if (routePolyline) {
        map.removeLayer(routePolyline);
        routePolyline = null;
    }
    
    document.getElementById('results-panel').classList.remove('show');
    document.getElementById('route-details').classList.remove('show');
    
    document.querySelectorAll('.route-option').forEach(el => {
        el.classList.remove('selected');
    });
});

document.getElementById('close-details').addEventListener('click', () => {
    document.getElementById('route-details').classList.remove('show');
});

// Initialize on page load
initializeBusStops();

