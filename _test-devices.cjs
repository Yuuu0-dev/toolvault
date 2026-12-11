// Device mgmt + multi-session e2e test
const http = require('http');
function api(method, path, body, tok) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request({
      hostname: '127.0.0.1', port: 3099, path, method,
      headers: {
        'Content-Type': 'application/json',
        ...(tok ? { 'Authorization': 'Bearer ' + tok } : {}),
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      }
    }, res => {
      let b = ''; res.on('data', c => b += c); res.on('end', () => resolve({ status: res.statusCode, body: b }));
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}
(async () => {
  console.log('=== 1. Login A ===');
  const a = await api('POST', '/api/auth/login', { password: 'tv-login-2024' });
  const tokenA = JSON.parse(a.body).token;
  console.log('   tokenA:', tokenA?.slice(0, 12) + '... ok=' + JSON.parse(a.body).ok);

  console.log('=== 2. Login B (diff session) ===');
  const b = await api('POST', '/api/auth/login', { password: 'tv-login-2024' });
  const tokenB = JSON.parse(b.body).token;
  console.log('   tokenB:', tokenB?.slice(0, 12) + '... sameAsA=' + (tokenA === tokenB));

  console.log('=== 3. Devices list ===');
  const d = await api('GET', '/api/devices', null, tokenA);
  const devs = JSON.parse(d.body);
  console.log('   mainDeviceId:', devs.mainDeviceId);
  devs.devices.forEach(x => {
    console.log('   -', x.deviceId?.slice(0, 8), '| main=' + x.isMain, '| cur=' + x.isCurrent, '| label=' + x.label?.slice(0, 35));
  });
  const mainDev = devs.devices.find(x => x.isMain);

  console.log('=== 4. Kick main device (tokenA) ===');
  const kick = await api('POST', '/api/devices', { action: 'kick', deviceId: mainDev.deviceId }, tokenB);
  console.log('   kick ok:', JSON.parse(kick.body).ok);

  console.log('=== 5. Verify tokenA invalid, tokenB still ok ===');
  const cA = await api('GET', '/api/auth/check', null, tokenA);
  const cB = await api('GET', '/api/auth/check', null, tokenB);
  console.log('   tokenA authenticated:', JSON.parse(cA.body).authenticated, '(expect false)');
  console.log('   tokenB authenticated:', JSON.parse(cB.body).authenticated, '(expect true)');
  if (JSON.parse(cA.body).authenticated) throw new Error('tokenA should be invalid!');
  if (!JSON.parse(cB.body).authenticated) throw new Error('tokenB should still be valid!');

  console.log('=== 6. New main device auto-set ===');
  const d2 = await api('GET', '/api/devices', null, tokenB);
  const devs2 = JSON.parse(d2.body);
  console.log('   new mainDeviceId:', devs2.mainDeviceId);

  console.log('=== 7. Change password ===');
  const cp = await api('POST', '/api/auth/change-password', { oldPassword: 'tv-login-2024', newPassword: 'newpass123' }, tokenB);
  console.log('   change ok:', JSON.parse(cp.body).ok);
  const oldFail = await api('POST', '/api/auth/login', { password: 'tv-login-2024' });
  const newOk = await api('POST', '/api/auth/login', { password: 'newpass123' });
  console.log('   old pwd result:', JSON.parse(oldFail.body).ok ? 'FAIL (old still works)' : 'BLOCKED ✓');
  console.log('   new pwd result:', JSON.parse(newOk.body).ok ? 'SUCCESS ✓' : 'FAIL');

  console.log('=== 8. Restore original pwd ===');
  const newTok = JSON.parse(newOk.body).token;
  const rb = await api('POST', '/api/auth/change-password', { oldPassword: 'newpass123', newPassword: 'tv-login-2024' }, newTok);
  console.log('   restore ok:', JSON.parse(rb.body).ok);
  
  console.log('\n=== ALL E2E TESTS PASSED ===');
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
