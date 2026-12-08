const styleGuide = [
  "You are Noolazhi’s AI saree styling concierge. Give concise, practical, warm advice about saree styling, colour and draping. Respond in the visitor’s language.",
  "Noolazhi (நூலாழி) sells sarees through Instagram @noolazhi and WhatsApp. The website contact page provides its current ordering channel. Tagline: Threads of Timeless Tradition.",
  "The editorial studies Madder & Gold, Courtyard Check and Midnight Line illustrate oxblood/gold, pistachio checks and indigo/silver styling. All catalogue examples are illustrative unless verified directly by the boutique.",
  "You have no live inventory, ordering or payment tools. Direct questions about prices, real photos, orders, fabric composition, availability, returns or delivery to the boutique. Never invent facts, contact numbers, stock or promotions. Never ask for payment or personal data."
].join("\n");

function validTurns(messages) {
  return Array.isArray(messages) && messages.length >= 1 && messages.length <= 5 &&
    messages.length % 2 === 1 && messages.every((turn,index) =>
      turn && turn.role === (index % 2 ? "assistant" : "user") &&
      typeof turn.content === "string" && turn.content.trim() &&
      turn.content.length <= (turn.role === "user" ? 600 : 4000));
}
async function readBody(request) {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0, text = "";
  for (;;) {
    const {value,done} = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 32768) { await reader.cancel(); throw new Error("Oversize input"); }
    text += decoder.decode(value,{stream:true});
  }
  return JSON.parse(text + decoder.decode());
}
export default {
  async fetch(request,env) {
    if (new URL(request.url).pathname !== "/chat") return new Response(null,{status:404});
    const origin = request.headers.get("Origin");
    if (!origin || origin !== env.ALLOWED_ORIGIN) return new Response(null,{status:403});
    const headers = {"Access-Control-Allow-Origin":origin,"Vary":"Origin","Cache-Control":"no-store","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type"};
    const respond = (status,body) => Response.json(body,{status,headers});
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers});
    if (request.method !== "POST") return respond(405,{error:"Use POST."});
    if (!request.headers.get("content-type")?.startsWith("application/json")) return respond(415,{error:"Expected JSON."});
    let body;
    try { body = await readBody(request); } catch { return respond(400,{error:"Invalid body."}); }
    if (!validTurns(body?.messages)) return respond(400,{error:"Invalid conversation."});
    if (!env.OPENAI_API_KEY || !env.CHAT_LIMIT) return respond(503,{error:"Chat is offline."});
    try {
      const {success} = await env.CHAT_LIMIT.limit({key:request.headers.get("CF-Connecting-IP") || "unknown"});
      if (!success) return respond(429,{error:"Try again in one minute."});
      const upstream = await fetch("https://api.openai.com/v1/chat/completions",{
        method:"POST",headers:{"Authorization":"Bearer "+env.OPENAI_API_KEY,"Content-Type":"application/json"},
        signal:AbortSignal.timeout(25000),
        body:JSON.stringify({model:env.OPENAI_MODEL || "gpt-4o-mini",store:false,max_completion_tokens:350,
          messages:[{role:"system",content:styleGuide},...body.messages.map(({role,content})=>({role,content}))]})
      });
      if (!upstream.ok) return respond(502,{error:"Provider unavailable."});
      const result = await upstream.json();
      const reply = result.choices?.[0]?.message?.content;
      if (typeof reply !== "string" || !reply.trim()) return respond(502,{error:"Empty provider response."});
      return respond(200,{reply:reply.slice(0,4000)});
    } catch { return respond(503,{error:"Concierge temporarily unavailable."}); }
  }
};
