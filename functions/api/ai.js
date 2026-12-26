import { proxyToVictoria } from "../_lib/worker-proxy.js";
export function onRequest(context){return proxyToVictoria(context,"/api/ai");}
