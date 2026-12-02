import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { AffiliateSignupField, affiliateCodeFromSearch, useAffiliateSignup } from './affiliateSignup';
jest.mock('@/auth/session', () => ({ sessionToken: () => 'isolated-owner-token' }), { virtual: true });
let root, host, referral;
const response = (body, ok = true) => ({ok, json: async () => body});
function Harness({search = '', owner = ''}) {
  referral = useAffiliateSignup('dapuros', affiliateCodeFromSearch(search), owner);
  return <AffiliateSignupField referral={referral} androidProduct="dapuros" />;
}
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  if (!AbortSignal.timeout) AbortSignal.timeout = () => new AbortController().signal;
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); jest.restoreAllMocks(); });
test('no referral does not block the trial, but a failed lookup cannot claim a save', async () => {
  global.fetch = jest.fn().mockResolvedValueOnce(response({available:true,code:null}));
  await act(async () => root.render(<Harness />));
  await act(async () => expect(referral.save('owner-a')).resolves.toBe(true));
  global.fetch = jest.fn().mockResolvedValueOnce(response({error:'unavailable'}, false));
  await act(async () => {root.unmount(); root = createRoot(host); root.render(<Harness />);});
  await act(async () => expect(referral.save('owner-a')).resolves.toBe(false));
});
test('linked codes are validated and stored through the authenticated product API', async () => {
  global.fetch = jest.fn().mockResolvedValue(response({available:true, code:'PROMOTE01'}));
  await act(async () => root.render(<Harness search="?affiliate=promote01" />));
  expect(host.querySelector('input').value).toBe('PROMOTE01');
  await referral.validate();
  await act(async () => expect(referral.save('owner-a')).resolves.toBe(true));
  expect(fetch.mock.calls.at(-1)[0]).toBe('/api/affiliate/signup?product=dapuros');
  expect(fetch.mock.calls.at(-1)[1].headers).toEqual({Authorization:'Bearer isolated-owner-token','X-Affiliate-Code':'PROMOTE01'});
  expect(host.textContent).toContain('tersimpan');
});
test('invalid and unknown codes stop signup validation', async () => {
  global.fetch = jest.fn().mockResolvedValue(response({available:true,code:null}));
  await act(async () => root.render(<Harness />));
  await act(async () => referral.setCode('bad!'));
  await expect(referral.validate()).rejects.toThrow('8–24');
  await act(async () => referral.setCode('UNKNOWN1'));
  await expect(referral.validate()).rejects.toThrow('tidak ditemukan');
});
test('failed saves survive restart for the same owner and never appear for another owner', async () => {
  global.fetch = jest.fn().mockResolvedValueOnce(response({available:true,code:null})).mockRejectedValueOnce(new Error('offline'));
  await act(async () => root.render(<Harness search="?affiliate=PROMOTE01" />));
  await act(async () => expect(referral.save('owner-a')).resolves.toBe(false));
  global.fetch = jest.fn().mockResolvedValue(response({available:true,code:null}));
  await act(async () => {root.unmount(); root = createRoot(host); root.render(<Harness owner="owner-b" />);});
  expect(referral.code).toBe('');
  await act(async () => root.render(<Harness owner="owner-a" />));
  expect(referral.code).toBe('PROMOTE01');
});
test('successful retries clear the local recovery entry and honor the server first referral', async () => {
  global.fetch = jest.fn().mockResolvedValueOnce(response({available:true,code:null})).mockResolvedValueOnce(response({available:true,code:'EARLIER1'}));
  await act(async () => root.render(<Harness search="?affiliate=PROMOTE01" owner="owner-a" />));
  await act(async () => expect(referral.save()).resolves.toBe(true));
  expect(referral.savedCode).toBe('EARLIER1');
  expect(localStorage.getItem('dapuros_affiliate_retry_owner-a')).toBeNull();
});
test('browser handoff has a product-specific Android intent and preserves the code in fallback', async () => {
  jest.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Android Chrome');
  global.fetch = jest.fn().mockResolvedValue(response({available:true,code:'PROMOTE01'}));
  await act(async () => root.render(<Harness />));
  const href = host.querySelector('a').href;
  expect(href).toContain('intent://dagangos.com/dapuros/affiliate-signup/PROMOTE01');
  expect(href).toContain('package=com.dagangos.dapuros');
  expect(href).toContain(encodeURIComponent('https://dagangos.com/dapuros/register?affiliate=PROMOTE01'));
});
test('expired and other-product recovery entries cannot be reused', async () => {
  localStorage.setItem('dapuros_affiliate_retry_owner-a', JSON.stringify({code:'EXPIRED1',expires:Date.now()-1}));
  localStorage.setItem('geraina_affiliate_retry_owner-a', JSON.stringify({code:'GERAINA1',expires:Date.now()+86400000}));
  global.fetch = jest.fn().mockResolvedValue(response({available:true,code:null}));
  await act(async () => root.render(<Harness owner="owner-a" />));
  expect(referral.code).toBe('');
  expect(affiliateCodeFromSearch('?affiliate=%3Cscript%3E')).toBe('');
});
test('a failed initial lookup keeps manual code entry available', async () => {
  global.fetch = jest.fn().mockRejectedValue(new Error('offline'));
  await act(async () => root.render(<Harness />));
  expect(host.querySelector('input[name="affiliate_code"]')).not.toBeNull();
  await act(async () => referral.setCode('PROMOTE01'));
  expect(referral.code).toBe('PROMOTE01');
});
test('a different link on the same mounted page updates the code', async () => {
  global.fetch = jest.fn().mockResolvedValue(response({available:true,code:null}));
  await act(async () => root.render(<Harness search="?affiliate=PROMOTE01" />));
  await act(async () => root.render(<Harness search="?affiliate=OTHER123" />));
  expect(host.querySelector('input').value).toBe('OTHER123');
});
test('removing a linked code allows trial signup without saving the cookie referral', async () => {
  global.fetch = jest.fn().mockResolvedValue(response({available:true,code:'PROMOTE01'}));
  await act(async () => root.render(<Harness search="?affiliate=PROMOTE01" />));
  await act(async () => referral.setCode(''));
  await act(async () => expect(referral.save('owner-a')).resolves.toBe(true));
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(host.querySelector('input').value).toBe('');
});
