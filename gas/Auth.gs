/**
 * 通行碼驗證與 Session Token 管理
 * 通行碼 SHA-256 雜湊可存放於 ScriptProperties 的 PASSCODE_HASH
 */

function getSecurityPolicy_() {
  var props = PropertiesService.getScriptProperties();
  var passcodeHash = props.getProperty('PASSCODE_HASH') || '';
  return {
    isLocked: Boolean(passcodeHash),
    passcodeHash: passcodeHash,
    maskAddress: props.getProperty('MASK_ADDRESS') !== 'false',
    jitterCoords: props.getProperty('JITTER_COORDS') !== 'false',
    stripPatientName: props.getProperty('STRIP_PATIENT_NAME') !== 'false'
  };
}

function getPublicPolicy_(policy) {
  return {
    isLocked: policy.isLocked,
    maskAddress: policy.maskAddress,
    jitterCoords: policy.jitterCoords,
    stripPatientName: policy.stripPatientName
  };
}

function sha256Hex_(input) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, input, Utilities.Charset.UTF_8);
  return bytes.map(function (b) {
    var v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

function handleAuth_(passcode) {
  var policy = getSecurityPolicy_();
  if (!policy.isLocked) {
    return { ok: true, token: 'PUBLIC', policy: getPublicPolicy_(policy) };
  }
  var inputHash = sha256Hex_(String(passcode || '').trim());
  if (inputHash !== policy.passcodeHash) {
    return { ok: false, error: '通行碼錯誤' };
  }
  var token = Utilities.getUuid();
  CacheService.getScriptCache().put('TOKEN_' + token, 'VALID', 21600); // 6 小時有效
  return { ok: true, token: token, policy: getPublicPolicy_(policy) };
}

function verifySessionToken_(token) {
  var policy = getSecurityPolicy_();
  if (!policy.isLocked) {
    return { ok: true };
  }
  if (!token) {
    return { ok: false, error: '請先輸入內部通行碼' };
  }
  var valid = CacheService.getScriptCache().get('TOKEN_' + token);
  if (!valid) {
    return { ok: false, error: '通行證已過期或無效，請重新驗證' };
  }
  return { ok: true };
}
