/* 
打开活动页面自动注入console，需要手动执行脚本

[rewrite_local]
*/

const $ = new Env('网页助手', { noLog: true });
$.domain = $request.url.match(/https?:\/\/([^\/]+)/)[1];

// 判断是否是wasm，如果是wasm则直接done
if (isWasmLike($request, $response)) {
  $.done({});
}

let notCache = $.getData('id77_notCache') == 1 || false;
let editDomClass = $.getData('id77_editDomClass');
const clicker_off_zIndex = $.getData('id77_clicker_off_zIndex') || 10001;
const clicker_frequency = $.getData('id77_clicker_frequency') || 10;

function randomInteger(min, max) {
  // now rand is from  (min-0.5) to (max+0.5)
  let rand = min - 0.5 + Math.random() * (max - min + 1);
  return Math.round(rand);
}

let prefix = randomInteger(777, 7777);

let html = $response.body || '';

// console.log(`html:${html}`);
let modifiedHeaders = { ...$response.headers };
if (modifiedHeaders['Content-Security-Policy'])
  delete modifiedHeaders['Content-Security-Policy'];
if (modifiedHeaders['content-security-policy'])
  delete modifiedHeaders['content-security-policy'];
if (modifiedHeaders['X-XSS-Protection'])
  delete modifiedHeaders['X-XSS-Protection'];
if (modifiedHeaders['x-xss-protection'])
  delete modifiedHeaders['x-xss-protection'];

let key = 'Set-Cookie';
let cookies = $response.headers[key];
if (!cookies) {
  key = 'set-cookie';
  cookies = $response.headers[key];
}
if (cookies) {
  cookies = cookies
    .replace(/HttpOnly/gi, '')
    .replace(/(Expires=.+?),/gi, '$1@')
    .split(', ');

  let _key = key;
  cookies.forEach((ck, i) => {
    // 利用空格设置多个 set-cookie
    _key += ' ';
    modifiedHeaders[_key] = ck.replace(/@/g, ',');
  });
}

if (notCache) {
  modifiedHeaders['Cache-Control'] = 'no-cache';
  modifiedHeaders[' Cache-Control'] = 'private';
}

// hook CryptoJS 生成数据 的逻辑
html = html.replace(
  /(\.(Hmac[A-Z]+\d+)\([^,]+,([^\)]+)\)([^,;]*)([,;]))/g,
  '$1console.log("$2 密钥：", $3)$5',
);

if (
  /(\.(Hmac[A-Z]+\d+)\([^,]+,([^\)]+)\)([^,;\}]*)([,;]))/.test(html) &&
  !html.includes('</head>')
) {
  $.done({ headers: modifiedHeaders, body: html });
}

if (!html.includes('</head>')) {
  $.done({ headers: modifiedHeaders });
}

const charset = (
  $response?.body?.match(/charset=("|')(.+?)("|')/)?.[2] || ''
)?.toLowerCase();

const contentType =
  modifiedHeaders['Content-Type'] || modifiedHeaders['content-type'] || '';
// 避免修改内容后 原gb2312乱码，另外需要删除html的mete
if (
  charset &&
  !/utf\-?8/.test(charset) &&
  !/utf\-?8/.test(contentType.toLowerCase()) &&
  $response.bodyBytes
) {
  // console.log($.toStr($response.bodyBytes));
  console.log(`html编码：${charset}\nContent-Type：${contentType}`);
  const decoder = new TextDecoder(charset);
  const bytes = new Uint8Array($response.bodyBytes);
  const text = decoder.decode(bytes);

  if (/div/.test(text)) html = text;

  // console.log(`test: ${/div/.test(text)}`);
  // console.log(html);
}

// html = html.replace(/<!--[\s\S]*?-->/g, '');

// 去除html原有vconsole script标签
html = html.replace(/<script[^<]*vconsole(\.min)?\.js.*?<\/script>/gi, '');

try {
  let tools = ``;
  tools =
    `
    <div id="_${prefix}_id77_btns">
      <div id="_${prefix}_bottom"><div id="clicker" class="_${prefix}_id77_btn _${prefix}_id77_hide"></div><div id="open_url" class="_${prefix}_id77_btn _${prefix}_id77_hide"></div>` +
    `<div id="reload" class="_${prefix}_id77_btn _${prefix}_id77_hide" onclick="location.reload()"></div>` +
    `<div id="id77_clear" class="_${prefix}_id77_btn _${prefix}_id77_hide" onclick="_${prefix}_id77_clearData()"></div></div></div>`;

  let copyObject = `<script ignore>
    // 复制一份
    if(window.localStorage) {
      window.localStorageCopy = window.localStorage
    }
    if(window.sessionStorage) {
      window.sessionStorageCopy = window.sessionStorage
    }
    const _${prefix}_id77_Map = Map;
  </script>`;

  // Hook CryptoJS 对称加密/解密/哈希/HMAC（移植自 0xsdeo/AntiDebug_Breaker Hook_CryptoJS.js，无需油猴环境）
  let cryptoHookScript = `<script ignore>
  (function () {
    let _id77_hook_time = 0;
    let _id77_pending_plain = null; // 共享明文，由 SerializableCipher.encrypt wrapper 设置，apply hook 读取
    const _id77_modeMap = new WeakMap(); // mode 对象 → 可读名称
    const _id77_padMap  = new WeakMap(); // padding 对象 → 可读名称
    function _id77_getModeName(o) { return o && _id77_modeMap.get(o) || null; }
    function _id77_getPadName(o)  { return o && _id77_padMap.get(o)  || null; }
    function _id77_hasEncryptProp(obj) {
      const props = ['ciphertext','key','iv','algorithm','mode','padding','blockSize','formatter'];
      if (!obj || typeof obj !== 'object') return false;
      for (const p of props) { if (!(p in obj)) return false; }
      return true;
    }
    function _id77_hasDecryptProp(obj) {
      const props = ['sigBytes','words'];
      if (!obj || typeof obj !== 'object') return false;
      for (const p of props) { if (!(p in obj)) return false; }
      return true;
    }
    function _id77_getSigBytes(size) {
      return ({8:'64bits',16:'128bits',24:'192bits',32:'256bits'})[size] || '未获取到';
    }
    function _id77_hex2utf8(hex) {
      try {
        const bytes = new Uint8Array(hex.match(/../g).map(h => parseInt(h, 16)));
        const s = new TextDecoder('utf-8', {fatal: true}).decode(bytes);
        return s;
      } catch(e) { return null; }
    }
    const _id77_temp_apply = Function.prototype.apply;
    Function.prototype.apply = function () {
      // CryptoJS 对称加密
      if (arguments.length === 2 && arguments[0] && arguments[1] &&
          typeof arguments[1] === 'object' && arguments[1].length === 1 &&
          _id77_hasEncryptProp(arguments[1][0])) {
        if (Object.hasOwn(arguments[0], '$super') && Object.hasOwn(arguments[1], 'callee')) {
          if (this.toString().indexOf('function()') !== -1 ||
              /^\\s*function(?:\\s*\\*)?\\s+[A-Za-z_$][\\w$]*\\s*\\([^)]*\\)\\s*\\{/.test(this.toString()) ||
              /^\\s*function\\s*\\(\\s*\\)\\s*\\{/.test(this.toString())) {
            console.log(...arguments);
            const enc = arguments[0].$super.toString.call(arguments[1][0]);
            console.log('对称加密后的密文：', enc !== '[object Object]' ? enc : '请自行对上方对象调用toString()');
            if (_id77_pending_plain !== null) console.log('对称加密前明文：', _id77_pending_plain);
            const key = arguments[1][0]['key'].toString();
            console.log('对称加密Hex key：', key !== '[object Object]' ? key : '请自行对上方对象调用toString()');
            if (key !== '[object Object]') { const _ku = _id77_hex2utf8(key); if (_ku) console.log('对称加密UTF-8 key：', _ku); }
            const iv = arguments[1][0]['iv'];
            if (iv) {
              const ivStr = iv.toString();
              console.log('对称加密Hex iv：', ivStr !== '[object Object]' ? ivStr : '请自行对上方对象调用toString()');
              if (ivStr !== '[object Object]') { const _iu = _id77_hex2utf8(ivStr); if (_iu) console.log('对称加密UTF-8 iv：', _iu); }
            } else { console.log('对称加密时未用到iv'); }
            if (arguments[1][0]['padding']) {
              const _pn = _id77_getPadName(arguments[1][0]['padding']);
              console.log('对称加密时的填充模式：', _pn || arguments[1][0]['padding']);
            }
            if (arguments[1][0]['mode'] && Object.hasOwn(arguments[1][0]['mode'], 'Encryptor')) {
              const _mn = _id77_getModeName(arguments[1][0]['mode']);
              console.log('对称加密时的运算模式：', _mn || arguments[1][0]['mode']['Encryptor']['processBlock']);
            }
            if (arguments[1][0]['key'] && Object.hasOwn(arguments[1][0]['key'], 'sigBytes'))
              console.log('对称加密时的密钥长度：', _id77_getSigBytes(arguments[1][0]['key']['sigBytes']));
            console.log('%c---------------------------------------------------------------------', 'color:green;');
          } else {
            console.groupCollapsed('如果上方正常输出了对称加密的key、iv等加密参数可忽略本条信息。');
            console.log(...arguments);
            console.log('对称加密：由于一些必要因素导致未能输出key、iv等加密参数，请自行使用上方打印的对象进行toString调用输出key、iv等加密参数。');
            console.log('%c---------------------------------------------------------------------', 'color:green;');
            console.groupEnd();
          }
        }
      // CryptoJS 对称解密
      } else if (arguments.length === 2 && arguments[0] && arguments[1] &&
          typeof arguments[1] === 'object' && arguments[1].length === 3 &&
          _id77_hasDecryptProp(arguments[1][1])) {
        if (Object.hasOwn(arguments[0], '$super') && Object.hasOwn(arguments[1], 'callee')) {
          if (this.toString().indexOf('function()') === -1 && arguments[1][0] === 2) {
            console.log(...arguments);
            const key = arguments[1][1].toString();
            console.log('对称解密Hex key：', key !== '[object Object]' ? key : '请自行对上方对象调用toString()');
            if (key !== '[object Object]') { const _ku = _id77_hex2utf8(key); if (_ku) console.log('对称解密UTF-8 key：', _ku); }
            if (Object.hasOwn(arguments[1][2], 'iv') && arguments[1][2]['iv']) {
              const iv = arguments[1][2]['iv'].toString();
              console.log('对称解密Hex iv：', iv !== '[object Object]' ? iv : '请自行对上方对象调用toString()');
              if (iv !== '[object Object]') { const _iu = _id77_hex2utf8(iv); if (_iu) console.log('对称解密UTF-8 iv：', _iu); }
            } else { console.log('对称解密时未用到iv'); }
            if (Object.hasOwn(arguments[1][2], 'padding') && arguments[1][2]['padding']) {
              const _pn = _id77_getPadName(arguments[1][2]['padding']);
              console.log('对称解密时的填充模式：', _pn || arguments[1][2]['padding']);
            }
            if (Object.hasOwn(arguments[1][2], 'mode') && arguments[1][2]['mode']) {
              const _mn = _id77_getModeName(arguments[1][2]['mode']);
              console.log('对称解密时的运算模式：', _mn || arguments[1][2]['mode']['Encryptor']['processBlock']);
            }
            if (_id77_hook_time === 0) {
              console.log('可使用 https://github.com/0xsdeo/Fuzz_Crypto_Algorithms 进行fuzz加解密参数');
              _id77_hook_time++;
            }
            console.log('%c---------------------------------------------------------------------', 'color:green;');
          }
        }
      // CryptoJS 哈希 / HMAC
      } else if (arguments.length === 2 && arguments[0] && arguments[1] &&
          typeof arguments[0] === 'object' && typeof arguments[1] === 'object') {
        if (arguments[0].__proto__ &&
            Object.hasOwn(arguments[0].__proto__, '$super') &&
            Object.hasOwn(arguments[0].__proto__, '_doFinalize') &&
            arguments[0].__proto__.__proto__ &&
            Object.hasOwn(arguments[0].__proto__.__proto__, 'finalize')) {
          if (arguments[0].__proto__.__proto__.finalize.toString().indexOf('哈希/HMAC') === -1) {
            const _id77_tmp_fin = arguments[0].__proto__.__proto__.finalize;
            arguments[0].__proto__.__proto__.finalize = function () {
              if (!Object.hasOwn(this, 'init')) {
                const hash = _id77_tmp_fin.call(this, ...arguments);
                console.log('哈希/HMAC 加密 原始数据：', ...arguments);
                // console.log('哈希/HMAC 加密 密文：', hash.toString());
                // console.log('哈希/HMAC 加密 密文长度：', hash.toString().length);
                console.log('%c---------------------------------------------------------------------', 'color:green;');
                return hash;
              }
              return _id77_tmp_fin.call(this, ...arguments);
            };
          }
        }
      }
      // 使用 Reflect.apply 避免触发被 hook 的 Function.prototype.call
      return Reflect.apply(_id77_temp_apply, this, arguments);
    };

    // Hook CryptoJS SerializableCipher / PasswordBasedCipher 以捕获加密前明文和解密后明文
    // 同时暴露到 window 供 encryptHookScript（webpack 模块检测）复用
    window._id77_hookCryptoJSMethods = function(CJS) {
      if (!CJS || !CJS.lib || CJS.lib._id77_patched) return;
      CJS.lib._id77_patched = true;
      // 填充 mode / padding 名称映射表
      try {
        if (CJS.mode) for (const n of Object.keys(CJS.mode)) { if (CJS.mode[n] && typeof CJS.mode[n] === 'object') _id77_modeMap.set(CJS.mode[n], n); }
        if (CJS.pad)  for (const n of Object.keys(CJS.pad))  { if (CJS.pad[n]  && typeof CJS.pad[n]  === 'object') _id77_padMap.set(CJS.pad[n],   n); }
      } catch(e) {}
      function _toPlain(msg) {
        if (typeof msg === 'string') return msg;
        if (msg && msg.words) {
          try { return msg.toString(CJS.enc.Utf8); } catch(e) { return msg.toString(); }
        }
        return String(msg);
      }
      function _wrapEnc(orig, label) {
        return function(cipher, message, keyOrPass, cfg) {
          const plain = _toPlain(message);
          _id77_pending_plain = plain;
          let result;
          try { result = Reflect.apply(orig, this, arguments); } finally { _id77_pending_plain = null; }
          return result;
        };
      }
      function _wrapDec(orig, label) {
        return function(cipher, ciphertext, keyOrPass, cfg) {
          const result = Reflect.apply(orig, this, arguments);
          try {
            console.log(label + '解密后明文：', result.toString(CJS.enc.Utf8));
            console.log('%c---------------------------------------------------------------------', 'color:green;');
          } catch(e) {}
          return result;
        };
      }
      try {
        const SC = CJS.lib.SerializableCipher;
        const PBC = CJS.lib.PasswordBasedCipher;
        if (SC) { SC.encrypt = _wrapEnc(SC.encrypt, 'CryptoJS '); SC.decrypt = _wrapDec(SC.decrypt, 'CryptoJS '); }
        if (PBC) { PBC.encrypt = _wrapEnc(PBC.encrypt, 'CryptoJS(PBC) '); PBC.decrypt = _wrapDec(PBC.decrypt, 'CryptoJS(PBC) '); }
      } catch(e) {}
      // Hook CryptoJS.algo.HMAC._init 捕获 HMAC 密钥
      try {
        const _hmac = CJS.algo && CJS.algo.HMAC;
        const _hmacInitKey = _hmac && (_hmac._init ? '_init' : (_hmac.init ? 'init' : null));
        if (_hmac && _hmacInitKey && !_hmac._id77_hmac_patched) {
          _hmac._id77_hmac_patched = true;
          const _origHmacInit = _hmac[_hmacInitKey];
          _hmac[_hmacInitKey] = function(hasher, key) {
            try {
              // 识别具体算法名（HmacMD5 / HmacSHA1 / HmacSHA256 ...）
              let algoName = 'HMAC';
              try {
                const algos = CJS.algo;
                for (const n of Object.keys(algos)) {
                  if (algos[n] === hasher || (typeof hasher === 'function' && algos[n] === hasher)) {
                    algoName = 'Hmac' + n; break;
                  }
                }
                // hasher 可能是实例的 constructor
                if (algoName === 'HMAC' && hasher && hasher.algorithmName) algoName = 'Hmac' + hasher.algorithmName;
              } catch(e) {}
              let keyHex = null, keyUtf8 = null, keyRaw = key;
              if (typeof key === 'string') {
                keyUtf8 = key;
              } else if (key && key.words) {
                keyHex = key.toString();
                try { keyUtf8 = key.toString(CJS.enc.Utf8); } catch(e) {}
              }
              // console.log(algoName + ' 密钥（原始）：', keyRaw);
              if (keyHex) console.log(algoName + ' 密钥（Hex）：', keyHex);
              if (keyUtf8 && keyUtf8 !== keyHex) console.log(algoName + ' 密钥（UTF-8）：', keyUtf8);
              // 打印调用栈，定位调用 CryptoJS.HmacXXX 的函数
              try {
                const _stack = new Error().stack || '';
                const _lines = _stack.split('\\n').slice(1); // 去掉 Error 行本身
                console.log(algoName + ' 调用栈：\\n' + _lines.join('\\n'));
              } catch(e) {}
            } catch(e) {}
            return Reflect.apply(_origHmacInit, this, arguments);
          };
          // 保留 prototype 链：部分构建使用 \`new HMAC.init()\` 模式，
          // init.prototype = HMAC，替换后必须还原，否则 this.reset 找不到
          _hmac[_hmacInitKey].prototype = _origHmacInit.prototype;
        }
      } catch(e) {}
    };
    // 监视 window.CryptoJS（CDN 全局引入方式）
    (function() {
      let _cv = window.CryptoJS;
      if (_cv) { try { window._id77_hookCryptoJSMethods(_cv); } catch(e) {} }
      try {
        Object.defineProperty(window, 'CryptoJS', {
          configurable: true, enumerable: true,
          get() { return _cv; },
          set(v) { _cv = v; try { window._id77_hookCryptoJSMethods(v); } catch(e) {} }
        });
      } catch(e) {}
    })();
  })();
  </script>`;

  // Hook JSEncrypt(RSA) + SMcrypto(SM2/SM3/SM4)（移植自 0xsdeo/AntiDebug_Breaker Hook_JSEncrypt_SMcrypto.js，无需油猴环境）
  let encryptHookScript = `<script ignore>
  (function () {
    // hex -> base64
    const _id77_b64c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    function _id77_hex2b64(t) {
      let e, i, r = "";
      for (e = 0; e + 3 <= t.length; e += 3)
        i = parseInt(t.substring(e, e + 3), 16),
          r += _id77_b64c.charAt(i >> 6) + _id77_b64c.charAt(63 & i);
      e + 1 === t.length ? (i = parseInt(t.substring(e, e + 1), 16), r += _id77_b64c.charAt(i << 2))
        : e + 2 === t.length && (i = parseInt(t.substring(e, e + 2), 16),
          r += _id77_b64c.charAt(i >> 2) + _id77_b64c.charAt((3 & i) << 4));
      while ((3 & r.length) > 0) r += "=";
      return r;
    }

    // JSEncrypt RSA 特征检测
    function _id77_hasRSAProp(obj) {
      const props = ['constructor','getPrivateBaseKey','getPrivateBaseKeyB64','getPrivateKey',
        'getPublicBaseKey','getPublicBaseKeyB64','getPublicKey','parseKey','parsePropertiesFrom'];
      if (!obj || typeof obj !== 'object') return false;
      for (const p of props) { if (!(p in obj)) return false; }
      return true;
    }

    // SM2 特征检测
    function _id77_hasSM2Prop(obj) {
      const props = ['doDecrypt','doEncrypt','doSignature','doVerifySignature','generateKeyPairHex','getPoint'];
      if (!obj || typeof obj !== 'object') return false;
      for (const p of props) { if (!(p in obj)) return false; }
      return true;
    }

    // SM4 加密测试（用已知输入/输出验证）
    function _id77_sm4EncTest(fn) {
      try {
        return fn("123456","0123456789abcdeffedcba9876543210",{mode:'cbc',iv:"000102030405060708090a0b0c0d0e0f",cipherType:'hex'});
      } catch(e) { return false; }
    }
    function _id77_sm4DecTest(fn) {
      try {
        return fn("1b96f27b7f523118539b416810c91d4d","0123456789abcdeffedcba9876543210",{mode:'cbc',iv:"000102030405060708090a0b0c0d0e0f",cipherType:'hex'});
      } catch(e) { return false; }
    }
    function _id77_sm3Test(fn) {
      try { return fn("123456"); } catch(e) { return false; }
    }

    // SM2/SM3/SM4 原始函数引用
    let _id77_raw_sm2enc, _id77_raw_sm2dec, _id77_raw_sm4enc, _id77_raw_sm4dec, _id77_raw_sm3;
    // 已处理过的 exports 对象缓存，避免重复 hook 和重复 SM4 测试
    const _id77_hooked = new WeakSet();

    function _id77_my_sm2enc() {
      const r = Reflect.apply(_id77_raw_sm2enc, this, arguments);
      console.log("SM2 加密明文:", arguments[0]);
      console.log("SM2 加密公钥:", arguments[1]);
      console.log("SM2 加密密文:", r);
      return r;
    }
    function _id77_my_sm2dec() {
      const r = Reflect.apply(_id77_raw_sm2dec, this, arguments);
      console.log("SM2 解密密文:", arguments[0]);
      console.log("SM2 解密私钥:", arguments[1]);
      console.log("SM2 解密明文:", r);
      return r;
    }
    function _id77_my_sm4enc() {
      const r = Reflect.apply(_id77_raw_sm4enc, this, arguments);
      console.log("SM4 加密明文:", arguments[0]);
      console.log("SM4 加密key:", arguments[1]);
      if (arguments[2] && typeof arguments[2] === 'object') {
        if (arguments[2].cipherType) console.log("SM4 加密数据格式:", arguments[2].cipherType);
        if (arguments[2].iv) console.log("SM4 加密iv:", arguments[2].iv);
        if (arguments[2].mode) console.log("SM4 加密模式:", arguments[2].mode);
      }
      console.log("SM4 加密密文：", r);
      return r;
    }
    function _id77_my_sm4dec() {
      const r = Reflect.apply(_id77_raw_sm4dec, this, arguments);
      console.log("SM4 解密密文:", arguments[0]);
      console.log("SM4 解密key:", arguments[1]);
      if (arguments[2] && typeof arguments[2] === 'object') {
        if (arguments[2].cipherType) console.log("SM4 解密数据格式:", arguments[2].cipherType);
        if (arguments[2].iv) console.log("SM4 解密iv:", arguments[2].iv);
        if (arguments[2].mode) console.log("SM4 解密模式:", arguments[2].mode);
      }
      console.log("SM4 解密明文：", r);
      return r;
    }
    function _id77_my_sm3() {
      const r = Reflect.apply(_id77_raw_sm3, this, arguments);
      console.log("SM3 加密明文：", arguments[0]);
      console.log("SM3 加密密文：", r);
      return r;
    }

    const _id77_temp_call = Function.prototype.call;
    Function.prototype.call = function () {
      // JSEncrypt RSA hook
      if (arguments.length === 1 && arguments[0] && arguments[0].__proto__ &&
          typeof arguments[0].__proto__ === 'object' && _id77_hasRSAProp(arguments[0].__proto__)) {
        if ('__proto__' in arguments[0].__proto__ && arguments[0].__proto__.__proto__ &&
            Object.hasOwn(arguments[0].__proto__.__proto__, 'encrypt') &&
            Object.hasOwn(arguments[0].__proto__.__proto__, 'decrypt')) {
          if (arguments[0].__proto__.__proto__.encrypt.toString().indexOf('RSA加密') === -1) {
            const _tmp_enc = arguments[0].__proto__.__proto__.encrypt;
            arguments[0].__proto__.__proto__.encrypt = function () {
              const enc = _tmp_enc.bind(this, ...arguments)();
              console.log("RSA 公钥：\\n", this.getPublicKey());
              console.log("RSA加密 原始数据：", ...arguments);
              console.log("RSA加密 Base64 密文：", _id77_hex2b64(enc));
              console.log('%c---------------------------------------------------------------------', 'color:green;');
              return enc;
            };
          }
          if (arguments[0].__proto__.__proto__.decrypt.toString().indexOf('RSA解密') === -1) {
            const _tmp_dec = arguments[0].__proto__.__proto__.decrypt;
            arguments[0].__proto__.__proto__.decrypt = function () {
              const dec = _tmp_dec.bind(this, ...arguments)();
              console.log("RSA 私钥：\\n", this.getPrivateKey());
              console.log("RSA解密 Base64 原始数据：", _id77_hex2b64(...arguments));
              console.log("RSA解密 明文：", dec);
              console.log('%c---------------------------------------------------------------------', 'color:green;');
              return dec;
            };
          }
        }
      }

      const _id77_result = Reflect.apply(_id77_temp_call, this, arguments);

      // SMcrypto webpack 模块 hook（SM2/SM3/SM4）
      if (arguments.length === 4 && arguments[1]?.exports) {
        const exp = arguments[1].exports;
        // 跳过已处理过的模块对象（防重复 hook、避免重复 SM4 测试开销）
        if (exp && typeof exp === 'object' && !_id77_hooked.has(exp)) {
          let matched = false;
          if (exp.doEncrypt && exp.doEncrypt !== _id77_my_sm2enc && _id77_hasSM2Prop(exp)) {
            _id77_raw_sm2enc = exp.doEncrypt; exp.doEncrypt = _id77_my_sm2enc; matched = true;
          }
          if (exp.doDecrypt && exp.doDecrypt !== _id77_my_sm2dec && _id77_hasSM2Prop(exp)) {
            _id77_raw_sm2dec = exp.doDecrypt; exp.doDecrypt = _id77_my_sm2dec; matched = true;
          }
          if (exp.encrypt && exp.encrypt !== _id77_my_sm4enc && _id77_sm4EncTest(exp.encrypt) === "1b96f27b7f523118539b416810c91d4d") {
            _id77_raw_sm4enc = exp.encrypt; exp.encrypt = _id77_my_sm4enc; matched = true;
          }
          if (exp.decrypt && exp.decrypt !== _id77_my_sm4dec && _id77_sm4DecTest(exp.decrypt) === "123456") {
            _id77_raw_sm4dec = exp.decrypt; exp.decrypt = _id77_my_sm4dec; matched = true;
          }
          if (matched) _id77_hooked.add(exp);
        }
        if (typeof exp === 'function' && exp !== _id77_my_sm3 && exp.toString().includes('invalid mode') &&
            _id77_sm3Test(exp) === "207cf410532f92a47dee245ce9b11ff71f578ebd763eb3bbea44ebd043d018fb") {
          _id77_raw_sm3 = exp; arguments[1].exports = _id77_my_sm3;
        }
        // CryptoJS webpack 模块检测（通过 window._id77_hookCryptoJSMethods 复用明文 hook）
        if (exp && typeof exp === 'object' && !_id77_hooked.has(exp) &&
            exp.lib && exp.enc && (exp.AES || exp.SHA256 || (exp.lib && exp.lib.Cipher))) {
          try { window._id77_hookCryptoJSMethods && window._id77_hookCryptoJSMethods(exp); } catch(e) {}
          _id77_hooked.add(exp);
        }
      }

      return _id77_result;
    };
  })();
  </script>`;

  let clickerDom = `<div id="id77_clicker" style="position: fixed; bottom: 0; width: 100%; display: none;">
    <div
      class="id77_clicker_header"
      style="
        background: #f2f2f2;
        padding: 10px;
        text-align: center;
        font-weight: bold;
        border-top: 1px solid #c5c5c5;
        border-bottom: 1px solid #c5c5c5;
        border-radius: 5px 5px 0 0;
      "
    >
      Id77 Clicker
    </div>
    <div
      class="id77_clicker_close"
      style="
        position: absolute;
        top: 0px;
        text-align: center;
        padding: 10px;
        right: 0;
        font-weight: bold;
        color: #2e85ed;
      "
    >
      完成
    </div>
    <div class="id77_clicker_main">
      <div class="id77_clicker_add">+</div>
      <div style="overflow: hidden">
        <p>频率（每秒点击次数）</p>
        <input type="number" id="id77_clicker_frequency_text" value="${clicker_frequency}"/>
        <input
          type="range"
          id="id77_clicker_frequency"
          name="volume"
          value="${clicker_frequency}"
          min="1"
          max="60"
        />
      </div>
      <div style="overflow: hidden">
        <p>结束条件</p>
        <input id="id77_clicker_conditionValue" value="86400" type="number" />
        <select id="id77_clicker_condition" name="type">
          <option selected="selected" value="time">持续时间(秒)</option>
          <option value="count">总次数</option>
        </select>
      </div>
      <div id="id77_timer" style="overflow: hidden">
        <p>定时执行</p>
        <input
          class="id77_float"
          type="checkbox"
          id="id77_clicker_timerFlag"
          name="timer"
        />
        <label class="id77_float" for="id77_clicker_timerFlag"
          >启用定时器</label
        >
        <input class="id77_float" id="id77_clicker_timerTime" type="time" />
        <input
          id="id77_clicker_timerBeforehandTime"
          class="id77_float"
          type="number"
          placeholder="可提前0-1000"
          min="0"
          max="1000"
          value="70"
        />
      </div>
      <div>
        <p>坐标系</p>
        <input
          type="radio"
          id="coordinate1"
          name="coordinate"
          value="1"
          checked
        />
        <label for="coordinate1">局部</label>
        <input type="radio" id="coordinate2" name="coordinate" value="2" />
        <label for="coordinate2">全局</label>
      </div>
    </div>
  </div>`;

  let selectionDecodeScript = `<script ignore>
  (function () {
    /* ── 工具函数 ── */
    function _sd_isTimestamp(s) {
      // \\d 在模板字符串中需要双反斜杠才能注入正确的 \d 正则
      return /^\\d{10}$/.test(s) || /^\\d{13}$/.test(s);
    }
    function _sd_tsToDate(s) {
      const ms = s.length === 10 ? +s * 1000 : +s;
      const d = new Date(ms);
      if (isNaN(d)) return null;
      const pad = n => String(n).padStart(2, '0');
      return d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate())
        + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    }
    function _sd_isBase64(s) {
      if (s.length < 8) return false;
      const t = s.replace(/=+$/, '');
      return /^[A-Za-z0-9+/_-]+$/.test(t) && t.length % 4 !== 1;
    }
    function _sd_decodeBase64(s) {
      try {
        const b = s.replace(/-/g, '+').replace(/_/g, '/');
        const decoded = decodeURIComponent(Array.from(atob(b)).map(c => '%' + c.charCodeAt(0).toString(16).padStart(2,'0')).join(''));
        return decoded !== s ? decoded : null;
      } catch(e) { return null; }
    }
    function _sd_isJWT(s) {
      // 三段 base64url，以 . 分隔，header 解码后含 "alg" 字段
      return /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/.test(s);
    }
    function _sd_decodeJWTPart(part) {
      try {
        const b = part.replace(/-/g, '+').replace(/_/g, '/');
        const padded = b + '==='.slice((b.length + 3) % 4);
        const json = decodeURIComponent(Array.from(atob(padded)).map(c => '%' + c.charCodeAt(0).toString(16).padStart(2,'0')).join(''));
        return JSON.stringify(JSON.parse(json), null, 2);
      } catch(e) { return null; }
    }
    function _sd_decodeJWT(s) {
      const parts = s.split('.');
      const header  = _sd_decodeJWTPart(parts[0]);
      const payload = _sd_decodeJWTPart(parts[1]);
      if (!header || !payload) return null;
      // 校验 header 含 alg 字段
      try { if (!JSON.parse(header).alg) return null; } catch(e) { return null; }
      return 'Header:\\n' + header + '\\n\\nPayload:\\n' + payload + '\\n\\nSignature:\\n' + parts[2];
    }
    function _sd_isUnicode(s) {
      // \\\\u → 注入代码中为 \\u → 正则匹配字面反斜杠+u
      return /\\\\u[0-9a-fA-F]{4}/.test(s);
    }
    function _sd_decodeUnicode(s) {
      try {
        return s.replace(/\\\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
      } catch(e) { return null; }
    }
    function _sd_isUrlEncoded(s) {
      return /%[0-9a-fA-F]{2}/.test(s);
    }
    function _sd_decodeUrl(s) {
      try { return decodeURIComponent(s); } catch(e) { return null; }
    }
    function _sd_detect(raw) {
      const s = raw.trim();
      if (!s) return null;
      const results = [];
      if (_sd_isTimestamp(s)) {
        const t = _sd_tsToDate(s);
        if (t) results.push({ label: '时间戳', value: t });
      }
      if (_sd_isJWT(s)) {
        const j = _sd_decodeJWT(s);
        if (j) results.push({ label: 'JWT', value: j });
      }
      if (_sd_isUnicode(s)) {
        const u = _sd_decodeUnicode(s);
        if (u && u !== s) results.push({ label: 'Unicode', value: u });
      }
      if (_sd_isUrlEncoded(s)) {
        const u = _sd_decodeUrl(s);
        if (u && u !== s) results.push({ label: 'URL解码', value: u });
      }
      if (_sd_isBase64(s) && !_sd_isJWT(s)) {
        const b = _sd_decodeBase64(s);
        if (b) results.push({ label: 'Base64', value: b });
      }
      return results.length ? results : null;
    }

    /* ── 转化按钮 ── */
    let _sd_btn = null, _sd_btnHideTimer = null;
    function _sd_removeBtn() {
      clearTimeout(_sd_btnHideTimer);
      if (_sd_btn) { _sd_btn.remove(); _sd_btn = null; }
    }
    function _sd_showBtn(results, rect) {
      _sd_removeBtn();
      const btn = document.createElement('div');
      const top  = rect ? Math.min(rect.bottom + 8, window.innerHeight - 40) : window.innerHeight / 2;
      const left = rect ? Math.max(8, Math.min(rect.left + rect.width / 2 - 24, window.innerWidth - 60)) : 20;
      btn.style.cssText = [
        'position:fixed', 'z-index:2147483647',
        'top:' + top + 'px', 'left:' + left + 'px',
        'background:#89b4fa', 'color:#1e1e2e',
        'border-radius:6px', 'padding:5px 14px',
        'font-size:13px', 'cursor:pointer',
        'box-shadow:0 2px 8px rgba(0,0,0,.5)',
        'user-select:none', '-webkit-user-select:none',
        'font-family:sans-serif', 'white-space:nowrap'
      ].join(';');
      btn.textContent = '转化';
      btn._sd_results = results;
      btn.addEventListener('pointerdown', function(e) {
        e.stopPropagation(); e.preventDefault();
        const r = this._sd_results;
        _sd_removeBtn();
        // 清除选区
        try { window.getSelection && window.getSelection().removeAllRanges(); } catch(e2) {}
        _sd_showPopup(r);
      });
      document.body.appendChild(btn);
      _sd_btn = btn;
    }

    /* ── 结果浮层（只能通过关闭按钮关闭）── */
    let _sd_popup = null;
    function _sd_removePopup() {
      if (_sd_popup) { _sd_popup.remove(); _sd_popup = null; }
    }
    function _sd_showPopup(items) {
      _sd_removePopup();
      const el = document.createElement('div');
      el.style.cssText = [
        'position:fixed', 'top:50%', 'left:50%',
        'transform:translate(-50%,-50%)',
        'z-index:2147483647',
        'background:#1e1e2e', 'color:#cdd6f4',
        'border-radius:12px', 'padding:16px 18px 10px',
        'box-shadow:0 8px 32px rgba(0,0,0,.6)',
        'width:max-content', 'min-width:260px', 'max-width:85vw',
        'height:auto', 'max-height:77vh',
        'display:flex', 'flex-direction:column',
        'box-sizing:border-box',
        'font-size:14px', 'line-height:1.6',
        'font-family:monospace'
      ].join(';');
      const header = document.createElement('div');
      header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-shrink:0';
      const title = document.createElement('span');
      title.textContent = '转化结果';
      title.style.cssText = 'color:#89b4fa;font-size:13px;font-family:sans-serif';
      const close = document.createElement('div');
      close.textContent = '×';
      close.style.cssText = 'cursor:pointer;font-size:22px;color:#a6adc8;line-height:1;padding:0 4px;font-family:sans-serif';
      close.onclick = _sd_removePopup;
      header.appendChild(title);
      header.appendChild(close);
      el.appendChild(header);
      // 可滚动内容区，自动填满剩余高度
      const body = document.createElement('div');
      body.style.cssText = 'flex:1;overflow-y:auto;min-height:0';
      items.forEach(function(item) {
        const row = document.createElement('div');
        row.style.cssText = 'margin-bottom:12px';
        const tag = document.createElement('div');
        tag.textContent = item.label + '：';
        tag.style.cssText = 'color:#89b4fa;font-size:12px;margin-bottom:4px;font-family:sans-serif';
        row.appendChild(tag);
        const val = document.createElement('div');
        val.textContent = item.value;
        val.title = '点击复制';
        val.style.cssText = [
          'background:#313244', 'border-radius:6px',
          'padding:8px 10px', 'cursor:pointer',
          'color:#a6e3a1', 'word-break:break-all',
          'white-space:pre-wrap'
        ].join(';');
        val.onclick = function() {
          navigator.clipboard && navigator.clipboard.writeText(item.value).then(function() {
            val.style.background = '#45475a';
            setTimeout(function() { val.style.background = '#313244'; }, 600);
          });
        };
        row.appendChild(val);
        body.appendChild(row);
      });
      el.appendChild(body);
      document.body.appendChild(el);
      _sd_popup = el;
    }

    /* ── 事件监听 ── */
    let _sd_selTimer = null;
    document.addEventListener('selectionchange', function () {
      clearTimeout(_sd_selTimer);
      _sd_selTimer = setTimeout(function () {
        if (_sd_popup) return; // 结果面板打开时不处理选区变化
        const sel = window.getSelection();
        const text = sel ? sel.toString() : '';
        if (!text.trim()) {
          // 延迟移除按钮，避免系统弹出菜单短暂清空选区
          _sd_btnHideTimer = setTimeout(_sd_removeBtn, 600);
          return;
        }
        clearTimeout(_sd_btnHideTimer);
        const results = _sd_detect(text);
        if (results) {
          let rect = null;
          try { if (sel.rangeCount > 0) rect = sel.getRangeAt(0).getBoundingClientRect(); } catch(e) {}
          _sd_showBtn(results, rect);
        } else {
          _sd_removeBtn();
        }
      }, 300);
    });
  })();
  <\/script>`;

  let scriptDoms = `<script ignore>
    (function() {
      window.VConsole = undefined;
      window.vConsole = undefined;
      window._${prefix}_id77_init_called = false;

      function safeInitVConsole() {
        if (window.VConsole && !window.vConsole) {
          // window.vConsole = new window.VConsole();
          if (typeof window._${prefix}_id77_init === 'function' && !window._${prefix}_id77_init_called) {
            window._${prefix}_id77_init();
            window._${prefix}_id77_init_called = true;
          }
        } else if (!window.VConsole) {
          // 等待vConsole脚本加载
          setTimeout(safeInitVConsole, 100);
        }
      }

      function injectVConsole() {
        if (!window.vConsole && !window.VConsole) {
          var script = document.createElement('script');
          script.src = 'https://unpkg.com/vconsole@3.14.7/dist/vconsole.min.js?v=id77';
          script.onload = safeInitVConsole;
          if (document.body) {
            document.body.appendChild(script);
          } else {
            window.addEventListener('DOMContentLoaded', function() {
              document.body.appendChild(script);
            });
          }
        } else {
          safeInitVConsole();
        }
      }

      injectVConsole();

      window.addEventListener('hashchange', function () {
        const vConsoleInstance =
          window._${prefix}_id77_vConsole || window.vConsole;

        // 销毁旧实例
        if (vConsoleInstance && typeof vConsoleInstance.destroy === 'function') {
          try {
            vConsoleInstance.destroy();
          } catch (error) {
            console.warn('销毁 vConsole 失败：', error);
          }
        }

        // 清空实例引用，但保留 window.VConsole 构造函数
        window._${prefix}_id77_vConsole = null;
        window.vConsole = null;
        window._${prefix}_id77_init_called = false;

        // 删除旧按钮，避免重新初始化后出现重复 ID
        const oldBtns = document.getElementById('_${prefix}_id77_btns');
        if (oldBtns) {
          oldBtns.remove();
        }

        // 构造函数还在，会直接重新初始化，不需要重新下载脚本
        setTimeout(injectVConsole, 300);
      });
    })();

    (function () {
      function removeCapture(root) {
        if (!root) return;

        // 处理 root 自身就是 input 的情况
        if (
          root.nodeType === 1 &&
          root.matches('input[capture]')
        ) {
          root.removeAttribute('capture');
        }

        // 处理 root 下面的 input
        if (root.querySelectorAll) {
          root.querySelectorAll('input[capture]').forEach(function (input) {
            input.removeAttribute('capture');
          });
        }
      }

      // 清理当前已经存在的输入框
      removeCapture(document);

      // 处理后续解析或 JS 动态创建的输入框
      const observer = new MutationObserver(function (mutations) {
        mutations.forEach(function (mutation) {
          if (mutation.type === 'attributes') {
            removeCapture(mutation.target);
            return;
          }

          mutation.addedNodes.forEach(function (node) {
            if (node.nodeType === 1) {
              removeCapture(node);
            }
          });
        });
      });

      observer.observe(document, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['capture'],
      });
    })();
  </script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/js-cookie/3.0.5/js.cookie.min.js?v=id77" ignore></script>`;

  let mitmContent = `<style>`;
  mitmContent += `
    :root {
      --sat: env(safe-area-inset-top);
      --sar: env(safe-area-inset-right);
      --sab: env(safe-area-inset-bottom);
      --sal: env(safe-area-inset-left);
    }
    div#__vconsole{
        display: block;
    }
    body > a {
        display: inline-block !important;
    }
    .vc-tab._${prefix}_id77_hide {
      display: none !important;
    }
    * {
      -webkit-user-select: auto !important;
      user-select: auto !important;
    }
    #clicker {
      top: 0;
      background: url(data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBzdGFuZGFsb25lPSJubyI/PjwhRE9DVFlQRSBzdmcgUFVCTElDICItLy9XM0MvL0RURCBTVkcgMS4xLy9FTiIgImh0dHA6Ly93d3cudzMub3JnL0dyYXBoaWNzL1NWRy8xLjEvRFREL3N2ZzExLmR0ZCI+PHN2ZyB0PSIxNjgxODg0MTU4NjEyIiBjbGFzcz0iaWNvbiIgdmlld0JveD0iMCAwIDEwMjQgMTAyNCIgdmVyc2lvbj0iMS4xIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHAtaWQ9IjE4ODEiIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iNzIiIGhlaWdodD0iNzIiPjxwYXRoIGQ9Ik0zMDMuODcyIDM1MS4yNTMzMzNjMjEuMDc3MzMzLTYxLjAxMzMzMyA4OS43MjgtODggMTUzLjE5NDY2Ny02MC4zNzMzMzNsNDA1LjA1NiAxNzYuMjM0NjY3YTE0MC4zMDkzMzMgMTQwLjMwOTMzMyAwIDAgMSA3NC4yNCA3Ny4xNDEzMzNjMjUuMDI0IDY0LjM2MjY2Ny01LjAzNDY2NyAxMzEuNDEzMzMzLTY3LjA5MzMzNCAxNDkuNzgxMzMzbC0xMjEuMzg2NjY2IDM1Ljk2OC00OS42NjQgMTQ1LjQyOTMzNGExMDQuMTcwNjY3IDEwNC4xNzA2NjcgMCAwIDEtNjEuMTYyNjY3IDYzLjkzNmwtOC44NTMzMzMgMy4wMjkzMzNjLTYyLjE4NjY2NyAxOC4yNjEzMzMtMTMyLjY5MzMzMy0xOS4xNzg2NjctMTU3LjYxMDY2Ny04My42MDUzMzNMMzA2LjQxMDY2NyA0MzQuMzQ2NjY3YTEyMC45ODEzMzMgMTIwLjk4MTMzMyAwIDAgMS0yLjU2LTgzLjExNDY2N3ogbTgwLjk2LTI3NC4yODI2NjZjMTA5LjA1NiAwIDIwOCA1OS40OTg2NjcgMjYyLjc4NCAxNTQuMjRhNDcuOTU3MzMzIDQ3Ljk1NzMzMyAwIDAgMS04My4wMjkzMzMgNDhjLTM3Ljk3MzMzMy02NS42MjEzMzMtMTA1LjYtMTA2LjM2OC0xNzkuNzU0NjY3LTEwNi4zNjgtMTE1LjYyNjY2NyAwLTIxMC4xMzMzMzMgOTguMzY4LTIxMC4xMzMzMzMgMjIwLjY1MDY2NiAwIDY4Ljg0MjY2NyAzMC4xNDQgMTMyLjIwMjY2NyA4MC42MTg2NjYgMTczLjc2YTQ3Ljk1NzMzMyA0Ny45NTczMzMgMCAwIDEtNjAuOTcwNjY2IDc0LjAyNjY2N2MtNzIuNTMzMzMzLTU5LjczMzMzMy0xMTUuNTQxMzMzLTE1MC4xODY2NjctMTE1LjU0MTMzNC0yNDcuNzg2NjY3IDAtMTc0LjM3ODY2NyAxMzYuNTc2LTMxNi41MjI2NjcgMzA2LjAyNjY2Ny0zMTYuNTIyNjY2eiIgZmlsbD0iIzExOTZkYiIgcC1pZD0iMTg4MiI+PC9wYXRoPjwvc3ZnPg==) #FFF no-repeat 0.3571em/1.88em;
    }
    #open_url {
      top: 3em;
      background: url(data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBzdGFuZGFsb25lPSJubyI/PjwhRE9DVFlQRSBzdmcgUFVCTElDICItLy9XM0MvL0RURCBTVkcgMS4xLy9FTiIgImh0dHA6Ly93d3cudzMub3JnL0dyYXBoaWNzL1NWRy8xLjEvRFREL3N2ZzExLmR0ZCI+PHN2ZyB0PSIxNjcyMDI0OTU1NzcxIiBjbGFzcz0iaWNvbiIgdmlld0JveD0iMCAwIDEwMjQgMTAyNCIgdmVyc2lvbj0iMS4xIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHAtaWQ9Ijk0ODkiIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iMTYiIGhlaWdodD0iMTYiPjxwYXRoIGQ9Ik02NjQuNTc2IDg5Ni40MjY2NjdsMTA4LjU4NjY2Ny0xMDguNTg2NjY3aC0zMDEuMDEzMzM0di01OS43MzMzMzNoMzAxLjY1MzMzNGwtMTA5LjIyNjY2Ny0xMDkuMjI2NjY3IDQyLjI0LTQyLjI0IDE4MC45OTIgMTgxLjAzNDY2N0w3MDYuODE2IDkzOC42NjY2Njd6TTQ3MS44OTMzMzMgOTM4LjY2NjY2N0gyMDAuMTQ5MzMzYTYzLjYxNiA2My42MTYgMCAwIDEtMjQuOTE3MzMzLTUuMDM0NjY3IDY0IDY0IDAgMCAxLTEwLjg4LTUuODg4IDY0LjI5ODY2NyA2NC4yOTg2NjcgMCAwIDEtOS40NzItNy44MDggNjQuODk2IDY0Ljg5NiAwIDAgMS03LjgwOC05LjQ3MiA2NCA2NCAwIDAgMS01Ljg4OC0xMC44OCA2My42NTg2NjcgNjMuNjU4NjY3IDAgMCAxLTUuMDM0NjY3LTI0LjkxNzMzM3YtNzI1LjMzMzMzNGE2My42NTg2NjcgNjMuNjU4NjY3IDAgMCAxIDUuMDM0NjY3LTI0LjkxNzMzMyA2NCA2NCAwIDAgMSA1Ljg4OC0xMC44OCA2NC4zODQgNjQuMzg0IDAgMCAxIDcuODA4LTkuNDcyIDY0IDY0IDAgMCAxIDkuNDcyLTcuODA4IDY0IDY0IDAgMCAxIDEwLjg4LTUuODg4QTYzLjYxNiA2My42MTYgMCAwIDEgMjAwLjE0OTMzMyA4NS4zMzMzMzNoNDA1LjMzMzMzNGwyMTMuMzMzMzMzIDIxMy4zMzMzMzR2MjM0LjY2NjY2NmgtNTkuNzMzMzMzVjM4NGgtMjM4LjkzMzMzNFYxNDUuMDY2NjY3aC0zMjQuMjY2NjY2djczMy44NjY2NjZoMjc2LjAxMDY2NlY5MzguNjY2NjY3eiBtMTA3Ljk4OTMzNC02MTQuNGgxNzkuMnYtMC43NjhsLTE3OS4yLTE3OS4yIDAuNzY4IDAuNzY4aC0wLjc2OHoiIHAtaWQ9Ijk0OTAiIGZpbGw9IiMxMjk2ZGIiPjwvcGF0aD48L3N2Zz4=) #FFF no-repeat 0.3571em/1.88em;
    }
    #reload {
      top: 6em;
      background: url(data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBzdGFuZGFsb25lPSJubyI/PjwhRE9DVFlQRSBzdmcgUFVCTElDICItLy9XM0MvL0RURCBTVkcgMS4xLy9FTiIgImh0dHA6Ly93d3cudzMub3JnL0dyYXBoaWNzL1NWRy8xLjEvRFREL3N2ZzExLmR0ZCI+PHN2ZyB0PSIxNjgwNzU0MTA2MjQwIiBjbGFzcz0iaWNvbiIgdmlld0JveD0iMCAwIDEwMjQgMTAyNCIgdmVyc2lvbj0iMS4xIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHAtaWQ9Ijc4MTAiIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB3aWR0aD0iMTYiIGhlaWdodD0iMTYiPjxwYXRoIGQ9Ik05NTAuMzcxMDcyIDUzMi43OTU2MjlsLTg0LjM5ODIwMi04NC4zOTMwODVjLTYuMTAxOTc1LTYuMDk2ODU4LTE0LjA5Mzk5Ni05LjE0NTI4Ny0yMi4wODcwNDEtOS4xNDMyNDEtNy45OTUwOTEtMC4wMDEwMjMtMTUuOTg4MTM2IDMuMDQ3NDA2LTIyLjA3OTg3OCA5LjE0ODM1N2wtODQuNTE5OTc1IDg0LjUzMDIwOWMtMTIuMjAwODggMTIuMTk1NzYzLTEyLjIwMDg4IDMxLjk3MTE1NiAwIDQ0LjE3MTAxMiA2LjA5OTkyOCA2LjA5NDgxMiAxNC4wOTE5NSA5LjE0NTI4NyAyMi4wODI5NDggOS4xNDUyODdzMTUuOTkzMjUzLTMuMDUwNDc2IDIyLjA4Mjk0OC05LjE1MDQwNGwzMy4xNzE0OTQtMzMuMTc1NTg3Yy0xNi4wMTk4NTkgMTc1LjMzMDIxNC0xNjMuODEzOTI2IDMxMy4xNDUtMzQzLjI1MDY2OCAzMTMuMTQ1LTE5MC4wOTY1MjMgMC0zNDQuNzQ5ODEyLTE1NC42NTMyODktMzQ0Ljc0OTgxMi0zNDQuNzQ5ODEyczE1NC42NTMyODktMzQ0Ljc1NDkyOCAzNDQuNzQ5ODEyLTM0NC43NTQ5MjhjOTIuMDg0MjU1IDAgMTc4LjY1ODAwNiAzNS44NTk3MTkgMjQzLjc3OTE2NiAxMDAuOTc1NzYyIDEyLjIwMDg4IDEyLjIwMDg4IDMxLjk2NjAzOSAxMi4yMDA4OCA0NC4xNjY5MTkgMCAxMi4yMDA4OC0xMi4xOTU3NjMgMTIuMjAwODgtMzEuOTcxMTU2IDAtNDQuMTY2OTE5LTc2LjkxNDc2NC03Ni45MTk4OC0xNzkuMTc2ODIyLTExOS4yNzY1Ny0yODcuOTQ2MDg1LTExOS4yNzY1Ny0yMjQuNTQzMDU2IDAtNDA3LjIxNzUzOSAxODIuNjc5NTk5LTQwNy4yMTc1MzkgNDA3LjIyMjY1NSAwIDIyNC41Mzc5MzkgMTgyLjY3NDQ4MyA0MDcuMjE3NTM5IDQwNy4yMTc1MzkgNDA3LjIxNzUzOSAyMTIuNjA0MTQyIDAgMzg3LjU3NDE1My0xNjMuODAwNjIzIDQwNS41OTE1MDUtMzcxLjgwODA3NGwyOS4yMzk5NTEgMjkuMjM4OTI4YzYuMDk5OTI4IDYuMDk0ODEyIDE0LjA5MTk1IDkuMTQ1Mjg3IDIyLjA4Mjk0OCA5LjE0NTI4NyA3Ljk5MDk5OCAwIDE1Ljk4MzAyLTMuMDUwNDc2IDIyLjA4Mjk0OC05LjE1MDQwNEM5NjIuNTcxOTUyIDU2NC43NzA4NzcgOTYyLjU3MTk1MiA1NDQuOTk1NDg1IDk1MC4zNzEwNzIgNTMyLjc5NTYyOXoiIGZpbGw9IiMxMTk2ZGIiIHAtaWQ9Ijc4MTEiPjwvcGF0aD48cGF0aCBkPSJNNDExLjI0NDI0OCA0MjkuMDk5OTE4bDIyLjA4Mjk0OC0yMi4wODI5NDhjMTIuMjAwODgtMTIuMTk1NzYzIDEyLjIwMDg4LTMxLjk3MTE1NiAwLTQ0LjE2NjkxOS0xMi4yMDA4OC0xMi4yMDA4OC0zMS45NjYwMzktMTIuMjAwODgtNDQuMTY2OTE5IDBsLTIyLjA4Mjk0OCAyMi4wODI5NDhjLTEyLjIwMDg4IDEyLjE5NTc2My0xMi4yMDA4OCAzMS45NzExNTYgMCA0NC4xNjY5MTkgNi4wOTk5MjggNi4wOTk5MjggMTQuMDkxOTUgOS4xNTA0MDQgMjIuMDgyOTQ4IDkuMTUwNDA0UzQwNS4xNDMyOTcgNDM1LjE5OTg0NyA0MTEuMjQ0MjQ4IDQyOS4wOTk5MTh6IiBmaWxsPSIjMTE5NmRiIiBwLWlkPSI3ODEyIj48L3BhdGg+PHBhdGggZD0iTTU2NS44NDYzNzIgNTM5LjUzNjE0NmwtMjIuMDgyOTQ4IDIyLjA4Mjk0OGMtMTIuMjAwODggMTIuMTk1NzYzLTEyLjIwMDg4IDMxLjk3MTE1NiAwIDQ0LjE2NjkxOSA2LjA5OTkyOCA2LjA5OTkyOCAxNC4wOTE5NSA5LjE1MDQwNCAyMi4wODI5NDggOS4xNTA0MDRzMTUuOTgzMDItMy4wNTA0NzYgMjIuMDgyOTQ4LTkuMTUwNDA0bDIyLjA4Mjk0OC0yMi4wODI5NDhjMTIuMjAwODgtMTIuMTk1NzYzIDEyLjIwMDg4LTMxLjk3MTE1NiAwLTQ0LjE2NTg5NkM1OTcuODEyNDExIDUyNy4zMzUyNjcgNTc4LjA0NzI1MiA1MjcuMzM1MjY3IDU2NS44NDYzNzIgNTM5LjUzNjE0NnoiIGZpbGw9IiMxMTk2ZGIiIHAtaWQ9Ijc4MTMiPjwvcGF0aD48cGF0aCBkPSJNMzM2LjQ1Mzg2OCA1MjEuMDkzMDk5Yy00Ljg2OTkxNCAyMC42Nzk5OTUtNC44MDk1MzkgNjMuOTk3NTcgMjYuMzczNjcxIDk1LjE3NTY2MyAyMi42NjMxNjIgMjIuNjU4MDQ2IDUxLjk0NDA0NiAyOS4wMzIyMiA3NC4xODA0OSAyOS4wMzIyMiA4LjE5NDYzNiAwIDE1LjQzMzUwNC0wLjg2ODc4NyAyMS4wMjU4NzItMi4xMDQ5NDEgMTYuNjk0MjE3LTMuNjkxMDY1IDI3LjExNTU2OC0yMC4wNzAxMDQgMjMuNjM4MzczLTM2LjgxMDM3MS0zLjQ3NzE5NC0xNi43MzAwMzMtMTkuOTY4Nzk3LTI3LjU3ODEwMi0zNi43NTQwODktMjQuMjU4NDk3LTAuMjUzNzggMC4wMzU4MTYtMjMuNTE2NiA0LjM3NjY4MS0zNy45MjM3MjgtMTAuMDMwNDQ3LTE0LjAxMDA4NS0xNC4wMjAzMTgtOS45NTM2OTktMzUuNTM5NDI0LTkuNjU4OTg3LTM3LjAwMzc3NSAzLjc0MTIwNy0xNi42NzM3NTEtNi42MzkyMTEtMzMuMzAyNDc3LTIzLjMxMjk2Mi0zNy4yMzE5NzNDMzU3LjI2NTg3IDQ5My44OTA1NSAzNDAuNDA4OTQ3IDUwNC4yOTY1NTEgMzM2LjQ1Mzg2OCA1MjEuMDkzMDk5eiIgZmlsbD0iIzExOTZkYiIgcC1pZD0iNzgxNCI+PC9wYXRoPjwvc3ZnPg==) #FFF no-repeat 0.3571em/1.88em;
    }

    #id77_clear {
      top: 9em;
      background: url(data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBzdGFuZGFsb25lPSJubyI/PjwhRE9DVFlQRSBzdmcgUFVCTElDICItLy9XM0MvL0RURCBTVkcgMS4xLy9FTiIgImh0dHA6Ly93d3cudzMub3JnL0dyYXBoaWNzL1NWRy8xLjEvRFREL3N2ZzExLmR0ZCI+PHN2ZyB0PSIxNjgxNTc1MTYxODExIiBjbGFzcz0iaWNvbiIgdmlld0JveD0iMCAwIDEwMjQgMTAyNCIgdmVyc2lvbj0iMS4xIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHAtaWQ9IjE1MDIzIiB4bWxuczp4bGluaz0iaHR0cDovL3d3dy53My5vcmcvMTk5OS94bGluayIgd2lkdGg9IjE2IiBoZWlnaHQ9IjE2Ij48cGF0aCBkPSJNNjc4LjM1MTUxMyA5MTYuMjMwMjA0TDIzOC4zNDYwMzYgOTE1LjEwODU3NmMtMS40MDIwMzYgMC0yLjg1MDgwNiAwLTQuMjUyODQxLTAuMjMzNjczLTI2LjQwNTAwMi0zLjEzMTIxMy02Mi4yMDM2NDItMTcuNzEyMzgyLTc4LjUxMzk4OC00Mi41Mjg0MWE1MS43ODE4NDUgNTEuNzgxODQ1IDAgMCAxLTcuMTAzNjQ3LTQzLjg4MzcxMmMzLjIyNDY4Mi0xMC44ODkxNDIgMTAuMDQ3OTIxLTE5Ljk1NTYzOSAyMC4zMjk1MTUtMzMuNjk1NTg2IDI1LjA0OTcwMS0zMy40NjE5MTQgNzEuNjQ0MDE0LTk1LjcxMjI5MSA2Ny41MzEzNzctMTkyLjAzMjEzLTYuMDI4NzUzLTEzNy41ODY0MTggNzQuMzA3ODgyLTI1MS45NDU3ODEgMjA2Ljc1MzUwMy0yOTguMzUzMTU2VjE4NS43MjI5N2ExMTEuNjQ4NzYxIDExMS42NDg3NjEgMCAwIDEgMTA1LjQ3OTgwNC0xMTIuNzIzNjU1IDExMC4wNTk3ODcgMTEwLjA1OTc4NyAwIDAgMSA4MS43Mzg2NzEgMzAuNDcwOTA1IDExMS40MTUwODggMTExLjQxNTA4OCAwIDAgMSAzNC4zNDk4NjkgODAuMTk2NDMxdjEyMi4zOTc3YTMxNy4wMDAyMjggMzE3LjAwMDIyOCAwIDAgMSAyMDMuMTA4MjExIDI5NS4wMzUwMDVjMCAxMjkuMDM0MDAxLTU4LjgzODc1NyAyNDUuNzc2ODI0LTE1My40NzYxNTQgMzA0Ljc1NTc4NWE2OC4wNDU0NTcgNjguMDQ1NDU3IDAgMCAxLTM1LjkzODg0MyAxMC4zNzUwNjN6IG0tNDM3LjQzNTA3OC03NS44OTY4NTVsNDM1LjMzMjAyNSAxLjA3NDg5M2M3MC45NDI5OTctNDUuMDk4ODA5IDExNi44MzYyOTItMTM5LjE3NTM5MSAxMTYuODM2MjkyLTI0MC4zMDg4ODZBMjQxLjc1NzY1NiAyNDEuNzU3NjU2IDAgMCAwIDYxNy4xNzYwMyAzNjkuMjAyNjg0YTM3LjM4NzYxNCAzNy4zODc2MTQgMCAwIDEtMjcuMjkyOTU4LTM1Ljk4NTU3OHYtMTQ5LjU1MDQ1NWEzNi4wMzIzMTMgMzYuMDMyMzEzIDAgMCAwLTM3LjgwODIyNC0zNS45ODU1NzggMzcuMzg3NjE0IDM3LjM4NzYxNCAwIDAgMC0zNC4yMDk2NjYgMzguMDQxODk3VjMzMS44MTUwN2EzNy4zODc2MTQgMzcuMzg3NjE0IDAgMCAxLTI4LjA0MDcxIDM2LjE3MjUxNkMzOTkuNjczNTg5IDM5Mi4xMDI1OTcgMzA1LjE3NjM5NSA0NjUuNDI5MDU0IDMxMC45MjQ3NDEgNTk5LjUxMDM4M2M1LjE4NzUzMSAxMjAuNjY4NTIzLTUxLjY4ODM3NiAxOTkuMDQyMzA4LTgwLjcxMDUxMSAyMzcuODc4NjkxYTU0Ljg2NjMyMyA1NC44NjYzMjMgMCAwIDAgMTAuNzAyMjA1IDIuOTQ0Mjc1eiIgcC1pZD0iMTUwMjQiIGZpbGw9IiMxMTk2ZGIiPjwvcGF0aD48cGF0aCBkPSJNMjgyLjY1MDM1OCA1NTMuMzM2NjhoNTQ3LjcyODUzOHY3NC43NzUyMjdIMjgyLjY1MDM1OHoiIHAtaWQ9IjE1MDI1IiBmaWxsPSIjMTE5NmRiIj48L3BhdGg+PHBhdGggZD0iTTQzMy43NDMwNTEgNzY5LjI1MDE0OGEzNy4zODc2MTQgMzcuMzg3NjE0IDAgMCAxLTM3LjM4NzYxMy0zNy4zODc2MTN2LTE0MS4xMzgyNDFhMzcuMzg3NjE0IDM3LjM4NzYxNCAwIDAgMSA3NC43NzUyMjcgMHYxNDEuMTM4MjQxYTM3LjM4NzYxNCAzNy4zODc2MTQgMCAwIDEtMzcuMzg3NjE0IDM3LjM4NzYxM3pNNjI0LjY1MzU1MyA3MjUuMjcyOTY4YTM3LjM4NzYxNCAzNy4zODc2MTQgMCAwIDEtMzcuMzg3NjE0LTM3LjM4NzYxNFY1OTAuNzI0Mjk0YTM3LjM4NzYxNCAzNy4zODc2MTQgMCAwIDEgNzQuNzc1MjI4IDB2OTcuMTYxMDZhMzcuMzg3NjE0IDM3LjM4NzYxNCAwIDAgMS0zNy4zODc2MTQgMzcuMzg3NjE0eiIgcC1pZD0iMTUwMjYiIGZpbGw9IiMxMTk2ZGIiPjwvcGF0aD48L3N2Zz4=) #FFF no-repeat 0.3571em/1.88em;
    }
    .vc-panel {
      z-index: 100000 !important;
    }
    #_${prefix}_top {
      position: fixed;
      z-index: 99999;
      top: 22%;
      right: 0;
    }
    #_${prefix}_bottom {
      position: fixed;
      z-index: 99999;
      bottom: 32%;
      right: 0;
    }
    ._${prefix}_id77_btn, ._${prefix}_id77_btn_b {
      position: absolute;
      right: 0;
      box-sizing: content-box;
      width: 1.14em;
      height: 2.1429em;
      padding: 0 1.4286em 0 0;
      border: 1px solid rgba(255,255,255,0.8);
      background: #FFF;
      border-radius: 50px 0 0 50px;
      background-size: 80%;
      overflow: hidden;
    }
    ._${prefix}_id77_btn img, ._${prefix}_id77_btn_b img {
      box-sizing: content-box;
      max-width: 2.1429em !important;
      width: 2.1429em !important;
      height: 2.1429em !important;
      border: 1px solid rgba(255,255,255,0.8);
      background: #FFF;
      border-radius: 50px 0 0 50px;
    }
    #_${prefix}_id77_btns { 
      font-size: 14px;
    }
    ._${prefix}_id77_btn._${prefix}_id77_hide {
      display: none !important;
    }
  </style>
  <script ignore>
    const _${prefix}_id77_cookies_tool = Cookies;
    const _${prefix}_id77_domain = window.location.origin;
    const _${prefix}_id77_needHideSwitch = localStorage.getItem('vConsole_switch_hide') === 'Y';
    const _${prefix}_id77_btnsDom = \`${tools}\`;
    let _${prefix}_selectedDom;

    const _${prefix}_id77_cookies = ${JSON.stringify(cookies)};

    function _${prefix}_id77_clearData() {
      sessionStorage.clear();
      localStorage.clear();

      const domains = [_${prefix}_id77_domain.match(/.*?([^\/]+\.[^.]+)\$/)?.[1]??'', _${prefix}_id77_domain.match(/[^.]+\.(com.cn|net.cn|org.cn|gov.cn|edu.cn)$/)?.[0] || (_${prefix}_id77_domain.match(/.*?([^\.]+.[^.]+)\$/)?.[1]??'')];

      Object.keys(_${prefix}_id77_cookies_tool.get()).forEach(function (cookieName) {
        _${prefix}_id77_cookies_tool.remove(cookieName, {
          expires: 'Thu, 01 Jan 1970 00:00:00 GMT',
        });
        _${prefix}_id77_cookies_tool.remove(cookieName, {
          path: '/',
          expires: 'Thu, 01 Jan 1970 00:00:00 GMT',
        });
        for (let j = domains.length - 1; j >= 0; j--) {
          _${prefix}_id77_cookies_tool.remove(cookieName, {
            domain: '.' + domains[j],
            path: '/',
            expires: 'Thu, 01 Jan 1970 00:00:00 GMT',
          });
        }
      });

    }

    function _${prefix}_id77_changeBtns() {
      const \$btns = document.querySelectorAll('._${prefix}_id77_btn');
      Array.prototype.forEach.call(\$btns, function(el, i){
        if (el.classList.contains('_${prefix}_id77_hide')){
          el.classList.remove('_${prefix}_id77_hide');
        } else {
          el.classList.add('_${prefix}_id77_hide');
        }
      });
    }

    function _${prefix}_id77_changeTabs() {
      const \$tabs = document.querySelectorAll('.vc-tab');
      Array.prototype.forEach.call(\$tabs, function(el, i){
        if (i === 0 || i === 2 || i > 3) return;
        if (el.classList.contains('_${prefix}_id77_hide')){
          el.classList.remove('_${prefix}_id77_hide');
        } else {
          el.classList.add('_${prefix}_id77_hide');
        }
      });
    }

    function _${prefix}_id77_changeMitmUI() {
      const vcSwitch = document.querySelector('.vc-switch');
      if (vcSwitch.style.display == 'none') {
         _${prefix}_id77_vConsole.showSwitch();
        localStorage.setItem('vConsole_switch_hide', 'N')
      } else {
         _${prefix}_id77_vConsole.hideSwitch();
        localStorage.setItem('vConsole_switch_hide', 'Y')
      }

      _${prefix}_id77_changeBtns();

      if (window._${prefix}_id77_captchaRecognizer && window._${prefix}_id77_captchaRecognizer._cachedImgs) {
        const currentDisplay = window._${prefix}_id77_captchaRecognizer._captchaButton.style.display;
        window._${prefix}_id77_captchaRecognizer._captchaButton.style.display = currentDisplay === "none" ? "flex" : "none";
      }
      
    }

    document.addEventListener('click', function (e) {
      const excludeElement = document.getElementById('__vconsole'); // 要排除的元素

      // 判断点击的元素是否是排除元素本身或其子元素
      if (excludeElement && excludeElement.contains(e.target)) {
          return; // 直接返回，不执行后续逻辑
      }
      _${prefix}_selectedDom = e.target;
    });
    
    document.addEventListener('dblclick', function (e) {
      _${prefix}_id77_changeMitmUI();

      // 解锁input相册功能
      [].map.call(document.querySelectorAll('input[capture]'), item => {
        item.removeAttribute("capture");
      })

      if ('${$.hideDomClass}') {
        [].map.call(document.querySelectorAll('${$.hideDomClass}'), item => {
          item.style.display = 'none';
        })
      }

      // 解除按钮禁用
      [].map.call(document.querySelectorAll('button[disabled],[class*="disable" i]'), item => {
        item.style.cssText = item.style.cssText.replace('display: none;', '');
        item.className = item.className.replace('disable', '');
        item.removeAttribute("disabled");
      });

      [].map.call(document.querySelectorAll('[disabled]'), item => {
        item.removeAttribute("disabled");
      })

      document.querySelectorAll("${editDomClass}").forEach(item => {
        item.contentEditable = true;
      })
    });
    
    function _${prefix}_id77_init () {
      document.querySelector('body').insertAdjacentHTML('beforeend', _${prefix}_id77_btnsDom);
      

      try {

        if(!window.localStorage) {
          window.localStorage = window.localStorageCopy
        }
        if(!window.sessionStorage) {
          window.sessionStorage = window.sessionStorageCopy
        }

        const  _${prefix}_id77_vConsoleOptions = {
          onReady: () => {
            setTimeout(() => {
              console.log("初始化成功${prefix}");
              console.info(window.location.href);
            },3000);
          }
        }

        Map = _${prefix}_id77_Map;
        const vConsoleInstance = new VConsole(
          _${prefix}_id77_vConsoleOptions
        );

        window._${prefix}_id77_vConsole = vConsoleInstance;
        window.vConsole = vConsoleInstance;
        if (_${prefix}_id77_needHideSwitch) {
           _${prefix}_id77_vConsole.hideSwitch(); 
        }
        console.log(window._${prefix}_id77_vConsole.version);
  
        const ID77Plugin = new VConsole.VConsolePlugin("id77_plugin", "工具");
        
        ID77Plugin.on("addTool", function (callback) {
         
          const toolList = [];
          toolList.push({
            name: "显隐图标",
            global: false,
            onClick: function (event) {
              _${prefix}_id77_vConsole.hide();
              _${prefix}_id77_changeBtns();
            },
          });
  
          toolList.push({
            name: "其他工具",
            global: true,
            onClick: function (event) {
              _${prefix}_id77_changeTabs();
            },
          });


          toolList.push({
            name: "改",
            global: true,
            onClick: function (event) {
              if (_${prefix}_selectedDom) {
                _${prefix}_selectedDom.contentEditable = true;
                _${prefix}_selectedDom.focus();

                _${prefix}_id77_vConsole.hide();
              }

            },
          });

          toolList.push({
            name: "隐",
            global: true,
            onClick: function (event) {
              if (_${prefix}_selectedDom) {
                let element = _${prefix}_selectedDom;

                while (element) {
                    const style = window.getComputedStyle(element);

                    // 获取 position 和 z-index
                    const position = style.position;
                    const zIndex = parseInt(style.zIndex, 10);

                    // 判断是否符合条件
                    if ((position === 'absolute' || position === 'fixed') && zIndex > 1) {
                        element.style.display = 'none'; // 隐藏符合条件的元素
                        break; // 结束循环
                    }

                    // 向上查找父级元素
                    element = element.parentElement;
                }
                _${prefix}_id77_vConsole.hide();

              }

            },
          });

          const clickerDom = document.querySelector('#clicker');
          if (clickerDom) {
            clickerDom.addEventListener('click', (e) => {
              document.querySelector('#id77_clicker').style.display = 'block';
              e.stopPropagation();
            });
          }

          const openUrlDom = document.querySelector('#open_url');
          if (openUrlDom) {
            openUrlDom.addEventListener('click', async (e) => {
              try {  
                const url = await navigator.clipboard.readText();
                if (url.includes('https://')) {
                  console.log(url);
                  const aDom = document.createElement('a');
                  aDom.setAttribute('href', url);
                  aDom.click();
                  e.stopPropagation();
                }
              } catch (error) {
                console.log(error);
              }
            });
          }

          callback(toolList);
        });
        
        ID77Plugin.on('ready', function() {
          if (!_${prefix}_id77_needHideSwitch) {
            const \$btns = document.querySelectorAll('._${prefix}_id77_btn');
            Array.prototype.forEach.call(\$btns, function(el, i){
              el.classList.remove('_${prefix}_id77_hide');
            });
          }
  
          const fontSize = document.querySelector('#__vconsole').style.fontSize;
  
          if(fontSize) {
            document.querySelector('#_${prefix}_id77_btns').style.fontSize = fontSize;
          }
          
        });

         _${prefix}_id77_vConsole.addPlugin(ID77Plugin);
         _${prefix}_id77_vConsole.showPlugin("id77_plugin");
         _${prefix}_id77_changeTabs();

         _${prefix}_id77_vConsole.showPlugin("default");
  
        function createDom(str) {
          let newDiv = document.createElement("div");
          let newContent = document.createTextNode(str);
          newDiv.appendChild(newContent);
          newDiv.style.fontSize = "16px";
          newDiv.addEventListener('click', (e) => {
             _${prefix}_id77_copyText(str)
          })
          return newDiv;
        }
      } catch (err) {
        console.log(arguments.callee.name, err);
      }
    }

    function _${prefix}_id77_copyText(text) {
      const input = document.createElement('input');
      input.setAttribute('readonly', 'readonly');
      input.setAttribute('value', text);
      document.body.appendChild(input);
      input.setSelectionRange(0, input.value.length);
      if (document.execCommand('copy')) {
        document.execCommand('copy');
        console.log('复制成功');
      }
      document.body.removeChild(input);
    }
  </script>
  <style>
    [data-tippy-root] {
      z-index: ${clicker_off_zIndex} !important;
    }
    #id77_clicker {
      background: #fff;
      z-index: 8888;
      font-size:16px;
    }
    .id77_float {
      float: left;
      margin-right: 15px;
    }
    .tippy-box .el-tgl {
      display: none !important;
    }
    .id77_clicker_main p {
      font-weight: bold;
    }

    #id77_clicker_timerTime {
      font-size: 16px;
      width: 80px; 
    }
    #id77_clicker_timerBeforehandTime {
      font-size: 16px;
    }

    .id77_clicker_add {
      color: #fff;
      background: #0075ff;
      border-radius: 50%;
      width: 50px;
      height: 50px;
      line-height: 50px;
      text-align: center;
      font-size: 30px;
      margin: 10px auto;
    }

    #id77_timer input[type="checkbox"] {
      /*
      display: none;这样会让tab键无法选取自定义的checkbox，所以使用下面的方法
      clip 属性剪裁绝对定位元素。
      */
      position: absolute;
      clip: rect(0, 0, 0, 0)
    }

    #id77_timer input[type="checkbox"] {
      display: inline-block;
      width: 48%;
      margin-top: 10px;
      margin-left: 5px;
      text-align: left;
      box-sizing: border-box;
    }

    #id77_timer label::before {
      content: '\\a0';
      display: inline-block;
      border: 1px solid silver;
      text-align: center;
      width: 20px;
      height: 20px;
      font-weight: bold;
    }
    
    #id77_timer input[type="checkbox"]:checked+label::before {
      content: '\\2713';
      color: #0075ff;
    }

    .id77_clicker_main input,
    .id77_clicker_main select {
      margin-bottom: 15px;
      font-size: 14px;
    }

    .id77_clicker_main {
      padding: 5px 16px;
      margin: 0 0 80px;
    }

    .id77_clicker_main input[type='number'],
    .id77_clicker_main input[type='time'],
    .id77_clicker_main select {
      border: 1px solid #e5e5e5 !important;
      border-radius: 5px;
      height: 36px;
      box-sizing: border-box;
      padding: 10px;
      float: left;
      margin-right: 15px;
    }

    /* ----------------*/
    .moveable-control-box {
      display: none !important;
      all: initial;
    }

    .tippy-box {
      max-width: min(350px, 90vw) !important;
    }

    .tippy-box:focus {
      outline: 0;
    }

    .tpa-tooltip-content-root {
      text-shadow: initial;
      margin: 0;
      padding: 8px;
      color: grey;
      background-color: white;
      border-color: lightgray;
      border-style: solid;
      border-width: 1px;
      border-radius: 8px;
      user-select: none;
    }

    .tpa-tooltip-options-container {
      display: flex;
      flex-direction: row;
      align-content: center;
      align-items: center;
    }

    .tpa-tooltip-options-container > * {
      all: initial;
    }

    .tpa-tooltip-content-root-arrow-icon {
      width: 30px;
      height: 30px;
      display: inline-block;
      line-height: 30px;
      -webkit-flex-shrink: 0;
      -ms-flex-negative: 0;
      flex-shrink: 0;
      color: white;
      vertical-align: middle;
    }

    .tpa-tooltip-content-root-arrow {
      background-color: transparent;
      border: 0;
      animation: tpa-tooltip-content-root-arrow-ani 500ms ease-in-out;
      animation-iteration-count: infinite;
      animation-direction: alternate-reverse;
    }

    .tpa-tooltip-content-root-options {
      font-family: initial;
      font-size: 16px !important;
    }

    .tpa-tooltip-content-root-drag {
      font-size: 16px !important;
      word-wrap: break-word !important;
    }

    .tpa-tooltip-content-root-drag strong {
      font: initial;
      font-size: 16px !important;
      font-weight: bold;
    }

    .tpa-tooltip-content-root span {
      color: #eb1313 !important;
    }

    .tpa-inner-clicker {
      filter: unset !important;
      box-shadow: unset !important;
      text-shadow: unset !important;
      float: left !important;
      /*position: static !important;*/
      border-radius: 50% !important;
      width: 48px !important;
      height: 48px !important;
      font-size: 30px;
    }

    .tpa-inner-clicker-error {
      padding-left: 3px;
    }

    div.tpa-click-effect {
      position: absolute !important;
      box-sizing: border-box !important;
      border-style: solid !important;
      border-radius: 50% !important;
      animation: tpa-click-effect-ani 200ms ease-out !important;
      border-width: 2px !important;
      /*border-color: #86d993;*/
      /*border-color: #7056ff;*/
      border-color: lightgray !important;
    }

    @keyframes tpa-tooltip-content-root-arrow-ani {
      0% {
        transform: none;
      }

      100% {
        transform: translateX(-30px);
      }
    }

    @keyframes tpa-click-effect-ani {
      0% {
        width: 9px;
        height: 9px;
        margin: -4.5px;
        opacity: 1;
      }

      100% {
        width: 48px;
        height: 48px;
        margin: -24px;
        opacity: 0.2;
      }
    }
  </style>
  <script ignore>
    function _${prefix}_id77_initClicker() {
      document
          .querySelector('#id77_clicker_frequency')
          .addEventListener('input', (e) => {
            document.querySelector('#id77_clicker_frequency_text').value =
              e.target.value;
          });
      document
          .querySelector('#id77_clicker_frequency_text')
          .addEventListener('input', (e) => {
            document.querySelector('#id77_clicker_frequency').value =
              e.target.value;
          });
      let id77_time = Date.now(),
      id77_date = new Date(id77_time + 60 * 1000),
      id77_hh =
        id77_date.getHours() < 10
          ? '0' + id77_date.getHours()
          : id77_date.getHours(),
      id77_mm =
        id77_date.getMinutes() < 10
          ? '0' + id77_date.getMinutes()
          : id77_date.getMinutes();
        document.querySelector('#id77_clicker_timerTime').value = id77_hh + ':' + id77_mm + ':00';
    }
    // 等待页面加载完成
    if (document.readyState === 'complete') {
      _${prefix}_id77_initClicker();
    } else {
      window.addEventListener('load', _${prefix}_id77_initClicker);
    }
  </script>
  `;

  let clickerScript = `<script src="https://fastly.jsdelivr.net/gh/id77/QuantumultX@master/Script/clicker.min.js?v=id77" ignore></script>`;

  // if (/<script.*v(C|c)onsole(\.min)?\.js.+?script>/i.test(html)) {
  //   html = html.replace(/<script.*v(C|c)onsole(\.min)?\.js.+?script>/i, ``);
  // }
  html = html.replace(/<!--\[if IE\]>.+?<!\[endif\]-->/g, '');
  // if (notCache)
  //   html.replace(
  //     /(<head>)/i,
  //     `$1<meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate" />
  //     <meta http-equiv="Pragma" content="no-cache" />
  //     <meta http-equiv="Expires" content="0" />`
  //   );
  html = html.replace(/(<head>)/i, `$1<meta charset="utf-8" />`);
  if (/(<(?:style|link|script)[\s\S]+?<\/head>)/i.test(html)) {
    html = html.replace(
      /(<(?:style|link|script)[\s\S]+?<\/head>)/i,
      `${copyObject}${cryptoHookScript}${encryptHookScript}${selectionDecodeScript}${scriptDoms}${mitmContent}$1`,
    );
  } else {
    html = html.replace(
      /(<\/head>|<script|<div)/i,
      `${copyObject}${cryptoHookScript}${encryptHookScript}${selectionDecodeScript}${scriptDoms}${mitmContent}$1`,
    );
  }

  html = html.replace(
    /(<\/body>)(?![\s\S]*\1)/,
    `${clickerDom}${clickerScript}$1`,
  );
  // html = html.slice() + ``;
} catch (error) {
  // console.error(arguments.callee.name, error);
  console.log(error);
}

if (/charset=("|').+?("|')/.test(html)) {
  html = html.replace(/charset=("|').+?("|')/g, 'charset="utf-8"');
}
$.done({
  body: html,
  // bodyBytes: encoder.encode(html),
  headers: modifiedHeaders,
});

// https://github.com/chavyleung/scripts/blob/master/Env.js
// prettier-ignore
function Env(name, opts) {
  class Http {
    constructor(env) {
      this.env = env;
    }

    send(opts, method = 'GET') {
      opts = typeof opts === 'string' ? { url: opts } : opts;
      let sender = this.get;
      if (method === 'POST') {
        sender = this.post;
      }
      return new Promise((resolve, reject) => {
        sender.call(this, opts, (err, resp, body) => {
          if (err) reject(err);
          else resolve(resp);
        });
      });
    }

    get(opts) {
      return this.send.call(this.env, opts);
    }

    post(opts) {
      return this.send.call(this.env, opts, 'POST');
    }
  }

  return new (class {
    constructor(name, opts = {}) {
      this.name = name;
      this.http = new Http(this);
      this.data = null;
      this.dataFile = 'box.dat';
      this.logs = [];
      this.isMute = false;
      this.noLogKey = opts.noLogKey || '';
      this.noLog = opts.noLog;
      this.isNeedRewrite = false;
      this.logSeparator = '\n';
      this.startTime = new Date().getTime();
      Object.assign(this, opts);
      this.log('', `🔔${this.name}, 开始!`);
    }

    isNode() {
      return 'undefined' !== typeof module && !!module.exports;
    }

    isQuanX() {
      return 'undefined' !== typeof $task;
    }

    isSurge() {
      return 'undefined' !== typeof $httpClient && 'undefined' === typeof $loon;
    }

    isLoon() {
      return 'undefined' !== typeof $loon;
    }

    isShadowrocket() {
      return 'undefined' !== typeof $rocket;
    }

    toObj(str, defaultValue = null) {
      try {
        return JSON.parse(str);
      } catch {
        return defaultValue;
      }
    }

    toStr(obj, defaultValue = null) {
      try {
        return JSON.stringify(obj);
      } catch {
        return defaultValue;
      }
    }

    getJson(key, defaultValue) {
      let json = defaultValue;
      const val = this.getData(key);
      if (val) {
        try {
          json = JSON.parse(this.getData(key));
        } catch {}
      }
      return json;
    }

    setJson(val, key) {
      try {
        return this.setData(JSON.stringify(val), key);
      } catch {
        return false;
      }
    }

    getScript(url) {
      return new Promise((resolve) => {
        this.get({ url }, (err, resp, body) => resolve(body));
      });
    }

    runScript(script, runOpts) {
      return new Promise((resolve) => {
        let httpApi = this.getData('@chavy_boxjs_userCfgs.httpApi');
        httpApi = httpApi ? httpApi.replace(/\n/g, '').trim() : httpApi;
        let httpApi_timeout = this.getData(
          '@chavy_boxjs_userCfgs.httpApi_timeout'
        );
        httpApi_timeout = httpApi_timeout ? httpApi_timeout * 1 : 20;
        httpApi_timeout =
          runOpts && runOpts.timeout ? runOpts.timeout : httpApi_timeout;
        const [key, addr] = httpApi.split('@');
        const opts = {
          url: `http://${addr}/v1/scripting/evaluate`,
          body: {
            script_text: script,
            mock_type: 'cron',
            timeout: httpApi_timeout,
          },
          headers: { 'X-Key': key, Accept: '*/*' },
        };
        this.post(opts, (err, resp, body) => resolve(body));
      }).catch((e) => this.logErr(e));
    }

    loadData() {
      if (this.isNode()) {
        this.fs = this.fs ? this.fs : require('fs');
        this.path = this.path ? this.path : require('path');
        const curDirDataFilePath = this.path.resolve(this.dataFile);
        const rootDirDataFilePath = this.path.resolve(
          process.cwd(),
          this.dataFile
        );
        const isCurDirDataFile = this.fs.existsSync(curDirDataFilePath);
        const isRootDirDataFile =
          !isCurDirDataFile && this.fs.existsSync(rootDirDataFilePath);
        if (isCurDirDataFile || isRootDirDataFile) {
          const datPath = isCurDirDataFile
            ? curDirDataFilePath
            : rootDirDataFilePath;
          try {
            return JSON.parse(this.fs.readFileSync(datPath));
          } catch (e) {
            return {};
          }
        } else return {};
      } else return {};
    }

    writeData() {
      if (this.isNode()) {
        this.fs = this.fs ? this.fs : require('fs');
        this.path = this.path ? this.path : require('path');
        const curDirDataFilePath = this.path.resolve(this.dataFile);
        const rootDirDataFilePath = this.path.resolve(
          process.cwd(),
          this.dataFile
        );
        const isCurDirDataFile = this.fs.existsSync(curDirDataFilePath);
        const isRootDirDataFile =
          !isCurDirDataFile && this.fs.existsSync(rootDirDataFilePath);
        const jsonData = JSON.stringify(this.data);
        if (isCurDirDataFile) {
          this.fs.writeFileSync(curDirDataFilePath, jsonData);
        } else if (isRootDirDataFile) {
          this.fs.writeFileSync(rootDirDataFilePath, jsonData);
        } else {
          this.fs.writeFileSync(curDirDataFilePath, jsonData);
        }
      }
    }

    lodash_get(source, path, defaultValue = undefined) {
      const paths = path.replace(/\[(\d+)\]/g, '.$1').split('.');
      let result = source;
      for (const p of paths) {
        result = Object(result)[p];
        if (result === undefined) {
          return defaultValue;
        }
      }
      return result;
    }

    lodash_set(obj, path, value) {
      if (Object(obj) !== obj) return obj;
      if (!Array.isArray(path)) path = path.toString().match(/[^.[\]]+/g) || [];
      path
        .slice(0, -1)
        .reduce(
          (a, c, i) =>
            Object(a[c]) === a[c]
              ? a[c]
              : (a[c] = Math.abs(path[i + 1]) >> 0 === +path[i + 1] ? [] : {}),
          obj
        )[path[path.length - 1]] = value;
      return obj;
    }

    getData(key) {
      let val = this.getVal(key);
      // 如果以 @
      if (/^@/.test(key)) {
        const [, objKey, paths] = /^@(.*?)\.(.*?)$/.exec(key);
        const objVal = objKey ? this.getVal(objKey) : '';
        if (objVal) {
          try {
            const objedVal = JSON.parse(objVal);
            val = objedVal ? this.lodash_get(objedVal, paths, '') : val;
          } catch (e) {
            val = '';
          }
        }
      }
      return val;
    }

    setData(val, key) {
      let isSuc = false;
      if (/^@/.test(key)) {
        const [, objKey, paths] = /^@(.*?)\.(.*?)$/.exec(key);
        const objdat = this.getVal(objKey);
        const objVal = objKey
          ? objdat === 'null'
            ? null
            : objdat || '{}'
          : '{}';
        try {
          const objedVal = JSON.parse(objVal);
          this.lodash_set(objedVal, paths, val);
          isSuc = this.setVal(JSON.stringify(objedVal), objKey);
        } catch (e) {
          const objedVal = {};
          this.lodash_set(objedVal, paths, val);
          isSuc = this.setVal(JSON.stringify(objedVal), objKey);
        }
      } else {
        isSuc = this.setVal(val, key);
      }
      return isSuc;
    }

    getVal(key) {
      if (this.isSurge() || this.isLoon()) {
        return $persistentStore.read(key);
      } else if (this.isQuanX()) {
        return $prefs.valueForKey(key);
      } else if (this.isNode()) {
        this.data = this.loadData();
        return this.data[key];
      } else {
        return (this.data && this.data[key]) || null;
      }
    }

    setVal(val, key) {
      if (this.isSurge() || this.isLoon()) {
        return $persistentStore.write(val, key);
      } else if (this.isQuanX()) {
        return $prefs.setValueForKey(val, key);
      } else if (this.isNode()) {
        this.data = this.loadData();
        this.data[key] = val;
        this.writeData();
        return true;
      } else {
        return (this.data && this.data[key]) || null;
      }
    }

    initGotEnv(opts) {
      this.got = this.got ? this.got : require('got');
      this.ckTough = this.ckTough ? this.ckTough : require('tough-cookie');
      this.ckJar = this.ckJar ? this.ckJar : new this.ckTough.CookieJar();
      if (opts) {
        opts.headers = opts.headers ? opts.headers : {};
        if (undefined === opts.headers.Cookie && undefined === opts.cookieJar) {
          opts.cookieJar = this.ckJar;
        }
      }
    }

    get(opts, callback = () => {}) {
      if (opts.headers) {
        delete opts.headers['Content-Type'];
        delete opts.headers['Content-Length'];
        delete opts.headers['Host'];
      }
      if (this.isSurge() || this.isLoon()) {
        if (this.isSurge() && this.isNeedRewrite) {
          opts.headers = opts.headers || {};
          Object.assign(opts.headers, { 'X-Surge-Skip-Scripting': false });
        }
        $httpClient.get(opts, (err, resp, body) => {
          if (!err && resp) {
            resp.body = body;
            resp.statusCode = resp.status;
          }
          callback(err, resp, body);
        });
      } else if (this.isQuanX()) {
        if (this.isNeedRewrite) {
          opts.opts = opts.opts || {};
          Object.assign(opts.opts, { hints: false });
        }
        $task.fetch(opts).then(
          (resp) => {
            const { statusCode: status, statusCode, headers, body } = resp;
            callback(null, { status, statusCode, headers, body }, body);
          },
          (err) => callback(err)
        );
      } else if (this.isNode()) {
        this.initGotEnv(opts);
        this.got(opts)
          .on('redirect', (resp, nextOpts) => {
            try {
              if (resp.headers['set-cookie']) {
                const ck = resp.headers['set-cookie']
                  .map(this.ckTough.Cookie.parse)
                  .toString();
                if (ck) {
                  this.ckJar.setCookieSync(ck, null);
                }
                nextOpts.cookieJar = this.ckJar;
              }
            } catch (e) {
              this.logErr(e);
            }
            // this.ckJar.setCookieSync(resp.headers['set-cookie'].map(Cookie.parse).toString())
          })
          .then(
            (resp) => {
              const { statusCode: status, statusCode, headers, body } = resp;
              callback(null, { status, statusCode, headers, body }, body);
            },
            (err) => {
              const { message: error, response: resp } = err;
              callback(error, resp, resp && resp.body);
            }
          );
      }
    }

    post(opts, callback = () => {}) {
      const method = opts.method ? opts.method.toLocaleLowerCase() : 'post';
      // 如果指定了请求体, 但没指定`Content-Type`, 则自动生成
      if (opts.body && opts.headers && !opts.headers['Content-Type']) {
        opts.headers['Content-Type'] = 'application/x-www-form-urlencoded';
      }
      if (opts.headers) {
        delete opts.headers['Host'];
        delete opts.headers['Content-Length'];
      };
      if (this.isSurge() || this.isLoon()) {
        if (this.isSurge() && this.isNeedRewrite) {
          opts.headers = opts.headers || {};
          Object.assign(opts.headers, { 'X-Surge-Skip-Scripting': false });
        }
        $httpClient[method](opts, (err, resp, body) => {
          if (!err && resp) {
            resp.body = body;
            resp.statusCode = resp.status;
          }
          callback(err, resp, body);
        });
      } else if (this.isQuanX()) {
        opts.method = method;
        if (this.isNeedRewrite) {
          opts.opts = opts.opts || {};
          Object.assign(opts.opts, { hints: false });
        }
        $task.fetch(opts).then(
          (resp) => {
            const { statusCode: status, statusCode, headers, body } = resp;
            callback(null, { status, statusCode, headers, body }, body);
          },
          (err) => callback(err)
        );
      } else if (this.isNode()) {
        this.initGotEnv(opts);
        const { url, ..._opts } = opts;
        this.got[method](url, _opts).then(
          (resp) => {
            const { statusCode: status, statusCode, headers, body } = resp;
            callback(null, { status, statusCode, headers, body }, body);
          },
          (err) => {
            const { message: error, response: resp } = err;
            callback(error, resp, resp && resp.body);
          }
        );
      }
    }
    /**
     *
     * 示例:$.time('yyyy-MM-dd qq HH:mm:ss.S')
     *    :$.time('yyyyMMddHHmmssS')
     *    y:年 M:月 d:日 q:季 H:时 m:分 s:秒 S:毫秒
     *    其中y可选0-4位占位符、S可选0-1位占位符，其余可选0-2位占位符
     * @param {string} fmt 格式化参数
     * @param {number} 可选: 根据指定时间戳返回格式化日期
     *
     */
    time(fmt, ts = null) {
      const date = ts ? new Date(ts) : new Date();
      let o = {
        'M+': date.getMonth() + 1,
        'd+': date.getDate(),
        'H+': date.getHours(),
        'm+': date.getMinutes(),
        's+': date.getSeconds(),
        'q+': Math.floor((date.getMonth() + 3) / 3),
        S: date.getMilliseconds(),
      };
      if (/(y+)/.test(fmt))
        fmt = fmt.replace(
          RegExp.$1,
          (date.getFullYear() + '').substr(4 - RegExp.$1.length)
        );
      for (let k in o)
        if (new RegExp('(' + k + ')').test(fmt))
          fmt = fmt.replace(
            RegExp.$1,
            RegExp.$1.length == 1
              ? o[k]
              : ('00' + o[k]).substr(('' + o[k]).length)
          );
      return fmt;
    }

    /**
     * 系统通知
     *
     * > 通知参数: 同时支持 QuanX 和 Loon 两种格式, EnvJs根据运行环境自动转换, Surge 环境不支持多媒体通知
     *
     * 示例:
     * $.msg(title, subt, desc, 'twitter://')
     * $.msg(title, subt, desc, { 'open-url': 'twitter://', 'media-url': 'https://github.githubassets.com/images/modules/open_graph/github-mark.png' })
     * $.msg(title, subt, desc, { 'open-url': 'https://bing.com', 'media-url': 'https://github.githubassets.com/images/modules/open_graph/github-mark.png' })
     *
     * @param {*} title 标题
     * @param {*} subt 副标题
     * @param {*} desc 通知详情
     * @param {*} opts 通知参数
     *
     */
    msg(title = name, subt = '', desc = '', opts) {
      const toEnvOpts = (rawOpts) => {
        if (!rawOpts) return rawOpts;
        if (typeof rawOpts === 'string') {
          if (this.isLoon()) return rawOpts;
          else if (this.isQuanX()) return { 'open-url': rawOpts };
          else if (this.isSurge()) return { url: rawOpts };
          else return undefined;
        } else if (typeof rawOpts === 'object') {
          if (this.isLoon()) {
            let openUrl = rawOpts.openUrl || rawOpts.url || rawOpts['open-url'];
            let mediaUrl = rawOpts.mediaUrl || rawOpts['media-url'];
            return { openUrl, mediaUrl };
          } else if (this.isQuanX()) {
            let openUrl = rawOpts['open-url'] || rawOpts.url || rawOpts.openUrl;
            let mediaUrl = rawOpts['media-url'] || rawOpts.mediaUrl;
            let updatePasteboard =
              rawOpts['update-pasteboard'] || rawOpts.updatePasteboard;
            return {
              'open-url': openUrl,
              'media-url': mediaUrl,
              'update-pasteboard': updatePasteboard,
            };
          } else if (this.isSurge()) {
            let openUrl = rawOpts.url || rawOpts.openUrl || rawOpts['open-url'];
            return { url: openUrl };
          }
        } else {
          return undefined;
        }
      };
      if (!this.isMute) {
        if (this.isSurge() || this.isLoon()) {
          $notification.post(title, subt, desc, toEnvOpts(opts));
        } else if (this.isQuanX()) {
          $notify(title, subt, desc, toEnvOpts(opts));
        }
      }
      if (!this.isMuteLog) {
        let logs = ['', '==============📣系统通知📣=============='];
        logs.push(title);
        subt ? logs.push(subt) : '';
        desc ? logs.push(desc) : '';
        console.log(logs.join('\n'));
        this.logs = this.logs.concat(logs);
      }
    }

    log(...logs) {
      if (this.noLog || (this.noLogKey && (this.getData(this.noLogKey) || 'N').toLocaleUpperCase() === 'Y')) {
        return;
      }
      if (logs.length > 0) {
        this.logs = [...this.logs, ...logs];
      }
      console.log(logs.join(this.logSeparator));
    }

    logErr(err, msg) {
      const isPrintSack = !this.isSurge() && !this.isQuanX() && !this.isLoon();
      if (!isPrintSack) {
        this.log('', `❗️${this.name}, 错误!`, err);
      } else {
        this.log('', `❗️${this.name}, 错误!`, err.stack);
      }
    }

    wait(time) {
      return new Promise((resolve) => setTimeout(resolve, time));
    }

    done(val = {}) {
      const endTime = new Date().getTime();
      const costTime = (endTime - this.startTime) / 1000;
      this.log('', `🔔${this.name}, 结束! 🕛 ${costTime} 秒`);
      this.log();
      if (this.isSurge() || this.isQuanX() || this.isLoon()) {
        $done(val);
      }
    }
  })(name, opts);
}

function isWasmLike(req, resp) {
  const url = (req?.url || '').toLowerCase();

  // 1) URL 规则
  if (/\.(wasm)(\?|$)/i.test(url)) return true;
  if (/[?&](module|file|type)=.*\.wasm(?:[&#]|$)/i.test(url)) return true;

  // 2) 头部规则
  const reqHeaders = req?.headers || {};
  const respHeaders = resp?.headers || {};
  const accept = (reqHeaders.Accept || reqHeaders.accept || '').toLowerCase();
  const ctype = (
    respHeaders['Content-Type'] ||
    respHeaders['content-type'] ||
    ''
  ).toLowerCase();

  if (accept.includes('application/wasm')) return true;
  if (ctype.includes('application/wasm')) return true;

  // 3) 内容魔数（最可靠）
  const b = resp?.bodyBytes;
  if (b && b.length >= 4) {
    if (b[0] === 0x00 && b[1] === 0x61 && b[2] === 0x73 && b[3] === 0x6d) {
      return true;
    }
  }

  return false;
}
