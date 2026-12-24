// Muestras de la imagen de las vacantes. Uso: npx tsx scripts/probar-og-vacantes.mts (lee /tmp/v.json: filas de vacantes con empresa y area; deja las imágenes en /tmp/p)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import satori from "satori"; import { initWasm, Resvg } from "@resvg/resvg-wasm";
import * as M from "../src/lib/og-vacante.ts";
const buf=(f:string)=>{const b=readFileSync("public/og/"+f);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
const fonts=[["Figtree","figtree-600.woff",600],["Figtree","figtree-800.woff",800],["Sofia Condensed","sofia-condensed-900.woff",900]].map(([name,f,w])=>({name,data:buf(f as string),weight:w,style:"normal"}));
await initWasm(readFileSync("public/og/resvg.wasm"));
const V=JSON.parse(readFileSync("/tmp/v.json","utf8"));
const D=V.map((r:any)=>{const p=(n:number)=>`RD$${n.toLocaleString("en-US")}`;const a=r.salario_min||0,b=r.salario_max||0;const tag=(x:string)=>(x||"").split(":").slice(2).join(":");
 return {id:r.id,titulo:r.titulo,empresa:tag(r.empresa),area:tag(r.area),provincia:r.provincia,modalidad:r.modalidad,salario:a>0?(b>a?`${p(a)} - ${p(b)}`:p(a)):""}});
writeFileSync("/tmp/d.json",JSON.stringify(D.map((d:any)=>({...d,o:M.objetoDe(d.titulo,d.area,0),o2:M.objetoDe(d.titulo,d.area,3),dis:M.disenoDe(d),corto:M.tituloCorto(d.titulo),emp:M.empresaCorta(d.empresa)}))));
const pick=process.env.IDS?.split(",");
const L=pick?D.filter((d:any)=>pick.includes(d.id)):D.filter((_:any,i:number)=>i%Math.floor(D.length/Number(process.env.N??48))===0);
mkdirSync("/tmp/p",{recursive:true}); let i=0,tm=0,mx=0;
for(const d of L){const t0=performance.now();const s=await satori(M.nodoVacante(d,(process.env.DIS||undefined) as any) as any,{width:1200,height:630,fonts} as any);const g=new Resvg(s,{fitTo:{mode:"width",value:1200}}).render().asPng();tm+=performance.now()-t0;mx=Math.max(mx,g.length);
 writeFileSync(`/tmp/p/${String(i++).padStart(3,"0")}.png`,g);}
console.log(L.length,"img",Math.round(tm/L.length),"ms c/u; máx KB",Math.round(mx/1024));
