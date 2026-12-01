/**
 * Google Sheets 資料讀取與 CacheService 分塊快取
 */

function getSpreadsheet_() {
  var sheetId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (sheetId) {
    return SpreadsheetApp.openById(sheetId);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

function getCasesSheetName_() {
  return PropertiesService.getScriptProperties().getProperty('SHEET_CASES_NAME') || '清洗整合核心資料';
}

function getBranchesSheetName_() {
  return PropertiesService.getScriptProperties().getProperty('SHEET_BRANCHES_NAME') || '分隊駐地對照';
}

function handleMeta_() {
  var policy = getSecurityPolicy_();
  return {
    ok: true,
    isLocked: policy.isLocked,
    policy: getPublicPolicy_(policy),
    casesSheet: getCasesSheetName_(),
    branchesSheet: getBranchesSheetName_(),
    updatedAt: new Date().toISOString()
  };
}

function getCasesFromSheet_(yearFilter) {
  var cacheKey = 'CASES_' + (yearFilter || 'ALL');
  var cached = readChunkedCache_(cacheKey);
  if (cached) {
    cached.cached = true;
    return cached;
  }

  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(getCasesSheetName_());
  if (!sheet) {
    throw new Error('找不到工作表：' + getCasesSheetName_());
  }

  var values = sheet.getDataRange().getDisplayValues();
  if (values.length < 2) {
    return { headers: [], rows: [], cached: false };
  }

  var headers = values[0].map(function (h) { return String(h || '').trim(); });
  var rows = [];

  for (var r = 1; r < values.length; r++) {
    var rowArr = values[r];
    var obj = {};
    var hasValue = false;
    for (var c = 0; c < headers.length; c++) {
      var k = headers[c];
      if (!k) continue;
      var v = rowArr[c] !== undefined ? rowArr[c] : '';
      if (v !== '') hasValue = true;
      obj[k] = v;
    }
    if (!hasValue) continue;

    if (yearFilter && yearFilter !== 'ALL') {
      var y = String(obj['年份'] || obj['西元年'] || '').trim();
      var d = String(obj['標準日期'] || obj['日期_標準'] || obj['日期'] || '').trim();
      if (y && y !== yearFilter) continue;
      if (!y && d && d.indexOf(yearFilter) === -1) continue;
    }
    rows.push(obj);
  }

  var payload = { headers: headers, rows: rows, cached: false };
  writeChunkedCache_(cacheKey, payload, 600);
  return payload;
}

function getBranchesFromSheet_() {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(getBranchesSheetName_());
  if (!sheet) return [];

  var values = sheet.getDataRange().getDisplayValues();
  if (values.length < 2) return [];

  var headers = values[0].map(function (h) { return String(h || '').trim(); });
  var out = [];
  for (var r = 1; r < values.length; r++) {
    var row = {};
    for (var c = 0; c < headers.length; c++) {
      row[headers[c]] = values[r][c];
    }
    var name = row['分隊名稱'] || row['分隊'] || row['單位'] || values[r][0] || '';
    var address = row['駐地地址'] || row['地址'] || row['分隊地址'] || values[r][1] || '';
    if (name) {
      out.push({
        name: String(name).trim(),
        address: String(address).trim(),
        lat: parseFloat(row['緯度'] || row['lat'] || '') || null,
        lng: parseFloat(row['經度'] || row['lng'] || '') || null
      });
    }
  }
  return out;
}

function writeChunkedCache_(key, dataObj, ttlSec) {
  try {
    var json = JSON.stringify(dataObj);
    var chunkSize = 90000;
    var total = Math.ceil(json.length / chunkSize);
    if (total > 20) return; // 避免超過 CacheService 總量限制
    var cache = CacheService.getScriptCache();
    var map = {};
    map[key + '_META'] = String(total);
    for (var i = 0; i < total; i++) {
      map[key + '_' + i] = json.substr(i * chunkSize, chunkSize);
    }
    cache.putAll(map, ttlSec);
  } catch (e) {
    // 快取寫入失敗不影響主流程
  }
}

function readChunkedCache_(key) {
  try {
    var cache = CacheService.getScriptCache();
    var meta = cache.get(key + '_META');
    if (!meta) return null;
    var total = parseInt(meta, 10);
    var keys = [];
    for (var i = 0; i < total; i++) keys.push(key + '_' + i);
    var chunks = cache.getAll(keys);
    var joined = '';
    for (var j = 0; j < total; j++) {
      if (!chunks[key + '_' + j]) return null;
      joined += chunks[key + '_' + j];
    }
    return JSON.parse(joined);
  } catch (e) {
    return null;
  }
}

function clearSheetCache_() {
  CacheService.getScriptCache().remove('CASES_ALL_META');
}
