const schema = `CREATE TABLE IF NOT EXISTS requests (
  email TEXT NOT NULL, platform TEXT NOT NULL,
  requested_at INTEGER NOT NULL, consent_version TEXT NOT NULL,
  PRIMARY KEY(email, platform)
) WITHOUT ROWID`;
function page(title, text, status) {
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} · BUILD</title><link rel="stylesheet" href="/style.css"></head><body><article><a class="brand" href="/"><img src="/build.svg" alt="">BUILD<i>.</i></a><h1>${title}</h1><p>${text}</p><p>Questions or withdrawal requests? <a href="mailto:l22031706@gmail.com">l22031706@gmail.com</a></p><a class="button" href="/#downloads">Back to BUILD</a></article></body></html>`, {status,headers:{
    'Content-Type':'text/html;charset=UTF-8','Cache-Control':'no-store',
    'Content-Security-Policy':"default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex'
  }});
}
export default {
  async fetch(req,env) {
    const url=new URL(req.url);
    if(url.pathname!='/signup')return new Response('Not found',{status:404});
    if(req.method!=='POST')return new Response('Method not allowed',{status:405,headers:{Allow:'POST'}});
    if(req.headers.get('Origin')!==url.origin)return page('Please try again','Use the form on the BUILD homepage.',403);
    if(req.headers.get('Content-Type')?.split(';')[0]!=='application/x-www-form-urlencoded' || Number(req.headers.get('Content-Length')||Infinity)>2048)
      return page('Check your request','Please use the signup form.',400);
    try {
      const rate=await env.LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'shared'});
      if(!rate.success)return page('Please pause','Wait a minute before trying again.',429);
      const data=new URLSearchParams(await req.text());
      const email=(data.get('email')||'').trim().toLowerCase();
      const platform=data.get('platform');
      if(data.get('company')||data.get('consent')!=='yes'||!['android','iphone'].includes(platform)||
         email.length>254||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email))
        return page('Check your details','Choose a platform, enter your email and confirm your choice.',400);
      await env.SIGNUPS.batch([
        env.SIGNUPS.prepare(schema),
        env.SIGNUPS.prepare("INSERT INTO requests VALUES(?,?,unixepoch(),'2026-12-31') ON CONFLICT(email,platform) DO NOTHING").bind(email,platform)
      ]);
      return page('Interest registered.',platform==='android'?'Your Android request is on the list. An invitation depends on available spaces.':'You’re on the iPhone launch list. We’ll use your email for the launch update.',200);
    } catch {
      return page('Signup unavailable','We couldn’t confirm your request. Try later or email us with your platform choice.',503);
    }
  },
  async scheduled(_event,env) {
    await env.SIGNUPS.batch([env.SIGNUPS.prepare(schema),env.SIGNUPS.prepare("DELETE FROM requests WHERE requested_at < unixepoch('now','-180 days')")]);
  }
};
