
// Minimal Globe.gl setup
document.addEventListener('DOMContentLoaded', function () {
  var container = document.getElementById('globeCanvas');
  if (!container) return;

  // Create globe
  var world = Globe()
    .backgroundColor('#00000000') // transparent
    .showAtmosphere(true)
    .atmosphereColor('#3cf')
    .atmosphereAltitude(0.15)
    .globeImageUrl('https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg')
    .bumpImageUrl('https://unpkg.com/three-globe/example/img/earth-topology.png')
    .pointLat('lat')
    .pointLng('lng')
    .pointAltitude(0.02)
    .pointColor(function () { return 'orange'; })
    .pointsData([]);

  world(container);

  // Auto-rotate controls (simple)
  var controls = world.controls();
  if (controls) {
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.7;
  }

  // Resize handling (basic)
  function fitToParent() {
    var width = container.clientWidth || window.innerWidth;
    var height = container.clientHeight || window.innerHeight;
    world.width(width);
    world.height(height);
  }

  fitToParent();
  window.addEventListener('resize', fitToParent);

  // Simple search → fly to country and drop a marker
  var input = document.getElementById('countryInput');
  var btn = document.getElementById('searchBtn');

  function search() {
    var name = (input && input.value || '').trim();
    if (!name) return;

    // Resolve input as country name only (simple)
    var fields = '?fields=name,capital,latlng,flags,region,population,cca2';
    var byName = 'https://restcountries.com/v3.1/name/' + encodeURIComponent(name) + fields;

    fetch(byName)
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data || !data[0] || !data[0].latlng) return;
        var country = data[0];
        var lat = country.latlng[0];
        var lng = country.latlng[1];
        var countryName = country.name && country.name.common || name;

        // Pin and fly
        world.pointsData([{ lat: lat, lng: lng, name: countryName }]);
        world.pointOfView({ lat: lat, lng: lng, altitude: 1.2 }, 1200);
        if (controls) controls.autoRotate = false;

        // Show result section
        var result = document.getElementById('result-section');
        if (result) result.style.display = 'block';

        // Fetch weather and universities in parallel
        var weatherUrl = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lng + '&current_weather=true';

        // Simple universities lookup: pass country name directly
        var uniPromise = fetch('http://universities.hipolabs.com/search?country=' + encodeURIComponent(countryName))
          .then(function (r) { return r.json(); })
          .catch(function () { return []; });

        return Promise.all([
          fetch(weatherUrl).then(function (r) { return r.json(); }).catch(function () { return {}; }),
          uniPromise,
          Promise.resolve(country)
        ]);
      })
      .then(function (all) {
        if (!all) return;
        var weather = all[0] || {};
        var universities = all[1] || [];
        var country = all[2] || {};

        // Build simple cards
        var countryDiv = document.getElementById('countryData');
        var uniDiv = document.getElementById('universityData');

        if (countryDiv) {
          var flag = country.flags && (country.flags.png || country.flags.svg) || '';
          var nameTxt = country.name && country.name.common || '';
          var capital = country.capital && country.capital[0] || '';
          var region = country.region || '';
          var population = country.population || '';

          var temp = weather && weather.current_weather && weather.current_weather.temperature;
          var wind = weather && weather.current_weather && weather.current_weather.windspeed;

          countryDiv.innerHTML = '' +
            '<div class="info-card" style="min-width:320px;">' +
              '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">' +
                (flag ? '<img src="' + flag + '" alt="flag" style="width:40px;height:28px;border-radius:2px;">' : '') +
                '<h2 style="margin:0;">' + nameTxt + '</h2>' +
              '</div>' +
              '<div>' +
                '<div><strong>Capital:</strong> ' + capital + '</div>' +
                '<div><strong>Region:</strong> ' + region + '</div>' +
                '<div><strong>Population:</strong> ' + population + '</div>' +
                '<div><strong>Weather:</strong> ' + (temp != null ? (temp + '°C') : 'N/A') + (wind != null ? (', Wind ' + wind + ' km/h') : '') + '</div>' +
              '</div>' +
            '</div>';
        }

        if (uniDiv) {
          var items = universities.map(function (u) {
            var link = (u.web_pages && u.web_pages[0]) || '';
            var name = u.name || '';
            return '<li style="margin:4px 0;">' + (link ? '<a href="' + link + '" target="_blank" rel="noopener" style="color:#00bfff;">' + name + '</a>' : name) + '</li>';
          }).join('');

          uniDiv.innerHTML = '' +
            '<div class="info-card">' +
              '<h2>Universities</h2>' +
              (items ? '<ul style="padding-left:18px;margin:0;">' + items + '</ul>' : 'No results') +
            '</div>';
        }
      })
      .catch(function () { /* ignore */ });
  }

  if (btn) btn.addEventListener('click', search);
  if (input) input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') search();
  });
});
