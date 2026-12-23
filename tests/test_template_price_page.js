const fs = require('fs');
const os = require('os');
const path = require('path');
const puppeteer = require('puppeteer-core');

const chrome = process.env.CHROME || '/usr/bin/google-chrome';
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'app3-tpl-price-'));
const root = path.join(__dirname, '..', 'templates');
const SENTENCE = 'price not available, try again';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: chrome,
    headless: true,
    userDataDir: profile,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
  });
  try {
    async function open(file, before) {
      const page = await browser.newPage();
      if (before) await page.evaluateOnNewDocument(before);
      await page.evaluateOnNewDocument(() => {
        window.__pay = 0;
        window.ethereum = {
          request: async ({ method }) => {
            if (method === 'eth_sendTransaction') { window.__pay += 1; return '0x' + 'cd'.repeat(32); }
            if (method === 'eth_requestAccounts' || method === 'eth_accounts') return ['0x' + '11'.repeat(20)];
            if (method === 'eth_chainId') return '0x23f0';
            if (method === 'net_version') return '9200';
            if (method === 'eth_call') return '0x' + '0'.repeat(64);
            if (method === 'eth_estimateGas') return '0x5208';
            if (method === 'eth_gasPrice' || method === 'eth_maxPriorityFeePerGas') return '0x1';
            if (method === 'eth_getTransactionReceipt') return { status: '0x1', blockNumber: '0x1' };
            if (method === 'wallet_switchEthereumChain' || method === 'wallet_addEthereumChain') return null;
            return '0x1';
          },
          on() {}, removeListener() {}, removeAllListeners() {},
        };
      });
      await page.setRequestInterception(true);
      page.on('request', (req) => {
        const url = req.url();
        if (url.startsWith('file://') || url.startsWith('data:') || url.includes('cdnjs.cloudflare.com') || url.includes('cdn.jsdelivr.net')) {
          req.continue();
          return;
        }
        req.respond({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: SENTENCE }) }).catch(() => {});
      });
      await page.goto('file://' + path.join(root, file), { waitUntil: 'domcontentloaded', timeout: 30000 });
      return page;
    }

    const jury = await open('lightjury/index.html', () => { window.LIGHTJURY_API = 'http://127.0.0.1/jury'; });
    await jury.waitForFunction('typeof payOneDollar === "function"', { timeout: 20000 });
    const juryRes = await jury.evaluate(async () => {
      await loadConfig();
      CONFIG = { owner_wallet: '0x' + '22'.repeat(20), verdict: { usd: 1, lcai: null } };
      signer = { sendTransaction: async () => { window.__pay += 1; return { hash: '0x1', wait: async () => ({}) }; } };
      let err = '';
      try { await payOneDollar(); } catch (e) { err = String(e && e.message || e); }
      return { amt: document.getElementById('lcaiAmt').textContent, err, pay: window.__pay };
    });
    if (!String(juryRes.err).includes(SENTENCE) || juryRes.pay !== 0) throw new Error('jury ' + JSON.stringify(juryRes));

    const expl = await open('scexplainer/index.html');
    await expl.waitForFunction('typeof purchaseAccess === "function"', { timeout: 20000 });
    const explRes = await expl.evaluate(async () => {
      currentWalletAddress = '0x' + '11'.repeat(20);
      await purchaseAccess();
      return { text: document.getElementById('paymentStatus').textContent, pay: window.__pay };
    });
    if (!String(explRes.text).includes(SENTENCE) || explRes.pay !== 0) throw new Error('explainer ' + JSON.stringify(explRes));

    const studio = await open('lightstudio/index.html');
    await studio.waitForFunction('typeof pay === "function" && typeof songPay === "function"', { timeout: 20000 });
    const studioRes = await studio.evaluate(async () => {
      CFG = { owner_wallet: '0x' + '22'.repeat(20), song: { enabled: true, lcai: null } };
      JOB = { price: { lcai: null } };
      signer = { sendTransaction: async () => { window.__pay += 1; return { wait: async () => ({}) }; } };
      await pay('lcai');
      document.getElementById('songLyrics').value = 'line';
      await songPay('lcai');
      return { pay: window.__pay, body: document.body.innerText };
    });
    if (!String(studioRes.body).includes(SENTENCE) || studioRes.pay !== 0) throw new Error('studio ' + studioRes.pay);

    const weather = await open('lightweather/index.html', () => { window.LIGHTWEATHER_API = 'http://127.0.0.1/weather'; });
    await weather.waitForFunction('typeof showPremiumModal === "function"', { timeout: 20000 });
    const weatherRes = await weather.evaluate(async () => {
      await showPremiumModal();
      premiumWallet = '0x' + '11'.repeat(20);
      await sendPremiumPayment();
      return { price: document.getElementById('premium-price-display').textContent, pay: window.__pay };
    });
    if (!String(weatherRes.price).includes(SENTENCE) || weatherRes.pay !== 0) throw new Error('weather ' + JSON.stringify(weatherRes));

    const binai = await open('binai/index.html', () => { window.BINAI_API = 'http://127.0.0.1/binai'; });
    await binai.waitForFunction('typeof subscribe === "function"', { timeout: 20000 });
    const binaiRes = await binai.evaluate(async () => {
      wallet = '0x' + '11'.repeat(20);
      ensureProviderForPay = async () => true;
      provider = window.ethereum;
      await subscribe();
      return { err: document.getElementById('subErr').textContent, pay: window.__pay };
    });
    if (!String(binaiRes.err).includes(SENTENCE) || binaiRes.pay !== 0) throw new Error('binai ' + JSON.stringify(binaiRes));

    const mint = await open('orcamint/index.html');
    await mint.waitForFunction('typeof createCollection === "function"', { timeout: 20000 });
    const mintRes = await mint.evaluate(async () => {
      S.wallet = '0x' + '11'.repeat(20);
      document.getElementById('colName').value = 'Holiday';
      await createCollection();
      return { col: document.getElementById('colFeeDisplay').textContent, pay: window.__pay };
    });
    if (!String(mintRes.col).includes(SENTENCE) || mintRes.pay !== 0) throw new Error('mint ' + JSON.stringify(mintRes));

    console.log('TEMPLATE PRICE PAGE OK');
  } finally {
    await browser.close();
    fs.rmSync(profile, { recursive: true, force: true });
  }
})().catch((err) => { console.error(err); process.exit(1); });
