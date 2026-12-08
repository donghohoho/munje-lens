import http from 'node:http';
import {readFile} from 'node:fs/promises';
import analyze from './api/analyze.js';
const assets={'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/vision.js':['vision.js','text/javascript'],'/style.css':['style.css','text/css']};
http.createServer(async(req,res)=>{
  if(req.url==='/api/analyze'){
    let size=0,chunks=[];
    for await(const chunk of req){size+=chunk.length;if(size>3600000){res.writeHead(413).end();return;}chunks.push(chunk);}
    try{req.body=JSON.parse(Buffer.concat(chunks).toString()||'{}');}catch{res.writeHead(400).end();return;}
    res.status=code=>{res.statusCode=code;return res;};
    res.json=value=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value));};
    return analyze(req,res);
  }
  const asset=Object.hasOwn(assets,req.url)&&assets[req.url];
  if(!asset){res.writeHead(404).end();return;}
  res.setHeader('Content-Type',asset[1]+'; charset=utf-8');
  res.end(await readFile(new URL('./public/'+asset[0],import.meta.url)));
}).listen(Number(process.env.PORT||3000),'127.0.0.1',()=>console.log('http://localhost:'+(process.env.PORT||3000)));
