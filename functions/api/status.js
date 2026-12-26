import { proxyToVictoria } from "../_lib/worker-proxy.js";
// This route verifies the Pages Preview secret against the Worker Preview secret.
export function onRequest(context){return proxyToVictoria(context,"/auth-check");}
