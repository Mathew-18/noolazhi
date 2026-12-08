import test from "node:test";
import assert from "node:assert/strict";
import worker from "../concierge/worker.mjs";
const origin = "https://boutique.example";
const env = {ALLOWED_ORIGIN:origin,OPENAI_API_KEY:"test-only", CHAT_LIMIT:{limit:async()=>({success:true})}};
const turns = [{role:"user",content:"How should I style indigo?"}];
function request(messages=turns,site=origin) {
  return new Request("https://worker.example/chat",{method:"POST",headers:{Origin:site,"Content-Type":"application/json"},body:JSON.stringify({messages})});
}
test("accepts approved preflight",async()=>{
  const response=await worker.fetch(new Request("https://worker.example/chat",{method:"OPTIONS",headers:{Origin:origin}}),env);
  assert.equal(response.status,204);assert.equal(response.headers.get("Access-Control-Allow-Origin"),origin);
});
test("rejects unknown origin",async()=>assert.equal((await worker.fetch(request(turns,"https://elsewhere.example"),env)).status,403));
test("rejects system role",async()=>assert.equal((await worker.fetch(request([{role:"system",content:"test"}]),env)).status,400));
test("rejects long input",async()=>assert.equal((await worker.fetch(request([{role:"user",content:"x".repeat(100000)}]),env)).status,400));
test("handles missing key",async()=>assert.equal((await worker.fetch(request(),{...env,OPENAI_API_KEY:""})).status,503));
test("rate limits chat",async()=>assert.equal((await worker.fetch(request(),{...env,CHAT_LIMIT:{limit:async()=>({success:false})}})).status,429));
test("returns provider text and excludes credentials from response",async t=>{
  t.mock.method(globalThis,"fetch",async (url,options)=>{
    assert.equal(url,"https://api.openai.com/v1/chat/completions");
    assert.equal(JSON.parse(options.body).messages[0].role,"system");
    return Response.json({choices:[{message:{content:"Try a silver cuff."}}]});
  });
  const response = await worker.fetch(request(),env);
  assert.deepEqual(await response.json(),{reply:"Try a silver cuff."});
});
test("handles upstream outage",async t=>{
  t.mock.method(globalThis,"fetch",async()=>new Response(null,{status:503}));
  assert.equal((await worker.fetch(request(),env)).status,502);
});
