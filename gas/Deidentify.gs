/**
 * 伺服器端去識別化與敏感欄位過濾
 */

var TAIWAN_ID_REGEX_ = /^[A-Z][12]\d{8}$/i;

function maskAddressServer_(addr) {
  if (!addr) return '';
  var str = String(addr).trim();
  return str
    .replace(/(\d+)\s*號(?:\s*之\s*\d+)?/g, '***號')
    .replace(/(\d+)\s*[-之]\s*\d+\s*號/g, '***號')
    .replace(/(\d+)\s*[樓F]/gi, '**樓');
}

function jitterCoordServer_(lat, lng, seedStr) {
  var h1 = 0;
  var h2 = 0;
  for (var i = 0; i < seedStr.length; i++) {
    var c = seedStr.charCodeAt(i);
    h1 = ((h1 << 5) - h1 + c) | 0;
    h2 = ((h2 << 7) - h2 + c * 3) | 0;
  }
  var dLat = ((Math.abs(h1) % 21) - 10) * 0.000027;
  var dLng = ((Math.abs(h2) % 21) - 10) * 0.000030;
  return {
    lat: Number((lat + dLat).toFixed(6)),
    lng: Number((lng + dLng).toFixed(6))
  };
}

function applyDeidentification_(rows, policy) {
  var sensitiveNameCols = ['患者姓名', '病患姓名', '姓名', '身分證字號', '證號'];
  var addrCols = ['正規化地理編碼地址', '發生地點', '地址', '地點'];

  return rows.map(function (row, idx) {
    var out = {};
    Object.keys(row).forEach(function (key) {
      var val = row[key];

      // 1. 剔除病患姓名與身分證欄位
      if (policy.stripPatientName && sensitiveNameCols.indexOf(key) !== -1) {
        return;
      }

      // 2. 過濾 EMT 欄位中誤殘留的身分證字號
      if (/^EMT\d/i.test(key) && typeof val === 'string' && TAIWAN_ID_REGEX_.test(val.trim())) {
        out[key] = '';
        return;
      }

      // 3. 門牌去識別化遮罩
      if (policy.maskAddress && addrCols.indexOf(key) !== -1 && val) {
        out[key] = maskAddressServer_(val);
        return;
      }

      out[key] = val;
    });

    // 4. 經緯度確定性微幅模糊 (±30m)
    if (policy.jitterCoords) {
      var latKey = out['緯度'] !== undefined ? '緯度' : (out['lat'] !== undefined ? 'lat' : null);
      var lngKey = out['經度'] !== undefined ? '經度' : (out['lng'] !== undefined ? 'lng' : null);
      if (latKey && lngKey) {
        var lat = parseFloat(out[latKey]);
        var lng = parseFloat(out[lngKey]);
        if (!isNaN(lat) && !isNaN(lng)) {
          var j = jitterCoordServer_(lat, lng, String(out['案號'] || idx));
          out[latKey] = j.lat;
          out[lngKey] = j.lng;
        }
      }
    }

    return out;
  });
}
