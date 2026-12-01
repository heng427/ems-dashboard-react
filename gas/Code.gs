/**
 * EMS Dashboard Google Apps Script Web App 入口
 * 支援 action: meta, auth, cases, branches
 */

function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    var action = params.action || 'meta';

    if (action === 'meta') {
      return jsonResponse_(handleMeta_());
    }

    // 驗證 Token（若系統有設定通行碼）
    var authCheck = verifySessionToken_(params.token || '');
    if (!authCheck.ok) {
      return jsonResponse_({ ok: false, error: authCheck.error || 'UNAUTHORIZED' });
    }

    if (action === 'cases') {
      var year = params.year || 'ALL';
      var result = getCasesFromSheet_(year);
      var policy = getSecurityPolicy_();
      var sanitized = applyDeidentification_(result.rows, policy);
      return jsonResponse_({
        ok: true,
        count: sanitized.length,
        headers: result.headers,
        rows: sanitized,
        policy: getPublicPolicy_(policy),
        cached: result.cached
      });
    }

    if (action === 'branches') {
      return jsonResponse_({
        ok: true,
        branches: getBranchesFromSheet_()
      });
    }

    return jsonResponse_({ ok: false, error: 'UNKNOWN_ACTION' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function doPost(e) {
  try {
    var body = {};
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    }
    var action = body.action || '';

    if (action === 'auth') {
      return jsonResponse_(handleAuth_(body.passcode || ''));
    }

    if (action === 'clearCache') {
      var authCheck = verifySessionToken_(body.token || '');
      if (!authCheck.ok) {
        return jsonResponse_({ ok: false, error: 'UNAUTHORIZED' });
      }
      clearSheetCache_();
      return jsonResponse_({ ok: true, message: '快取已清除' });
    }

    return jsonResponse_({ ok: false, error: 'UNKNOWN_POST_ACTION' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
